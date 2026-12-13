import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  ArrowLeft,
  RotateCcw,
  CheckCircle,
  HelpCircle,
  MapPin,
  Briefcase,
  Compass,
  Volume2,
  AlertTriangle,
  Send
} from 'lucide-react';
import MicButton from '../components/voice/MicButton';
import SoundWaves from '../components/voice/SoundWaves';
import TTSButton from '../components/voice/TTSButton';
import { useVoice } from '../hooks/useVoice';
import { parseSpokenQuery } from '../services/intentService';
import { useWorker } from '../context/WorkerContext';

/**
 * Screen 2: Voice Interaction
 * States:
 * 1. Idle
 * 2. Listening
 * 3. Processing
 * 4. Understanding complete (Structured extraction: Skill, Location, Distance)
 * 5. Error / Speech not detected
 */
export default function VoiceSearch() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setActiveVoiceSearch } = useWorker();
  const isHi = language === 'hi-IN';

  const {
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    speak,
    cancelSpeech,
    isSupported,
    setTranscript
  } = useVoice(language);

  // Interaction phase: 'idle' | 'listening' | 'processing' | 'understood' | 'clarifying' | 'error'
  const [phase, setPhase] = useState('idle');
  const [parsedResult, setParsedResult] = useState(null);
  const [manualInput, setManualInput] = useState('');
  const [showManualFallback, setShowManualFallback] = useState(!isSupported);

  // If navigated with prefilled query from example buttons
  useEffect(() => {
    if (location.state?.prefilledQuery) {
      handleProcessSpeech(location.state.prefilledQuery);
    } else {
      // Automatically prompt to listen
      handleStartListening();
    }

    return () => {
      cancelSpeech();
    };
  }, []);

  const handleStartListening = () => {
    setPhase('listening');
    setParsedResult(null);
    startListening();
  };

  const handleStopListening = () => {
    stopListening();
    const fullSpoken = (transcript + ' ' + interimTranscript).trim();
    if (fullSpoken) {
      handleProcessSpeech(fullSpoken);
    } else {
      setPhase('error');
    }
  };

  const handleProcessSpeech = (spokenText) => {
    setPhase('processing');

    setTimeout(() => {
      const parsed = parseSpokenQuery(spokenText, language);
      setParsedResult(parsed);

      if (parsed.intent === 'CHECK_APPLICATION_STATUS') {
        speak('आपकी सबमिट की गई नौकरियों की स्थिति खोल रहे हैं।');
        setTimeout(() => navigate('/my-applications'), 1200);
        return;
      }

      if (!parsed.isComplete && parsed.followUpQuestion) {
        setPhase('clarifying');
        const questionText = isHi ? parsed.followUpQuestionHi : parsed.followUpQuestion;
        setTimeout(() => {
          speak(questionText, isHi ? 'hi-IN' : 'en-IN');
        }, 200);
        return;
      }

      setPhase('understood');

      // Read aloud confirmation in Hindi exactly matching the screen details
      const skillName = parsed.skillLabel ? parsed.skillLabel.split(' ')[0] : 'कारीगर';
      const cityName = parsed.location || 'कानपुर';
      const distanceText = parsed.radius ? `${parsed.radius} किलोमीटर के अंदर` : '5 किलोमीटर के अंदर';

      const spokenSummary = isHi
        ? `हमने आपकी बात समझी। ${cityName} में ${distanceText} ${skillName} का काम। क्या यह सही है?`
        : `We understood: ${skillName} work in ${cityName} within ${distanceText}. Is this correct?`;

      setTimeout(() => {
        speak(spokenSummary, isHi ? 'hi-IN' : 'en-IN');
      }, 200);
    }, 600);
  };

  // React to transcript updates from useVoice hook
  useEffect(() => {
    if (transcript && isListening) {
      // Once final speech segment is captured
      stopListening();
      handleProcessSpeech(transcript);
    }
  }, [transcript]);

  const handleConfirmAndSearch = () => {
    if (!parsedResult) return;

    setActiveVoiceSearch({
      skill: parsedResult.skill || 'rajmistri',
      skillLabel: parsedResult.skillLabel || 'राजमिस्त्री (Mason)',
      location: parsedResult.location || 'Kanpur',
      radius: parsedResult.radius || 5,
      minWage: parsedResult.minWage || null,
      rawQuery: parsedResult.rawText,
      confirmed: true
    });

    navigate('/jobs');
  };

  const handleRetry = () => {
    cancelSpeech();
    setParsedResult(null);
    handleStartListening();
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualInput.trim()) {
      handleProcessSpeech(manualInput.trim());
    }
  };

  return (
    <div className="space-y-4">
      {/* Top back navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => {
            cancelSpeech();
            navigate(-1);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandMuted hover:text-brandCharcoal bg-brandSurface border border-brandBorder px-3 py-1.5 rounded-full"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isHi ? 'वापस जाएं' : 'Back'}</span>
        </button>

        <button
          onClick={() => setShowManualFallback(!showManualFallback)}
          className="text-[11px] font-medium text-brandMuted underline"
        >
          {showManualFallback ? 'आवाज से बोलें' : 'टाइप करके टेस्ट करें'}
        </button>
      </div>

      {/* Main Voice Interaction Card */}
      <div className="bg-brandSurface border border-brandBorder rounded-3xl p-6 shadow-card flex flex-col items-center text-center min-h-[380px] justify-between relative overflow-hidden">

        {/* State 1 & 2: Listening & Active Wave */}
        {phase === 'listening' && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4 w-full">
            <span className="inline-block px-3 py-1 rounded-full bg-secondary/15 text-primary font-bold text-xs animate-pulse">
              {isHi ? 'सुन रहे हैं... बोलिए' : 'Listening... Please speak'}
            </span>

            {/* Sound Wave Bars */}
            <SoundWaves isListening={true} />

            {/* Real-time recognized speech preview */}
            <div className="min-h-[50px] flex items-center justify-center px-4 w-full">
              <p className="text-base font-semibold text-brandCharcoal font-hindi italic">
                "{interimTranscript || transcript || (isHi ? 'बोलिए: मुझे कानपुर में काम चाहिए...' : 'Speak: I need work in Kanpur...')}"
              </p>
            </div>

            <MicButton
              size="large"
              isListening={true}
              onClick={handleStopListening}
              label={isHi ? 'बोलना समाप्त करने के लिए दबाएं' : 'Tap to Stop'}
            />
          </div>
        )}

        {/* State 3: Processing */}
        {phase === 'processing' && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-full border-4 border-secondary/20 border-t-secondary animate-spin" />
            <h3 className="text-base font-bold text-brandCharcoal font-hindi">
              {isHi ? 'आपकी बात समझ रहे हैं...' : 'Understanding your voice...'}
            </h3>
            <p className="text-xs text-brandMuted">
              Analyzing skill, location and distance...
            </p>
          </div>
        )}

        {/* State 4: Understanding Complete - Structured Details Extraction */}
        {phase === 'understood' && parsedResult && (
          <div className="flex-1 flex flex-col items-center justify-center w-full space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/15 text-primary text-xs font-bold">
              <CheckCircle className="w-4 h-4 text-secondary" />
              <span>{isHi ? 'हमने आपकी बात समझी' : 'We Understood Your Request'}</span>
            </div>

            {/* Spoken sentence box */}
            <div className="bg-brandBg border border-brandBorder/80 rounded-2xl p-3.5 w-full text-left">
              <span className="text-[10px] font-bold text-brandMuted uppercase tracking-wider block mb-1">
                {isHi ? 'आपने कहा:' : 'You said:'}
              </span>
              <p className="text-sm font-semibold text-brandCharcoal font-hindi">
                "{parsedResult.rawText}"
              </p>
            </div>

            {/* Structured Extracted Entity Badges */}
            <div className="grid grid-cols-3 gap-2 w-full text-left">
              {/* Skill */}
              <div className="bg-brandBg border border-brandBorder rounded-xl p-2.5">
                <span className="text-[10px] font-bold text-brandMuted uppercase block">
                  {isHi ? 'हुनर (Skill)' : 'Skill'}
                </span>
                <p className="text-xs font-bold text-primary mt-0.5 truncate">
                  {parsedResult.skillLabel || parsedResult.skill || 'राजमिस्त्री'}
                </p>
              </div>

              {/* Location */}
              <div className="bg-brandBg border border-brandBorder rounded-xl p-2.5">
                <span className="text-[10px] font-bold text-brandMuted uppercase block">
                  {isHi ? 'स्थान (City)' : 'City'}
                </span>
                <p className="text-xs font-bold text-primary mt-0.5 truncate">
                  {parsedResult.location || 'कानपुर'}
                </p>
              </div>

              {/* Distance / Radius */}
              <div className="bg-brandBg border border-brandBorder rounded-xl p-2.5">
                <span className="text-[10px] font-bold text-brandMuted uppercase block">
                  {isHi ? 'दूरी (Distance)' : 'Distance'}
                </span>
                <p className="text-xs font-bold text-primary mt-0.5 truncate">
                  {parsedResult.radius ? `${parsedResult.radius} km` : '5 km'}
                </p>
              </div>
            </div>

            {/* Confirmation CTA & Retry */}
            <div className="w-full space-y-2 pt-2">
              <button
                type="button"
                onClick={handleConfirmAndSearch}
                className="w-full py-3.5 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-sm shadow-subtle flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                <span>{isHi ? 'हाँ, यह सही है – नौकरियां दिखाएं' : 'Yes, Show Matching Jobs'}</span>
                <CheckCircle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleRetry}
                className="w-full py-2.5 px-4 rounded-full bg-transparent hover:bg-brandBg text-brandMuted hover:text-brandCharcoal font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isHi ? 'गलत समझा? दोबारा बोलें' : 'Retry Voice Command'}</span>
              </button>
            </div>
          </div>
        )}

        {/* State: Clarification Required (Incomplete query handling) */}
        {phase === 'clarifying' && parsedResult && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4 w-full">
            <div className="w-12 h-12 rounded-full bg-brandAccent/60 flex items-center justify-center text-primary-dark">
              <HelpCircle className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-bold text-brandCharcoal font-hindi">
                {isHi ? 'कृपया एक बात और बताएं:' : 'One more question:'}
              </h3>
              <p className="text-sm text-primary font-bold font-hindi">
                "{isHi
                  ? (parsedResult.followUpQuestionHi || parsedResult.followUpQuestion)
                  : (parsedResult.followUpQuestion || parsedResult.followUpQuestionHi)}"
              </p>
            </div>

            {/* Quick response choice pills */}
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {['राजमिस्त्री (Mason)', 'मजदूर (Labour)', 'इलेक्ट्रीशियन (Electrician)', 'प्लंबर (Plumber)'].map((choice) => (
                <button
                  key={choice}
                  onClick={() => handleProcessSpeech(`Mujhe Kanpur mein ${choice.split(' ')[0]} ka kaam chahiye`)}
                  className="px-3 py-2 rounded-full bg-brandBg border border-brandBorder hover:border-secondary text-xs font-semibold text-brandCharcoal active:scale-95"
                >
                  {choice}
                </button>
              ))}
            </div>

            <button
              onClick={handleStartListening}
              className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{isHi ? 'माइक से जवाब दें' : 'Answer with Mic'}</span>
            </button>
          </div>
        )}

        {/* State 5: Error or Idle */}
        {(phase === 'error' || phase === 'idle') && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4">
            {phase === 'error' && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-xs text-brandRed font-medium max-w-xs">
                <AlertTriangle className="w-4 h-4 mx-auto mb-1" />
                {error || (isHi ? 'आवाज साफ नहीं सुनी जा सकी। कृपया दोबारा बोलें।' : 'Could not hear clearly. Please speak again.')}
              </div>
            )}

            <p className="text-xs font-semibold text-brandCharcoal font-hindi max-w-xs">
              {isHi
                ? 'बोलिए: "मुझे कानपुर में 5 किमी के अंदर राजमिस्त्री का काम चाहिए"'
                : 'Say: "I need mason work in Kanpur within 5 km"'}
            </p>

            <MicButton
              size="large"
              isListening={false}
              onClick={handleStartListening}
              label={isHi ? 'माइक दबाएं और बोलें' : 'Tap Mic to Speak'}
            />
          </div>
        )}
      </div>

      {/* Accessible Secondary Manual Text Input (for testing or unsupported devices) */}
      {showManualFallback && (
        <form onSubmit={handleManualSubmit} className="bg-brandSurface border border-brandBorder rounded-2xl p-3 flex items-center gap-2 shadow-subtle">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="उदा. मुझे कानपुर में राजमिस्त्री का काम चाहिए"
            className="flex-1 bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs text-brandCharcoal focus:outline-none focus:border-secondary font-hindi"
          />
          <button
            type="submit"
            className="p-2 bg-primary text-white rounded-xl active:scale-95 transition-transform"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
    </div>
  );
}
