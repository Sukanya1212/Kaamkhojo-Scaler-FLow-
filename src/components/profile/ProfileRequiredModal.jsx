import React, { useEffect } from 'react';
import { UserCheck, Mic, Edit3, X, Sparkles } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import { speakText } from '../../services/voiceService';

/**
 * Voice-prompted Modal triggered when an unregistered worker attempts to apply:
 * Tells them via speak and text: "कृपया पहले अपनी प्रोफाइल बनाएं ताकि ठेकेदार आपसे संपर्क कर सके"
 */
export default function ProfileRequiredModal({
  isOpen,
  onClose,
  onStartVoiceMode,
  onStartManualMode,
  onStartLoginMode
}) {
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const audioPrompt = isHi
    ? 'कृपया काम के लिए अप्लाई करने से पहले अपनी प्रोफाइल बनाएं, ताकि ठेकेदार आपसे संपर्क कर सके।'
    : 'Please create your profile first before applying, so the contractor can contact you.';

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        speakText(audioPrompt, isHi ? 'hi-IN' : 'en-IN');
      }, 250);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-brandSurface w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 text-center shadow-card space-y-4 border border-brandBorder relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-brandMuted hover:text-brandCharcoal rounded-full"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-14 h-14 rounded-2xl bg-secondary/15 text-primary flex items-center justify-center mx-auto mt-2">
          <UserCheck className="w-7 h-7" />
        </div>

        <div className="space-y-1.5 px-2">
          <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">
            {isHi ? 'प्रोफ़ाइल आवश्यक है' : 'Profile Required'}
          </span>
          <h3 className="text-base font-bold text-brandCharcoal font-hindi leading-snug">
            {isHi ? 'कृपया अप्लाई करने से पहले अपनी प्रोफ़ाइल बनाएं' : 'Create Profile to Apply'}
          </h3>
          <p className="text-xs text-brandMuted leading-relaxed">
            {isHi
              ? 'ठेकेदार आपके हुनर और फोन नंबर को देखकर ही काम पर रखेंगे।'
              : 'The contractor needs your trade and phone number to hire you.'}
          </p>
        </div>

        {/* 2 Choice Options */}
        <div className="space-y-2.5 pt-1">
          {/* Option 1: Voice Mode (Recommended) */}
          <button
            type="button"
            onClick={onStartVoiceMode}
            className="w-full py-3.5 px-4 rounded-2xl bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-between active:scale-[0.98] transition-transform group"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Mic className="w-4 h-4" />
              </div>
              <div className="text-left">
                <span className="block font-bold text-xs">
                  {isHi ? 'बोलकर प्रोफाइल बनाएं' : 'Create via Voice Mode'}
                </span>
                <span className="text-[10px] text-white/80 block">
                  {isHi ? 'बोलिए नाम और हुनर, 30 सेकंड में तैयार' : 'Speak your name & trade (Fast)'}
                </span>
              </div>
            </div>
            <Sparkles className="w-4 h-4 text-brandAccent" />
          </button>

          {/* Option 2: Manual Mode */}
          <button
            type="button"
            onClick={onStartManualMode}
            className="w-full py-3 px-4 rounded-2xl bg-brandBg hover:bg-brandBorder/50 border border-brandBorder text-brandCharcoal font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Edit3 className="w-3.5 h-3.5 text-brandMuted" />
            <span>{isHi ? 'खुद फॉर्म भरकर बनाएं (Manual Form)' : 'Fill Form Manually'}</span>
          </button>

          {/* Option 3: Login if already registered */}
          <button
            type="button"
            onClick={() => {
              if (onStartLoginMode) {
                onStartLoginMode();
              } else {
                onClose();
                if (window.onTriggerLogin) window.onTriggerLogin();
              }
            }}
            className="w-full py-2 px-4 rounded-xl text-primary hover:underline text-xs font-bold"
          >
            {isHi ? 'पहले से खाता है? लॉगिन करें' : 'Already have an account? Login'}
          </button>
        </div>
      </div>
    </div>
  );
}
