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
  HelpCircle,
  Volume2
} from 'lucide-react';
import MicButton from '../voice/MicButton';
import SoundWaves from '../voice/SoundWaves';
import { useVoice } from '../../hooks/useVoice';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';

// Conversational voice intent helpers (Hindi, Hinglish & English)
const isRepeatIntent = (text = '') => {
  const lower = text.toLowerCase();
  return /(repeat|again|say that again|pardon|didn'?t hear|did not hear|what did you say|what was the question|come again|dobara|phir\s*se|fir\s*se|ek\s*baar\s*(aur|phir|fir)|kya\s*kaha|kya\s*bola|kya\s*pucha|samajh\s*nahi\s*aaya|दोबारा|फिर\s*से|एक\s*बार\s*(और|फिर)|क्या\s*कहा|क्या\s*पूछा|समझ\s*नहीं\s*आया)/i.test(lower);
};

const isBackIntent = (text = '') => {
  const lower = text.toLowerCase();
  return /^(back|go back|previous|previous question|pichla|peeche|wapas|पिछला|पीछे|वापस)/i.test(lower);
};

const isConfirmIntent = (text = '') => {
  const lower = text.toLowerCase();
  return /(^|\s)(yes|yeah|yep|yup|sure|ok|okay|save|confirm|done|haan|han|ji\s*haan|theek\s*hai|thik\s*hai|sahi\s*hai|save\s*karo|हाँ|हां|जी\s*हाँ|ठीक\s*है|सही\s*है|सेव)(\s|$)/i.test(lower);
};

const isRejectIntent = (text = '') => {
  const lower = text.toLowerCase();
  return /(^|\s)(no|nope|change|edit|wrong|nahi|nahin|galat|badlo|नहीं|गलत|बदलो)(\s|$)/i.test(lower);
};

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
  // Turn-taking phase: 'asking' (assistant speaking) | 'listening' (user's turn)
  const [conversationPhase, setConversationPhase] = useState('asking');
  const [assistantMessage, setAssistantMessage] = useState('');

  const lastProcessedTranscriptRef = useRef('');
  const listenDelayTimerRef = useRef(null);
  const formDataRef = useRef(formData);
  const modeRef = useRef(mode);
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const {
    isListening,
    isSpeaking,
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
      en: 'Hello! What is your full name? Please tell me.'
    },
    2: {
      hi: 'आपकी कंपनी या फ़र्म का क्या नाम है?',
      en: 'What is your company or business name?'
    },
    3: {
      hi: 'कृपया अपना 10 अंकों का मोबाइल नंबर बताइए।',
      en: 'Please tell me your 10-digit mobile number.'
    },
    4: {
      hi: 'लॉगिन के लिए अपना 4 अंकों का सुरक्षा पिन बोलिए, जैसे 1 2 3 4।',
      en: 'Please set your 4-digit security PIN, for example 1 2 3 4.'
    },
    5: {
      hi: 'आप किस शहर में काम करते हैं? जैसे कानपुर, लखनऊ, आगरा, प्रयागराज या वाराणसी।',
      en: 'Which city do you operate in? For example Kanpur, Lucknow, Agra, Prayagraj, or Varanasi.'
    }
  };

  const stepSuggestions = isHi
    ? {
        1: ['रमेश शर्मा', 'राजेश कुमार', 'अमित सिंह', 'सुरेश यादव'],
        2: ['शर्मा कंस्ट्रक्शन', 'कुमार बिल्डर्स', 'राजेश कांट्रेक्टर', 'न्यू इंडिया इंफ्रा'],
        3: ['9876543210', '9839012345', '7007123456', '8800112233'],
        4: ['1234', '4321', '5678', '0000'],
        5: ['कानपुर', 'लखनऊ', 'आगरा', 'प्रयागराज', 'वाराणसी']
      }
    : {
        1: ['Ramesh Sharma', 'Rajesh Kumar', 'Amit Singh', 'Suresh Yadav'],
        2: ['Sharma Construction', 'Kumar Builders', 'Rajesh Contractors', 'New India Infra'],
        3: ['9876543210', '9839012345', '7007123456', '8800112233'],
        4: ['1234', '4321', '5678', '0000'],
        5: ['Kanpur', 'Lucknow', 'Agra', 'Prayagraj', 'Varanasi']
      };

  // Keep visible assistant question synced whenever user switches Hindi <-> English
  useEffect(() => {
    if (isOpen && mode === 'voice') {
      if (voiceStep === 6) {
        setAssistantMessage(buildConfirmPrompt(formDataRef.current));
      } else if (voicePrompts[voiceStep]) {
        setAssistantMessage(isHi ? voicePrompts[voiceStep].hi : voicePrompts[voiceStep].en);
      }
    }
  }, [language]);

  const clearListenTimer = () => {
    if (listenDelayTimerRef.current) {
      clearTimeout(listenDelayTimerRef.current);
      listenDelayTimerRef.current = null;
    }
  };

  /**
   * Core conversational turn-taking helper:
   * 1. Stops the mic so the assistant never hears itself.
   * 2. Speaks the FULL sentence/question.
   * 3. Only AFTER TTS finishes (onend) + a 350ms natural pause, opens the mic for the user's answer.
   */
  const speakThenListen = (textToSpeak, shouldListenAfter = true) => {
    clearListenTimer();
    stopListening();
    cancelSpeech();
    lastProcessedTranscriptRef.current = '';
    setAssistantMessage(textToSpeak);
    setConversationPhase('asking');

    const ttsLang = isHi ? 'hi-IN' : 'en-IN';
    speak(textToSpeak, ttsLang, () => {
      if (!isOpenRef.current || modeRef.current !== 'voice') return;
      if (!shouldListenAfter) {
        setConversationPhase('listening');
        return;
      }
      // Natural pause after assistant finishes speaking so mic doesn't capture tail echo
      listenDelayTimerRef.current = setTimeout(() => {
        if (!isOpenRef.current || modeRef.current !== 'voice') return;
        setConversationPhase('listening');
        startListening({ interruptSpeech: false });
      }, 350);
    });
  };

  const buildConfirmPrompt = (data) => {
    return isHi
      ? `बहुत बढ़िया! मैंने नोट किया: नाम ${data.name || 'ठेकेदार'}, कंपनी ${data.company || 'कंस्ट्रक्शन'}, मोबाइल ${data.phone}, शहर ${data.city}। क्या मैं आपकी प्रोफ़ाइल सेव कर दूँ? कृपया हाँ या नहीं बोलें।`
      : `Great! I noted: Name ${data.name || 'Contractor'}, Company ${data.company || 'Construction'}, Phone ${data.phone}, City ${data.city}. Should I save your profile? Please say yes or no.`;
  };

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setMode(initialMode || 'voice');
      lastProcessedTranscriptRef.current = '';
      if ((initialMode || 'voice') === 'voice') {
        setVoiceStep(1);
        promptVoiceStep(1);
      }
    } else {
      clearListenTimer();
      stopListening();
      cancelSpeech();
    }
    return () => {
      clearListenTimer();
      stopListening();
      cancelSpeech();
    };
  }, [isOpen, initialMode]);

  const promptVoiceStep = (stepNumber, prefixText = '') => {
    setStepInput('');
    if (stepNumber === 6) {
      const summaryText = buildConfirmPrompt(formDataRef.current);
      speakThenListen(prefixText ? `${prefixText} ${summaryText}` : summaryText, true);
      return;
    }

    const promptObj = voicePrompts[stepNumber];
    if (promptObj) {
      const question = isHi ? promptObj.hi : promptObj.en;
      const fullSpeech = prefixText ? `${prefixText} ${question}` : question;
      speakThenListen(fullSpeech, true);
    }
  };

  const handleRepeatCurrentQuestion = () => {
    const repeatIntro = isHi
      ? 'जी बिल्कुल, मैं सवाल फिर से दोहराता हूँ।'
      : 'Of course, let me repeat the question.';
    promptVoiceStep(voiceStep, repeatIntro);
  };

  // Process voice recognition results strictly when it's the user's turn
  useEffect(() => {
    if (
      transcript &&
      mode === 'voice' &&
      conversationPhase === 'listening' &&
      !isSpeaking &&
      transcript !== lastProcessedTranscriptRef.current
    ) {
      lastProcessedTranscriptRef.current = transcript;
      stopListening();
      handleProcessVoiceAnswer(transcript.trim());
    }
  }, [transcript, mode, conversationPhase, isSpeaking]);

  const handleProcessVoiceAnswer = (spoken) => {
    if (!spoken || !spoken.trim()) return;
    const cleaned = spoken.replace(/[।,?!]/g, '').trim();

    // 1. Check if user asked to repeat the question
    if (isRepeatIntent(cleaned)) {
      handleRepeatCurrentQuestion();
      return;
    }

    // 2. Check if user asked to go back to the previous question
    if (isBackIntent(cleaned) && voiceStep > 1) {
      const prevStep = voiceStep - 1;
      setVoiceStep(prevStep);
      const backAck = isHi ? 'ठीक है, पिछले सवाल पर चलते हैं।' : 'Sure, going back to the previous question.';
      promptVoiceStep(prevStep, backAck);
      return;
    }

    // 3. Step 6: Voice-driven confirmation
    if (voiceStep === 6) {
      if (isConfirmIntent(cleaned)) {
        const savedMsg = isHi
          ? 'बधाई हो! आपकी ठेकेदार प्रोफ़ाइल सेव हो गई है।'
          : 'Congratulations! Your contractor profile has been saved.';
        handleSaveProfile(formDataRef.current).then((isSaved) => {
          if (isSaved) speak(savedMsg, isHi ? 'hi-IN' : 'en-IN');
        });
        return;
      }
      if (isRejectIntent(cleaned)) {
        setVoiceStep(1);
        const restartMsg = isHi
          ? 'कोई बात नहीं, आइए शुरू से सही जानकारी भरते हैं।'
          : 'No problem, let us start over from the beginning.';
        promptVoiceStep(1, restartMsg);
        return;
      }
      const clarifyMsg = isHi
        ? 'माफ़ कीजिए, मैं समझ नहीं पाया। प्रोफ़ाइल सेव करने के लिए हाँ बोलें, या दोबारा सुनने के लिए फिर से बोलें।'
        : 'Sorry, I did not catch that. Please say yes to save your profile, or say repeat to hear the details again.';
      speakThenListen(clarifyMsg, true);
      return;
    }

    if (voiceStep === 1) {
      // Name
      const cleanName = cleaned
        .replace(/^(mera\s+naam|mera\s+name|my\s+name\s+is|i\s+am|naam)\s+/i, '')
        .replace(/\s+(hai|है)$/i, '')
        .trim() || cleaned;
      const updated = { ...formDataRef.current, name: cleanName, company: `${cleanName} Construction` };
      formDataRef.current = updated;
      setFormData(updated);
      setVoiceStep(2);
      const ack = isHi ? `धन्यवाद ${cleanName} जी!` : `Nice to meet you, ${cleanName}!`;
      promptVoiceStep(2, ack);
    } else if (voiceStep === 2) {
      // Company
      const cleanCompany = cleaned
        .replace(/^(meri\s+company\s+ka\s+naam|company\s+name\s+is|company|firm|naam)\s+/i, '')
        .replace(/\s+(hai|है)$/i, '')
        .trim() || cleaned;
      const updated = { ...formDataRef.current, company: cleanCompany };
      formDataRef.current = updated;
      setFormData(updated);
      setVoiceStep(3);
      const ack = isHi ? `बढ़िया, ${cleanCompany} नोट कर लिया है।` : `Got it, ${cleanCompany}.`;
      promptVoiceStep(3, ack);
    } else if (voiceStep === 3) {
      // Phone (validate 10 digits, politely reprompt if incomplete)
      const digits = cleaned.replace(/\D/g, '');
      if (digits.length < 10) {
        const reprompt = isHi
          ? 'मुझे पूरा 10 अंकों का मोबाइल नंबर सुनाई नहीं दिया। कृपया अपना 10 अंकों का नंबर फिर से साफ बोलें।'
          : 'I could not hear all 10 digits of your phone number. Please speak your 10-digit mobile number again.';
        speakThenListen(reprompt, true);
        return;
      }
      const finalPhone = digits.slice(-10);
      const updated = { ...formDataRef.current, phone: finalPhone };
      formDataRef.current = updated;
      setFormData(updated);
      setVoiceStep(4);
      const ack = isHi ? 'मोबाइल नंबर नोट हो गया है।' : 'Mobile number noted.';
      promptVoiceStep(4, ack);
    } else if (voiceStep === 4) {
      // Password / 4-digit PIN (validate at least 4 digits)
      const pinDigits = cleaned.replace(/\D/g, '');
      if (pinDigits.length < 4) {
        const reprompt = isHi
          ? 'कृपया कम से कम 4 अंकों का सुरक्षा पिन बोलें, जैसे 1 2 3 4।'
          : 'Please speak at least a 4-digit security PIN, for example 1 2 3 4.';
        speakThenListen(reprompt, true);
        return;
      }
      const updated = { ...formDataRef.current, password: pinDigits.slice(0, 6) };
      formDataRef.current = updated;
      setFormData(updated);
      setVoiceStep(5);
      const ack = isHi ? 'सुरक्षा पिन सेट हो गया है। अब आखिरी सवाल:' : 'Security PIN is set. Last question:';
      promptVoiceStep(5, ack);
    } else if (voiceStep === 5) {
      // City
      const cleanCity = cleaned
        .replace(/^(mera\s+shahar|my\s+city\s+is|shahar|city|mein)\s+/i, '')
        .replace(/\s+(mein|hai|में|है)$/i, '')
        .trim() || 'Kanpur';
      const updated = { ...formDataRef.current, city: cleanCity };
      formDataRef.current = updated;
      setFormData(updated);
      setVoiceStep(6);
      promptVoiceStep(6);
    }
  };

  const handleManualStepSubmit = (e) => {
    if (e) e.preventDefault();
    if (stepInput.trim()) {
      clearListenTimer();
      stopListening();
      cancelSpeech();
      handleProcessVoiceAnswer(stepInput.trim());
      setStepInput('');
    }
  };

  const toggleListening = () => {
    clearListenTimer();
    if (isListening) {
      stopListening();
      const spoken = (interimTranscript || transcript).trim();
      if (spoken) {
        handleProcessVoiceAnswer(spoken);
      }
    } else {
      cancelSpeech();
      setConversationPhase('listening');
      startListening({ interruptSpeech: true });
    }
  };

  if (!isOpen) return null;

  const handleSaveProfile = async (dataToSave) => {
    setErrorMsg(null);
    setLoading(true);
    const result = await contractorService.registerContractor({
      name: dataToSave.name.trim(),
      company: dataToSave.company.trim() || `${dataToSave.name.trim()} Construction`,
      phone: dataToSave.phone.trim(),
      password: dataToSave.password || '1234',
      location: dataToSave.city || 'Kanpur'
    });
    setLoading(false);

    if (!result.success) {
      setErrorMsg(result.message);
      return false;
    }
    if (onProfileSuccess) {
      onProfileSuccess(result.profile);
    }
    onClose();
    return true;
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

  const handleLoginSubmit = async (e) => {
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
    const result = await contractorService.loginContractor(loginData.phone.trim(), loginData.password);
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
                  {voiceStep === 6
                    ? (isHi ? 'पुष्टिकरण (Confirm)' : 'Final Confirmation')
                    : (isHi ? `चरण ${voiceStep} / 5` : `Step ${voiceStep} of 5`)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRepeatCurrentQuestion}
                    className="inline-flex items-center gap-1 text-[10px] text-primary hover:text-primary-dark font-bold bg-primary/10 px-2 py-0.5 rounded-full"
                    title={isHi ? 'सवाल फिर से सुनें' : 'Repeat Question'}
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>{isHi ? 'फिर से सुनें' : 'Repeat'}</span>
                  </button>
                  {voiceStep > 1 && voiceStep <= 6 && (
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
              </div>
              <p className="text-xs font-bold text-brandCharcoal font-hindi leading-snug pt-0.5">
                {assistantMessage ||
                  (voiceStep === 6
                    ? (isHi ? 'कृपया जानकारी जांचें और सेव करें:' : 'Please verify details and confirm:')
                    : (isHi ? voicePrompts[voiceStep]?.hi : voicePrompts[voiceStep]?.en))}
              </p>
            </div>

            {/* Soundwaves or Microphone */}
            {voiceStep < 6 ? (
              <div className="py-1 flex flex-col items-center justify-center space-y-2.5">
                {/* Turn-Taking Status Banner: Assistant Speaking vs User Listening */}
                {conversationPhase === 'asking' || isSpeaking ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold">
                    <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                    <span>{isHi ? '🔊 सवाल पूछ रहे हैं... कृपया सुनें' : '🔊 Asking question... please listen'}</span>
                  </div>
                ) : isListening ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-bold animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                    <span>{isHi ? '🔴 सुन रहे हैं... अब आप बोलिए!' : '🔴 Listening... your turn to speak!'}</span>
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
                    "{interimTranscript || transcript || (conversationPhase === 'asking' || isSpeaking ? (isHi ? 'सवाल पूरा होने का इंतज़ार करें...' : 'Wait for the question to finish...') : isListening ? (isHi ? 'सुन रहे हैं... जवाब बोलें या "फिर से बोलिए" कहें' : 'Listening... answer or say "repeat"') : (isHi ? 'माइक चालू करके बोलें' : 'Tap mic to speak'))}"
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
              /* Step 6: Confirmation Summary + Voice Confirm Status */
              <div className="space-y-2.5">
                <div className="flex justify-center">
                  {conversationPhase === 'asking' || isSpeaking ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold">
                      <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                      <span>{isHi ? '🔊 जानकारी पढ़ रहे हैं...' : '🔊 Reading summary...'}</span>
                    </span>
                  ) : isListening ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-bold animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                      <span>{isHi ? '🔴 बोलिए "हाँ" या "फिर से सुनें"' : '🔴 Say "Yes" to save or "Repeat"'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={toggleListening}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold border border-primary/30"
                    >
                      <Mic className="w-3 h-3" />
                      <span>{isHi ? 'बोलकर पुष्टि करें (हाँ / नहीं)' : 'Confirm by voice (Yes / No)'}</span>
                    </button>
                  )}
                </div>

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
              </div>
            )}

            {/* Action buttons */}
            <div className="flex items-center gap-2 pt-1">
              {voiceStep === 6 ? (
                <button
                  type="button"
                  onClick={() => handleSaveProfile(formData)}
                  disabled={loading}
                  className="disabled:opacity-60 w-full py-3 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-1.5 active:scale-95 transition-all"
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
