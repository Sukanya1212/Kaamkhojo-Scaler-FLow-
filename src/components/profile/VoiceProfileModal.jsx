import React, { useState, useEffect } from 'react';
import { Mic, CheckCircle, RotateCcw, X, Volume2, User, Phone, Wrench, MapPin } from 'lucide-react';
import MicButton from '../voice/MicButton';
import SoundWaves from '../voice/SoundWaves';
import { useVoice } from '../../hooks/useVoice';
import { useWorker } from '../../context/WorkerContext';
import { parseSpokenQuery } from '../../services/intentService';
import PhotoPicker from './PhotoPicker';

/**
 * Step-by-step Voice Profile Creator:
 * 1. Asks for Name ("Aapka naam kya hai?")
 * 2. Asks for Trade ("Aapka hunar kya hai? Jaise rajmistri, labour, electrician?")
 * 3. Asks for City ("Aap kis shahar mein kaam dhoondh rahe hain?")
 * 4. Confirmation Readout ("Humne samjha: Naam ..., Hunar ..., Shahar ... Kya save karein?")
 */
export default function VoiceProfileModal({ isOpen, onClose, onProfileCreated }) {
  const { language, updateProfile } = useWorker();
  const isHi = language === 'hi-IN';

  const {
    isListening,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    speak,
    cancelSpeech
  } = useVoice(language);

  // Steps: 1: Name, 2: Phone, 3: Password/Pin, 4: Skill, 5: City, 6: Confirm
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    password: '1234',
    primarySkill: 'rajmistri',
    primarySkillLabel: 'राजमिस्त्री (Mason)',
    skills: ['राजमिस्त्री (Mason)'],
    experience: '5 साल',
    preferredLocation: 'Kanpur',
    preferredLanguage: 'hi-IN',
    dailyWageExpectation: '₹800',
    verified: true,
    photoData: null
  });
  const [errorMsg, setErrorMsg] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const stepPrompts = {
    1: {
      hi: 'आपका शुभ नाम क्या है? कृपया बोलकर बताएं।',
      en: 'What is your full name? Please speak.'
    },
    2: {
      hi: 'आपका 10 अंकों का मोबाइल नंबर क्या है?',
      en: 'What is your 10-digit mobile number?'
    },
    3: {
      hi: 'लॉगिन के लिए अपना 4 अंकों का सुरक्षा पिन बोलें। जैसे 1 2 3 4',
      en: 'Set your 4-digit security PIN for login. e.g. 1 2 3 4'
    },
    4: {
      hi: 'आपका मुख्य हुनर क्या है? जैसे राजमिस्त्री, मजदूर, या इलेक्ट्रीशियन?',
      en: 'What is your primary trade? e.g. Mason, Labour, or Electrician?'
    },
    5: {
      hi: 'आप किस शहर में काम करना चाहते हैं?',
      en: 'Which city do you prefer to work in?'
    }
  };

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      promptCurrentStep(1);
    }
    return () => {
      cancelSpeech();
    };
  }, [isOpen]);

  const promptCurrentStep = (currStep) => {
    const text = isHi ? stepPrompts[currStep]?.hi : stepPrompts[currStep]?.en;
    if (text) {
      setTimeout(() => {
        speak(text, isHi ? 'hi-IN' : 'en-IN', () => {
          startListening();
        });
      }, 300);
    }
  };

  // React to voice recognition
  useEffect(() => {
    if (transcript && isListening) {
      stopListening();
      handleProcessAnswer(transcript.trim());
    }
  }, [transcript]);

  const handleProcessAnswer = (spoken) => {
    if (step === 1) {
      // Clean name: e.g. "Mera naam Sukanya hai" -> "Sukanya"
      let name = spoken.replace(/mera\s*naam|my\s*name\s*is|naam|hai|hu|hoon/gi, '').trim();
      name = name || 'कारीगर साथी';
      setFormData(prev => ({ ...prev, name }));
      setStep(2);
      promptCurrentStep(2);
    } else if (step === 2) {
      // Extract mobile digits
      let digits = spoken.replace(/\D/g, '');
      if (digits.length > 10) digits = digits.slice(-10);
      // The number identifies the account, so ask again instead of guessing it
      if (digits.length < 10) {
        setErrorMsg(isHi ? 'नंबर पूरा नहीं मिला। कृपया पूरे 10 अंक बोलें।' : 'Please say all 10 digits of your number.');
        promptCurrentStep(2);
        return;
      }
      setErrorMsg(null);
      const phone = `+91 ${digits}`;
      setFormData(prev => ({ ...prev, phone }));
      setStep(3);
      promptCurrentStep(3);
    } else if (step === 3) {
      // Security PIN (e.g. 4 digits)
      let pin = spoken.replace(/\D/g, '').slice(0, 4);
      pin = pin || '1234';
      setFormData(prev => ({ ...prev, password: pin }));
      setStep(4);
      promptCurrentStep(4);
    } else if (step === 4) {
      const parsed = parseSpokenQuery(spoken, language);
      const skill = parsed.skill || 'rajmistri';
      const skillLabel = parsed.skillLabel || 'राजमिस्त्री (Mason)';
      setFormData(prev => ({
        ...prev,
        primarySkill: skill,
        primarySkillLabel: skillLabel,
        skills: [skillLabel]
      }));
      setStep(5);
      promptCurrentStep(5);
    } else if (step === 5) {
      let city = spoken.replace(/mein|in|shahar|city|rehta\s*hu/gi, '').trim();
      city = city || 'Kanpur';
      const finalProfile = {
        ...formData,
        preferredLocation: city
      };
      setFormData(finalProfile);
      setStep(6);

      // Step 6: Full Audio confirmation read-back
      const confirmSpeech = isHi
        ? `प्रोफ़ाइल की जानकारी तैयार है। आपका नाम ${finalProfile.name}, मोबाइल नंबर ${finalProfile.phone}, हुनर ${finalProfile.primarySkillLabel.split(' ')[0]}, और शहर ${city} है। क्या हम आपकी प्रोफ़ाइल सेव करें?`
        : `Profile details ready: Name ${finalProfile.name}, phone ${finalProfile.phone}, trade ${finalProfile.primarySkill}, city ${city}. Confirm to save?`;

      setTimeout(() => {
        speak(confirmSpeech, isHi ? 'hi-IN' : 'en-IN');
      }, 300);
    }
  };

  const handleConfirmProfile = async () => {
    cancelSpeech();
    setErrorMsg(null);
    setIsSaving(true);
    const result = await updateProfile(formData);
    setIsSaving(false);
    if (result.rejected) {
      setErrorMsg(result.message);
      return;
    }
    onProfileCreated(formData);
  };

  const handleRestart = () => {
    cancelSpeech();
    setErrorMsg(null);
    setStep(1);
    promptCurrentStep(1);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-brandSurface w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 text-center shadow-card space-y-4 border border-brandBorder relative max-h-[92vh] overflow-y-auto">
        <button
          onClick={() => {
            cancelSpeech();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 text-brandMuted hover:text-brandCharcoal rounded-full"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Progress Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {[1, 2, 3, 4, 5, 6].map(s => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                s === step
                  ? 'w-6 bg-primary'
                  : s < step
                  ? 'w-2 bg-secondary'
                  : 'w-2 bg-brandBorder'
              }`}
            />
          ))}
        </div>

        {errorMsg && (
          <p role="alert" className="p-2.5 bg-red-50 border border-red-200 text-brandRed rounded-xl text-xs font-semibold">
            {errorMsg}
          </p>
        )}

        {/* Step 1, 2, 3, 4, 5 Active Voice Capture */}
        {step <= 5 && (
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">
                कदम {step} of 5
              </span>
              <h3 className="text-base font-bold text-brandCharcoal font-hindi">
                {isHi ? stepPrompts[step].hi : stepPrompts[step].en}
              </h3>
            </div>

            <SoundWaves isListening={isListening} />

            <div className="min-h-[44px] flex items-center justify-center px-4 bg-brandBg rounded-2xl border border-brandBorder">
              <p className="text-xs font-semibold text-brandCharcoal font-hindi italic">
                "{interimTranscript || transcript || (isListening ? 'बोलिए, हम सुन रहे हैं...' : 'माइक दबाकर बोलें')}"
              </p>
            </div>

            <MicButton
              size="medium"
              isListening={isListening}
              onClick={() => {
                if (isListening) stopListening();
                else startListening();
              }}
              label={isListening ? 'रोकने के लिए दबाएं' : 'माइक चालू करें'}
            />
          </div>
        )}

        {/* Step 6: Final Confirmation */}
        {step === 6 && (
          <div className="space-y-4 py-2">
            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary/15 text-primary text-xs font-bold">
              <CheckCircle className="w-4 h-4 text-secondary" />
              <span>{isHi ? 'प्रोफ़ाइल की जानकारी' : 'Profile Confirmation'}</span>
            </div>

            <h3 className="text-sm font-bold text-brandCharcoal font-hindi">
              {isHi ? 'क्या यह जानकारी सही है?' : 'Are these details correct?'}
            </h3>

            {/* Structured Card */}
            <div className="bg-brandBg border border-brandBorder rounded-2xl p-3.5 space-y-2 text-left text-xs">
              <div className="flex items-center justify-between pb-1.5 border-b border-brandBorder/60">
                <span className="text-brandMuted font-medium">नाम:</span>
                <span className="font-bold text-brandCharcoal font-hindi">{formData.name}</span>
              </div>
              <div className="flex items-center justify-between pb-1.5 border-b border-brandBorder/60">
                <span className="text-brandMuted font-medium">मोबाइल नंबर:</span>
                <span className="font-bold text-brandCharcoal font-hindi">{formData.phone}</span>
              </div>
              <div className="flex items-center justify-between pb-1.5 border-b border-brandBorder/60">
                <span className="text-brandMuted font-medium">हुनर (Trade):</span>
                <span className="font-bold text-primary font-hindi">{formData.primarySkillLabel}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-brandMuted font-medium">पसंदीदा शहर:</span>
                <span className="font-bold text-brandCharcoal font-hindi">{formData.preferredLocation}</span>
              </div>
            </div>

            <PhotoPicker
              name={formData.name}
              photo={formData.photoData}
              isHi={isHi}
              onChange={(photoData) => setFormData((prev) => ({ ...prev, photoData }))}
            />

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmProfile}
                disabled={isSaving}
                className="disabled:opacity-60 w-full py-3 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{isHi ? 'हाँ, प्रोफाइल बनाएं और अप्लाई करें' : 'Confirm & Apply'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="w-full py-2 px-4 rounded-full bg-transparent hover:bg-brandBg text-brandMuted text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isHi ? 'दोबारा बोलकर बताएं' : 'Start Over'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
