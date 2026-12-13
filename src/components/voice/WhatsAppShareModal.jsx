import React, { useState, useRef, useEffect } from 'react';
import { X, Share2, Mic, Square, Play, RotateCcw, CheckCircle2, Volume2, MessageCircle } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import { shareService } from '../../services/shareService';
import { speakText, stopSpeech } from '../../services/voiceService';

/**
 * WhatsApp Voice-Note Referral Modal
 * Lets workers either:
 * 1. Forward an instant Hindi audio-link job alert to WhatsApp in 1 tap.
 * 2. Record a quick personal voice note (MediaRecorder) and share it to WhatsApp.
 */
export default function WhatsAppShareModal({ isOpen, onClose, job }) {
  const { language, profile } = useWorker();
  const isHi = language === 'hi-IN';

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [sharedSuccess, setSharedSuccess] = useState(false);
  const [recError, setRecError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  if (!isOpen || !job) return null;

  const voiceScript = shareService.buildHindiVoiceScript(job);

  const startRecording = async () => {
    setRecError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setRecError(
          isHi
            ? 'इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है। आप सीधे व्हाट्सऐप अलर्ट भेज सकते हैं।'
            : 'Mic recording is not supported in this browser. Use 1-tap WhatsApp share below.'
        );
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => {
          if (prev >= 14) {
            stopRecording();
            return 15;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      setRecError(
        isHi
          ? 'माइक की अनुमति नहीं मिली। आप सीधे व्हाट्सऐप अलर्ट भेज सकते हैं।'
          : 'Microphone permission denied. You can still use 1-tap WhatsApp share.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const resetRecording = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordSeconds(0);
    setRecError(null);
  };

  const handleShare = async (includeAudio = false) => {
    const result = await shareService.shareJobOnWhatsApp({
      job,
      profile,
      isHi,
      audioBlob: includeAudio ? audioBlob : null
    });
    if (result?.shared) {
      setSharedSuccess(true);
      setTimeout(() => {
        setSharedSuccess(false);
        onClose();
      }, 1400);
    }
  };

  const handlePreviewTTS = () => {
    speakText(voiceScript, 'hi-IN');
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-brandSurface w-full max-w-sm rounded-3xl p-5 shadow-card border border-brandBorder space-y-4 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-brandMuted hover:text-brandCharcoal rounded-full"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-700 flex items-center justify-center shrink-0">
            <MessageCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-brandCharcoal font-hindi">
              {isHi ? 'व्हाट्सऐप वॉइस अलर्ट भेजें' : 'WhatsApp Voice-Note Referral'}
            </h3>
            <p className="text-[11px] text-brandMuted">
              {isHi ? 'दोस्त कारीगर को 1 टैप में काम की जानकारी भेजें' : 'Forward this audio job alert to fellow workers'}
            </p>
          </div>
        </div>

        {/* Job Preview Strip */}
        <div className="bg-brandBg border border-brandBorder rounded-2xl p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-brandCharcoal truncate">{job.title}</span>
            <span className="text-xs font-extrabold text-primary shrink-0">₹{job.dailyWage}/दिन</span>
          </div>
          <p className="text-[11px] text-brandMuted truncate">{job.location}</p>
          <button
            type="button"
            onClick={handlePreviewTTS}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline pt-0.5"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{isHi ? 'ऑडियो अलर्ट सुनें' : 'Preview Hindi Audio Alert'}</span>
          </button>
        </div>

        {/* Option 1: 1-Tap Instant WhatsApp Forward */}
        <button
          type="button"
          onClick={() => handleShare(false)}
          className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-all"
        >
          <Share2 className="w-4 h-4" />
          <span>
            {isHi ? '1-टैप में व्हाट्सऐप पर भेजें (ऑडियो लिंक)' : '1-Tap Forward on WhatsApp (Audio Alert)'}
          </span>
        </button>

        {/* Divider */}
        <div className="flex items-center gap-2 text-[10px] text-brandMuted font-semibold uppercase">
          <span className="h-px flex-1 bg-brandBorder" />
          <span>{isHi ? 'या अपनी आवाज़ जोड़ें' : 'Or add your voice note'}</span>
          <span className="h-px flex-1 bg-brandBorder" />
        </div>

        {/* Option 2: Record Personal Voice Note */}
        <div className="bg-brandBg/80 border border-brandBorder rounded-2xl p-3 space-y-2.5">
          {!audioBlob ? (
            <div className="flex items-center justify-between gap-2">
              <div className="text-left">
                <p className="text-xs font-bold text-brandCharcoal">
                  {isRecording
                    ? (isHi ? `रिकॉर्डिंग चालू... (${recordSeconds}s)` : `Recording... (${recordSeconds}s)`)
                    : (isHi ? 'अपनी आवाज़ में संदेश बोलें' : 'Record a 10s Voice Note')}
                </p>
                <p className="text-[10px] text-brandMuted">
                  {isHi ? 'जैसे: "भाई कल कल्याणपुर में बढ़िया काम है"' : 'e.g. "Brother, good mason site tomorrow!"'}
                </p>
              </div>
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                  isRecording
                    ? 'bg-red-500 text-white animate-pulse'
                    : 'bg-primary text-white hover:bg-primary-dark'
                }`}
              >
                {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isHi ? `वॉइस नोट तैयार (${recordSeconds}s)` : `Voice note ready (${recordSeconds}s)`}
                </span>
                <button
                  type="button"
                  onClick={resetRecording}
                  className="text-[11px] font-semibold text-brandMuted hover:text-brandCharcoal flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  {isHi ? 'दोबारा' : 'Redo'}
                </button>
              </div>
              <audio controls src={audioUrl} className="w-full h-8" />
              <button
                type="button"
                onClick={() => handleShare(true)}
                className="w-full py-2.5 px-3 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isHi ? 'वॉइस नोट के साथ व्हाट्सऐप भेजें' : 'Share Voice Note on WhatsApp'}</span>
              </button>
            </div>
          )}

          {recError && <p className="text-[11px] text-amber-700 font-medium">{recError}</p>}
        </div>

        {sharedSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-2.5 text-center text-xs font-bold flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{isHi ? 'व्हाट्सऐप पर भेजने के लिए तैयार!' : 'Ready to share on WhatsApp!'}</span>
          </div>
        )}
      </div>
    </div>
  );
}
