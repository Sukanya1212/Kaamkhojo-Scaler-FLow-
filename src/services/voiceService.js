/**
 * Voice Audio Feedback & Web Speech API Utilities
 */

// Check browser capabilities
export const isSpeechRecognitionSupported = () => {
  return typeof window !== 'undefined' && Boolean(
    window.SpeechRecognition ||
    window.webkitSpeechRecognition
  );
};

export const isSpeechSynthesisSupported = () => {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
};

// Subtle Web Audio API sounds for tactile audio feedback (earcon)
let audioCtx = null;
const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
};

export const playEarcon = (type = 'start') => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'start') {
      // Pleasant rising ding
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'stop') {
      // Gentle resolving tone
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(400, now + 0.15);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'success') {
      // Bright double chime
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  } catch (err) {
    console.debug('Earcon playback skipped:', err);
  }
};

let currentUtterance = null;
let speechUnlocked = false;
let activeSpeechSessionId = 0;

// iOS / Safari Speech unlocker
export const unlockAudio = () => {
  if (typeof window === 'undefined') return;
  if (!speechUnlocked && 'speechSynthesis' in window) {
    try {
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0.01;
      silent.rate = 1;
      window.speechSynthesis.speak(silent);
      speechUnlocked = true;
    } catch (e) {
      // ignore
    }
  }
};

/**
 * Text-to-speech speaker in Hindi or Indian English.
 * Guarantees onEnd fires at most once and never fires for cancelled/stale utterances.
 */
export const speakText = (text, lang = 'hi-IN', onEnd = null) => {
  const sessionId = ++activeSpeechSessionId;

  if (!isSpeechSynthesisSupported()) {
    console.warn('Speech synthesis not supported in this browser');
    if (onEnd) onEnd();
    return sessionId;
  }

  if (!text || !text.trim()) {
    if (onEnd) onEnd();
    return sessionId;
  }

  let finished = false;
  let watchdogTimer = null;

  const completeOnce = () => {
    if (finished) return;
    finished = true;
    if (watchdogTimer) {
      clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
    currentUtterance = null;
    // Only invoke callback if this session wasn't cancelled/superseded
    if (sessionId === activeSpeechSessionId && onEnd) {
      onEnd();
    }
  };

  try {
    unlockAudio();
    window.speechSynthesis.cancel(); // Stop any previous speech

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.90; // Natural, clear pace
    utterance.pitch = 1.0;

    // Pick best matching Hindi or Indian English voice
    const voices = window.speechSynthesis.getVoices();
    let matchingVoice = null;

    if (lang.startsWith('hi')) {
      matchingVoice = voices.find(v =>
        v.lang === 'hi-IN' ||
        v.lang === 'hi_IN' ||
        v.lang.startsWith('hi') ||
        v.name.toLowerCase().includes('hindi') ||
        v.name.toLowerCase().includes('lekha') ||
        v.name.toLowerCase().includes('kalpana') ||
        v.name.toLowerCase().includes('neerja')
      );
    } else {
      matchingVoice = voices.find(v =>
        v.lang === 'en-IN' ||
        v.lang === 'en_IN' ||
        v.name.toLowerCase().includes('india')
      );
    }

    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    currentUtterance = utterance;

    utterance.onend = () => {
      completeOnce();
    };

    utterance.onerror = (e) => {
      // 'interrupted' or 'canceled' means stopSpeech/cancel was called intentionally
      if (e?.error === 'interrupted' || e?.error === 'canceled') {
        finished = true;
        if (watchdogTimer) clearTimeout(watchdogTimer);
        currentUtterance = null;
        return;
      }
      console.warn('TTS error event:', e);
      completeOnce();
    };

    // 100ms timeout prevents iOS Safari & Chrome race condition cancellation
    setTimeout(() => {
      if (sessionId !== activeSpeechSessionId) return;
      try {
        window.speechSynthesis.speak(utterance);

        // Generous watchdog ONLY if browser failed to fire onend after speech is no longer speaking
        const estimatedMs = Math.max(6500, text.length * 115);
        watchdogTimer = setTimeout(() => {
          if (sessionId === activeSpeechSessionId && !finished && !window.speechSynthesis.speaking) {
            completeOnce();
          }
        }, estimatedMs);
      } catch (err) {
        console.warn('speechSynthesis.speak error:', err);
        completeOnce();
      }
    }, 100);
  } catch (err) {
    console.warn('TTS playback error:', err);
    completeOnce();
  }

  return sessionId;
};

export const stopSpeech = () => {
  activeSpeechSessionId++;
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
    currentUtterance = null;
  }
};
