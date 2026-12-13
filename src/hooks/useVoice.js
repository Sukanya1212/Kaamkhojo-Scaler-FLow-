import { useState, useEffect, useRef, useCallback } from 'react';
import { isSpeechRecognitionSupported, isSpeechSynthesisSupported, playEarcon, speakText, stopSpeech } from '../services/voiceService';

/**
 * Custom React Hook: useVoice
 * Manages Web Speech Recognition, Text-to-Speech, browser compatibility, and fallback text state.
 */
export function useVoice(defaultLang = 'hi-IN') {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState(null);
  const [language, setLanguage] = useState(defaultLang);
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef = useRef(null);

  useEffect(() => {
    setIsSupported(isSpeechRecognitionSupported());
  }, []);

  // Keep hook language synced with global app language
  useEffect(() => {
    setLanguage(defaultLang);
  }, [defaultLang]);

  // Initialize SpeechRecognition instance
  const initRecognition = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      return null;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
      setInterimTranscript('');
      playEarcon('start');
    };

    recognition.onresult = (event) => {
      let currentInterim = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          currentInterim += event.results[i][0].transcript;
        }
      }

      if (currentInterim) {
        setInterimTranscript(currentInterim);
      }
      if (finalTranscript) {
        setTranscript(finalTranscript);
        setInterimTranscript('');
      }
    };

    recognition.onerror = (event) => {
      console.warn('SpeechRecognition error:', event.error);
      setIsListening(false);
      playEarcon('stop');

      if (event.error === 'not-allowed') {
        setError('माइक्रोफोन अनुमति अस्वीकृत (Microphone permission denied). Please allow mic access in your browser settings.');
      } else if (event.error === 'no-speech') {
        setError('कोई आवाज सुनाई नहीं दी (No speech heard). Please try speaking again.');
      } else if (event.error === 'network') {
        setError('नेटवर्क समस्या (Network issue in voice recognition). Try typing or retry.');
      } else {
        setError(`वॉइस त्रुटि: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      playEarcon('stop');
    };

    return recognition;
  }, [language]);

  const startListening = useCallback((options = {}) => {
    const { interruptSpeech = true } = options;
    if (interruptSpeech) {
      stopSpeech();
      setIsSpeaking(false);
    }
    setError(null);
    setTranscript('');
    setInterimTranscript('');

    if (!isSpeechRecognitionSupported()) {
      setError('आपके ब्राउज़र में वॉइस सपोर्ट उपलब्ध नहीं है (Voice not supported in this browser). Please use Google Chrome or Edge.');
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      const instance = initRecognition();
      recognitionRef.current = instance;
      instance.start();
    } catch (err) {
      console.error('Failed to start recognition:', err);
      setError('माइक्रोफोन शुरू नहीं हो सका (Failed to start microphone). Please try again.');
      setIsListening(false);
    }
  }, [initRecognition]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Safe to ignore if already stopped
      }
    }
    setIsListening(false);
  }, []);

  const speak = useCallback((text, langToUse = language, callback = null) => {
    if (!isSpeechSynthesisSupported()) {
      if (callback) callback();
      return;
    }
    setIsSpeaking(true);
    speakText(text, langToUse, () => {
      setIsSpeaking(false);
      if (callback) callback();
    });
  }, [language]);

  const cancelSpeech = useCallback(() => {
    stopSpeech();
    setIsSpeaking(false);
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    isSpeaking,
    error,
    language,
    isSupported,
    setLanguage,
    setTranscript,
    startListening,
    stopListening,
    speak,
    cancelSpeech,
    setError
  };
}
