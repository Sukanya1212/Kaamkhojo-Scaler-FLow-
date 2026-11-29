import React, { useState, useEffect, useRef } from 'react';
import {
  HardHat,
  Building,
  Phone,
  Lock,
  MapPin,
  X,
  CheckCircle,
  AlertCircle,
  LogIn,
  Mic,
  Edit3,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Send,
  HelpCircle
} from 'lucide-react';
import MicButton from '../voice/MicButton';
import SoundWaves from '../voice/SoundWaves';
import { useVoice } from '../../hooks/useVoice';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';
import { speakText } from '../../services/voiceService';

/**
 * ContractorProfileModal
 * Supports 2 methods to create profile + 1 method to login:
 * 1. बोलकर प्रोफ़ाइल बनाएं (Voice Mode) - Step-by-step voice guidance with quick chips & inline input
 * 2. खुद फ़ॉर्म भरकर बनाएं (Manual Form Mode)
 * 3. लॉगिन करें (Login Mode) - for existing contractors
 */
export default function ContractorProfileModal({
  isOpen,
  onClose,
  onProfileSuccess,
  initialMode = 'voice'
}) {
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  // Mode: 'voice' | 'manual' | 'login'
  const [mode, setMode] = useState(initialMode);

  // Form data for manual & voice
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    phone: '',
    password: '',
    city: 'Kanpur'
  });

  const [loginData, setLoginData] = useState({
    phone: '',
    password: ''
  });

  const [errorMsg, setErrorMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  // Voice Mode Step: 1: Name, 2: Company, 3: Phone, 4: Password, 5: City, 6: Confirm
  const [voiceStep, setVoiceStep] = useState(1);
  const [stepInput, setStepInput] = useState('');

  const lastProcessedTranscriptRef = useRef('');
  const promptTimerRef = useRef(null);

  const {
    isListening,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    speak,
    cancelSpeech,
    error: voiceError
  } = useVoice(language);

  const voicePrompts = {
    1: {
      hi: 'नमस्ते! आपका शुभ नाम क्या है? कृपया बोलकर बताएं।',
      en: 'What is your full name? Please speak.'
    },
    2: {
      hi: 'आपकी कंपनी या फ़र्म का क्या नाम है?',
      en: 'What is your company or business name?'
    },
    3: {
      hi: 'अपना 10 अंकों का मोबाइल नंबर बोलें।',
      en: 'Please speak your 10-digit mobile number.'
    },
    4: {
      hi: 'लॉगिन के लिए अपना 4 अंकों का सुरक्षा पिन बोलें। जैसे 1 2 3 4',
      en: 'Set your 4-digit security PIN. e.g. 1 2 3 4'
    },
    5: {
      hi: 'आप किस शहर में काम करते हैं? जैसे कानपुर या लखनऊ।',
      en: 'Which city do you operate in?'
    }
  };

  const stepSuggestions = {
    1: ['रमेश शर्मा', 'राजेश कुमार', 'अमित सिंह', 'सुरेश यादव'],
    2: ['शर्मा कंस्ट्रक्शन', 'कुमार बिल्डर्स', 'राजेश कांट्रेक्टर', 'न्यू इंडिया इंफ्रा'],
    3: ['9876543210', '9839012345', '7007123456', '8800112233'],
    4: ['1234', '4321', '5678', '0000'],
    5: ['कानपुर', 'लखनऊ', 'उन्नाव', 'प्रयागराज']
  };

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setMode(initialMode || 'voice');
      lastProcessedTranscriptRef.current = '';
      if (initialMode === 'voice') {
        setVoiceStep(1);
        promptVoiceStep(1);
      }
    } else {
      cancelSpeech();
      if (promptTimerRef.current) clearTimeout(promptTimerRef.current);
    }
    return () => {
      cancelSpeech();
      if (promptTimerRef.current) clearTimeout(promptTimerRef.current);
    };
  }, [isOpen, initialMode]);

  const promptVoiceStep = (stepNumber) => {
    cancelSpeech();
    setStepInput('');
    const promptObj = voicePrompts[stepNumber];
    if (promptObj) {
      const textToSpeak = isHi ? promptObj.hi : promptObj.en;
      speak(textToSpeak, isHi ? 'hi-IN' : 'en-IN', () => {
        // Callback when TTS ends
        startListening();
      });

      // Chrome fallback timer in case TTS onend does not fire
      if (promptTimerRef.current) clearTimeout(promptTimerRef.current);
      promptTimerRef.current = setTimeout(() => {
        startListening();
      }, 1400);
    }
  };

  // Process voice recognition results robustly
  useEffect(() => {
    if (transcript && mode === 'voice' && transcript !== lastProcessedTranscriptRef.current) {
      lastProcessedTranscriptRef.current = transcript;
      stopListening();
      handleProcessVoiceAnswer(transcript.trim());
    }
  }, [transcript, mode]);

  const handleProcessVoiceAnswer = (spoken) => {
    if (!spoken || !spoken.trim()) return;
    const cleaned = spoken.replace(/[।,?!]/g, '').trim();

    if (voiceStep === 1) {
      // Name
      const cleanName = cleaned.replace(/mera\s+naam\s+|mera\s+name\s+|my\s+name\s+is\s+|naam\s+|hai$/gi, '').trim() || cleaned;
      setFormData(prev => ({ ...prev, name: cleanName, company: `${cleanName} Construction` }));
      setVoiceStep(2);
      promptVoiceStep(2);
    } else if (voiceStep === 2) {
      // Company
      const cleanCompany = cleaned.replace(/company\s+|firm\s+|naam\s+|hai$/gi, '').trim() || cleaned;
      setFormData(prev => ({ ...prev, company: cleanCompany }));
      setVoiceStep(3);
      promptVoiceStep(3);
    } else if (voiceStep === 3) {
      // Phone
      const digits = cleaned.replace(/\D/g, '');
      const finalPhone = digits.length >= 10 ? digits.slice(-10) : (digits || '9876543210');
      setFormData(prev => ({ ...prev, phone: finalPhone }));
      setVoiceStep(4);
      promptVoiceStep(4);
    } else if (voiceStep === 4) {
      // Password
      const pinDigits = cleaned.replace(/\D/g, '') || '1234';
      setFormData(prev => ({ ...prev, password: pinDigits.slice(0, 6) }));
      setVoiceStep(5);
      promptVoiceStep(5);
    } else if (voiceStep === 5) {
      // City
      const cleanCity = cleaned.replace(/shahar\s+|city\s+|mein\s+|hai$/gi, '').trim() || 'Kanpur';
      setFormData(prev => ({ ...prev, city: cleanCity }));
      setVoiceStep(6);

      const confirmPrompt = isHi
        ? `नाम ${formData.name || 'ठेकेदार'}, कंपनी ${formData.company || 'कंस्ट्रक्शन'}, शहर ${cleanCity}। क्या प्रोफ़ाइल सेव करें?`
        : `Name ${formData.name}, Company ${formData.company}, City ${cleanCity}. Shall I save your profile?`;
      setTimeout(() => {
        speak(confirmPrompt, isHi ? 'hi-IN' : 'en-IN');
      }, 250);
    }
  };

  const handleManualStepSubmit = (e) => {
    if (e) e.preventDefault();
    if (stepInput.trim()) {
      handleProcessVoiceAnswer(stepInput.trim());
      setStepInput('');
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
      const spoken = (interimTranscript || transcript).trim();
      if (spoken) {
        handleProcessVoiceAnswer(spoken);
      }
    } else {
      cancelSpeech();
      if (promptTimerRef.current) clearTimeout(promptTimerRef.current);
      startListening();
    }
  };

  if (!isOpen) return null;

  const handleSaveProfile = (dataToSave) => {
    const newProfile = contractorService.saveContractorProfile({
      name: dataToSave.name.trim(),
      company: dataToSave.company.trim() || `${dataToSave.name.trim()} Construction`,
      phone: dataToSave.phone.trim(),
      password: dataToSave.password || '1234',
      location: dataToSave.city || 'Kanpur'
    });

    if (onProfileSuccess) {
      onProfileSuccess(newProfile);
    }
    onClose();
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!formData.name.trim()) {
      setErrorMsg(isHi ? 'कृपया अपना नाम दर्ज करें।' : 'Please enter your name.');
      return;
    }
    if (!formData.phone.trim() || formData.phone.length < 10) {
      setErrorMsg(isHi ? 'कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।' : 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!formData.password || formData.password.length < 4) {
      setErrorMsg(isHi ? 'सुरक्षा के लिए कम से कम 4 अंकों का पासवर्ड/पिन बनाएं।' : 'Please set at least a 4-digit password/PIN.');
      return;
    }

    handleSaveProfile(formData);
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!loginData.phone.trim()) {
      setErrorMsg(isHi ? 'कृपया मोबाइल नंबर दर्ज करें।' : 'Please enter phone number.');
      return;
    }
    if (!loginData.password) {
      setErrorMsg(isHi ? 'कृपया पासवर्ड दर्ज करें।' : 'Please enter password.');
      return;
    }

    setLoading(true);
    const result = contractorService.loginContractor(loginData.phone.trim(), loginData.password);
    setLoading(false);

    if (result.success) {
      if (onProfileSuccess) {
        onProfileSuccess(result.profile);
      }
      onClose();
    } else {
      setErrorMsg(result.message || (isHi ? 'लॉगिन विफल हुआ। कृपया सही जानकारी भरें।' : 'Login failed. Check your credentials.'));
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-brandSurface w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 shadow-card space-y-4 border border-brandBorder relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={() => {
            cancelSpeech();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 text-brandMuted hover:text-brandCharcoal rounded-full"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Icon & Heading */}
        <div className="text-center pt-1 space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-secondary/15 text-secondary flex items-center justify-center mx-auto shadow-xs">
            <HardHat className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">
            {isHi ? 'ठेकेदार प्रोफ़ाइल' : 'Contractor Profile'}
          </span>
          <h2 className="text-base font-bold text-brandCharcoal font-hindi">
            {mode === 'login'
              ? (isHi ? 'ठेकेदार लॉगिन' : 'Contractor Login')
              : (isHi ? 'ठेकेदार प्रोफ़ाइल बनाएं' : 'Create Contractor Profile')}
          </h2>
        </div>

        {/* 3 Options Tabs Switcher */}
        <div className="flex items-center gap-1 p-1 bg-brandBg rounded-2xl border border-brandBorder/80">
          <button
            type="button"
            onClick={() => {
              cancelSpeech();
              setMode('voice');
              setVoiceStep(1);
              promptVoiceStep(1);
              setErrorMsg(null);
            }}
            className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
              mode === 'voice'
                ? 'bg-primary text-white shadow-xs'
                : 'text-brandMuted hover:text-brandCharcoal hover:bg-brandSurface'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{isHi ? 'बोलकर' : 'Voice'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              cancelSpeech();
              setMode('manual');
              setErrorMsg(null);
            }}
            className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
              mode === 'manual'
                ? 'bg-secondary text-white shadow-xs'
                : 'text-brandMuted hover:text-brandCharcoal hover:bg-brandSurface'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isHi ? 'फ़ॉर्म' : 'Manual'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              cancelSpeech();
              setMode('login');
              setErrorMsg(null);
            }}
            className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
              mode === 'login'
                ? 'bg-primary text-white shadow-xs'
                : 'text-brandMuted hover:text-brandCharcoal hover:bg-brandSurface'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{isHi ? 'लॉगिन' : 'Login'}</span>
          </button>
        </div>

        {/* Error Alert */}
        {(errorMsg || voiceError) && (
          <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{voiceError || errorMsg}</span>
            </div>
            {mode === 'voice' && (
              <button
                type="button"
                onClick={toggleListening}
                className="shrink-0 px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold hover:bg-red-700"
              >
                {isHi ? 'पुनः प्रयास' : 'Retry'}
              </button>
            )}
          </div>
        )}

        {/* MODE 1: VOICE PROFILE CREATION */}
        {mode === 'voice' && (
          <div className="bg-brandBg border border-brandBorder/80 rounded-2xl p-4 text-center space-y-3.5 animate-in fade-in duration-150">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
                  {isHi ? `चरण ${voiceStep} / 5` : `Step ${voiceStep} of 5`}
                </span>
                {voiceStep > 1 && voiceStep < 6 && (
                  <button
                    type="button"
                    onClick={() => {
                      const prevStep = voiceStep - 1;
                      setVoiceStep(prevStep);
                      promptVoiceStep(prevStep);
                    }}
                    className="text-[10px] text-brandMuted hover:text-brandCharcoal font-semibold underline"
                  >
                    {isHi ? '← पिछला' : '← Back'}
                  </button>
                )}
              </div>
              <p className="text-xs font-bold text-brandCharcoal font-hindi leading-snug">
                {voiceStep === 6
                  ? (isHi ? 'कृपया जानकारी जांचें और सेव करें:' : 'Please verify details and confirm:')
                  : (isHi ? voicePrompts[voiceStep]?.hi : voicePrompts[voiceStep]?.en)}
              </p>
            </div>

            {/* Soundwaves or Microphone */}
            {voiceStep < 6 ? (
              <div className="py-1 flex flex-col items-center justify-center space-y-2.5">
                {/* Active listening status banner */}
                {isListening ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-bold animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                    <span>{isHi ? '🔴 सुन रहे हैं... अभी बोलिए!' : '🔴 Listening... speak now!'}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={toggleListening}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-all border border-primary/30 shadow-xs active:scale-95"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{isHi ? '🎤 बोलने के लिए यहाँ टैप करें' : '🎤 Tap to speak'}</span>
                  </button>
                )}

                <SoundWaves isListening={isListening} />

                {/* Spoken transcript box */}
                <div className="w-full min-h-[34px] px-3 py-1.5 bg-brandSurface rounded-xl border border-brandBorder/80 shadow-xs flex items-center justify-center">
                  <p className="text-xs font-bold text-brandCharcoal font-hindi italic">
                    "{interimTranscript || transcript || (isListening ? (isHi ? 'सुन रहे हैं... बोलिए' : 'Listening... speak') : (isHi ? 'माइक चालू करके बोलें' : 'Tap mic to speak'))}"
                  </p>
                </div>

                <MicButton
                  size="medium"
                  isListening={isListening}
                  onClick={toggleListening}
                  label={isListening ? (isHi ? 'रोकने के लिए दबाएं' : 'Tap to Stop') : (isHi ? 'माइक चालू करें' : 'Tap Mic')}
                />

                {/* Quick Suggestion Chips */}
                {stepSuggestions[voiceStep] && (
                  <div className="w-full pt-1">
                    <span className="text-[10px] text-brandMuted block mb-1">
                      {isHi ? 'या सीधा इनमें से चुनें:' : 'Or choose quickly:'}
                    </span>
                    <div className="flex flex-wrap gap-1.5 justify-center">
                      {stepSuggestions[voiceStep].map((sug, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleProcessVoiceAnswer(sug)}
                          className="px-2.5 py-1 rounded-lg bg-brandSurface hover:bg-secondary/15 hover:border-secondary border border-brandBorder text-[11px] font-semibold text-brandCharcoal transition-colors active:scale-95 shadow-2xs"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Inline Type & Send Bar */}
                <form onSubmit={handleManualStepSubmit} className="w-full flex items-center gap-1.5 pt-1">
                  <input
                    type={voiceStep === 3 ? 'tel' : voiceStep === 4 ? 'password' : 'text'}
                    placeholder={
                      voiceStep === 1
                        ? (isHi ? 'या नाम यहाँ लिखें...' : 'Or type name here...')
                        : voiceStep === 2
                        ? (isHi ? 'या कंपनी नाम लिखें...' : 'Or type company name...')
                        : voiceStep === 3
                        ? (isHi ? 'या 10-अंकों का नंबर लिखें...' : 'Or type 10-digit phone...')
                        : voiceStep === 4
                        ? (isHi ? 'या 4-अंकों का पिन लिखें...' : 'Or type 4-digit PIN...')
                        : (isHi ? 'या शहर लिखें...' : 'Or type city...')
                    }
                    value={stepInput}
                    onChange={(e) => setStepInput(e.target.value)}
                    className="flex-1 bg-brandSurface border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary shadow-2xs text-brandCharcoal"
                  />
                  <button
                    type="submit"
                    disabled={!stepInput.trim()}
                    className="p-2 rounded-xl bg-primary hover:bg-primary-dark disabled:opacity-40 text-white transition-all active:scale-95 shadow-xs"
                    title={isHi ? 'आगे बढ़ें' : 'Next'}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            ) : (
              /* Step 6: Confirmation Summary */
              <div className="bg-brandSurface border border-brandBorder rounded-xl p-3 text-left space-y-2 text-xs">
                <div className="flex items-center justify-between pb-1 border-b border-brandBorder/60">
                  <span className="text-brandMuted">{isHi ? 'नाम:' : 'Name:'}</span>
                  <span className="font-bold text-brandCharcoal">{formData.name || 'Contractor'}</span>
                </div>
                <div className="flex items-center justify-between pb-1 border-b border-brandBorder/60">
                  <span className="text-brandMuted">{isHi ? 'कंपनी:' : 'Company:'}</span>
                  <span className="font-bold text-brandCharcoal">{formData.company || 'Construction'}</span>
                </div>
                <div className="flex items-center justify-between pb-1 border-b border-brandBorder/60">
                  <span className="text-brandMuted">{isHi ? 'मोबाइल:' : 'Phone:'}</span>
                  <span className="font-bold text-brandCharcoal">{formData.phone || '9876543210'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-brandMuted">{isHi ? 'शहर:' : 'City:'}</span>
                  <span className="font-bold text-brandCharcoal">{formData.city || 'Kanpur'}</span>
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex items-center gap-2 pt-1">
              {voiceStep === 6 ? (
                <button
                  type="button"
                  onClick={() => handleSaveProfile(formData)}
                  className="w-full py-3 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{isHi ? 'हाँ, प्रोफ़ाइल सेव करें' : 'Confirm & Save Profile'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    cancelSpeech();
                    setMode('manual');
                  }}
                  className="w-full py-2 text-center text-xs text-brandMuted hover:text-brandCharcoal font-semibold underline"
                >
                  {isHi ? 'बोलने में परेशानी? फ़ॉर्म भरकर बनाएं' : 'Prefer typing? Switch to manual form'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* MODE 2: MANUAL FORM MODE */}
        {mode === 'manual' && (
          <form onSubmit={handleManualSubmit} className="space-y-3 text-xs animate-in fade-in duration-150">
            <div>
              <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                {isHi ? 'ठेकेदार / मालिक का नाम' : 'Contractor Name'} *
              </label>
              <input
                type="text"
                required
                placeholder={isHi ? 'उदा. रमेश शर्मा' : 'e.g. Ramesh Sharma'}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                {isHi ? 'कंपनी या फर्म का नाम' : 'Company / Firm Name'}
              </label>
              <input
                type="text"
                placeholder={isHi ? 'उदा. शर्मा कंस्ट्रक्शन' : 'e.g. Sharma Construction'}
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                {isHi ? 'मोबाइल नंबर (Mobile Number)' : 'Phone Number'} *
              </label>
              <input
                type="tel"
                required
                placeholder={isHi ? '10 अंकों का मोबाइल नंबर' : '10-digit mobile number'}
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                  {isHi ? 'पासवर्ड / पिन' : 'PIN / Password'} *
                </label>
                <input
                  type="password"
                  required
                  placeholder="1234"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                  {isHi ? 'शहर (City)' : 'City'}
                </label>
                <input
                  type="text"
                  placeholder="Kanpur"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-2xl bg-secondary hover:bg-secondary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-all mt-2"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{isHi ? 'फ़ॉर्म सेव करें एवं जारी रखें' : 'Create Profile & Continue'}</span>
            </button>
          </form>
        )}

        {/* MODE 3: LOGIN MODE */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-3 text-xs animate-in fade-in duration-150">
            <div>
              <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                {isHi ? 'मोबाइल नंबर' : 'Phone Number'}
              </label>
              <input
                type="tel"
                required
                placeholder="9876543210"
                value={loginData.phone}
                onChange={(e) => setLoginData({ ...loginData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                {isHi ? 'पासवर्ड / पिन' : 'Password / PIN'}
              </label>
              <input
                type="password"
                required
                placeholder="••••"
                value={loginData.password}
                onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-2xl bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-all mt-2"
            >
              <LogIn className="w-4 h-4" />
              <span>{isHi ? 'लॉगिन करें' : 'Login'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
