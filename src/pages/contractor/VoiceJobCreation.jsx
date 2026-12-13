import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  HelpCircle,
  Plus,
  Send,
  Users,
  MapPin,
  Calendar,
  IndianRupee,
  Mic,
  Edit3,
  FileText
} from 'lucide-react';
import MicButton from '../../components/voice/MicButton';
import SoundWaves from '../../components/voice/SoundWaves';
import { useVoice } from '../../hooks/useVoice';
import { parseContractorQuery } from '../../services/contractorIntentService';
import { localizeText } from '../../utils/localize';
import { useWorker } from '../../context/WorkerContext';
import ManualJobForm from '../../components/contractor/ManualJobForm';
import ContractorProfileModal from '../../components/contractor/ContractorProfileModal';
import { contractorService } from '../../services/contractorService';

/**
 * Screen 2: Voice Job Creation & Requirement Extraction
 * Captures contractor voice request, extracts structured entities (multi-category workers, wages, city, date),
 * handles follow-up questions if details missing, and transitions to Preview.
 */
export default function VoiceJobCreation() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useWorker();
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
    isSupported
  } = useVoice(language);

  // Phases: 'listening' | 'processing' | 'extracted' | 'clarifying' | 'error' | 'idle'
  const [phase, setPhase] = useState('idle');
  const [extractedData, setExtractedData] = useState(null);
  const [manualText, setManualText] = useState('');
  const [showManual, setShowManual] = useState(!isSupported);

  // Profile Gating State
  const [contractorProfile, setContractorProfile] = useState(() => contractorService.getContractorProfile());
  const [showProfileModal, setShowProfileModal] = useState(!contractorService.getContractorProfile());

  // 2 Options: 'voice' | 'manual'
  const [mode, setMode] = useState(location.state?.mode || 'voice');

  useEffect(() => {
    // If profile exists and mode is voice, start voice process
    if (contractorService.getContractorProfile()) {
      if (location.state?.prefilledQuery) {
        handleProcessSpeech(location.state.prefilledQuery);
      } else if (mode === 'voice') {
        handleStartListening();
      }
    }

    return () => {
      cancelSpeech();
    };
  }, [mode]);

  const handleStartListening = () => {
    setPhase('listening');
    setExtractedData(null);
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
      const parsed = parseContractorQuery(spokenText, language);
      setExtractedData(parsed);

      if (!parsed.isComplete && parsed.followUpQuestion) {
        setPhase('clarifying');
        const questionToSpeak = isHi ? parsed.followUpQuestionHi : parsed.followUpQuestion;
        setTimeout(() => {
          speak(questionToSpeak, isHi ? 'hi-IN' : 'en-IN');
        }, 200);
        return;
      }

      setPhase('extracted');

      const workerSummary = parsed.workers.map(w => {
        const name = localizeText(w.skillLabel || w.skill, isHi);
        return isHi
          ? `${w.quantity} ${name} (${w.dailyWage ? w.dailyWage + ' रुपये' : ''})`
          : `${w.quantity} ${name}${w.dailyWage ? ' at ' + w.dailyWage + ' rupees per day' : ''}`;
      }).join(isHi ? ' और ' : ' and ');

      const spokenSummary = isHi
        ? `जॉब की जानकारी तैयार है। स्थान ${parsed.location}, काम शुरू ${localizeText(parsed.startDate, true)} से, और ${workerSummary} चाहिए।`
        : `Job details ready: ${workerSummary} in ${parsed.location}, starting ${localizeText(parsed.startDate, false)}.`;

      setTimeout(() => {
        speak(spokenSummary, isHi ? 'hi-IN' : 'en-IN');
      }, 200);
    }, 600);
  };

  // React to voice recognition final transcript
  useEffect(() => {
    if (transcript && isListening) {
      stopListening();
      handleProcessSpeech(transcript);
    }
  }, [transcript]);

  const handleProceedToPreview = () => {
    if (!extractedData) return;
    navigate('/contractor/preview-job', { state: { jobData: extractedData } });
  };

  const handleRetry = () => {
    cancelSpeech();
    setExtractedData(null);
    handleStartListening();
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Top back button */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => {
            cancelSpeech();
            navigate(-1);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandMuted hover:text-brandCharcoal bg-brandSurface border border-brandBorder px-3 py-1.5 rounded-full"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isHi ? 'वापस' : 'Back'}</span>
        </button>

        {mode === 'voice' && (
          <button
            onClick={() => setShowManual(!showManual)}
            className="text-[11px] font-medium text-brandMuted underline"
          >
            {showManual
              ? (isHi ? 'आवाज से बोलें' : 'Speak with Voice')
              : (isHi ? 'टाइप करके टेस्ट करें' : 'Type to Test')}
          </button>
        )}
      </div>

      {/* 2 Options Tab: Voice vs Manual Form */}
      <div className="flex items-center gap-1.5 p-1 bg-brandBg rounded-2xl border border-brandBorder/80">
        <button
          type="button"
          onClick={() => {
            setMode('voice');
            handleStartListening();
          }}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            mode === 'voice'
              ? 'bg-primary text-white shadow-xs'
              : 'text-brandMuted hover:text-brandCharcoal hover:bg-brandSurface'
          }`}
        >
          <Mic className="w-3.5 h-3.5" />
          <span>{isHi ? 'बोलकर पोस्ट करें' : 'Voice Mode'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('manual');
            stopListening();
            cancelSpeech();
          }}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            mode === 'manual'
              ? 'bg-secondary text-white shadow-xs'
              : 'text-brandMuted hover:text-brandCharcoal hover:bg-brandSurface'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{isHi ? 'फ़ॉर्म भरकर पोस्ट करें' : 'Manual Form'}</span>
        </button>
      </div>

      {/* Render based on Mode: Manual Form vs Voice Card */}
      {mode === 'manual' ? (
        <ManualJobForm />
      ) : (
        <>
          {/* Voice Card */}
          <div className="bg-brandSurface border border-brandBorder rounded-3xl p-6 shadow-card flex flex-col items-center text-center min-h-[390px] justify-between relative overflow-hidden">
        {/* Phase: Listening */}
        {phase === 'listening' && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4 w-full">
            <span className="inline-block px-3 py-1 rounded-full bg-secondary/15 text-primary font-bold text-xs animate-pulse">
              {isHi ? 'सुन रहे हैं... बोलिए कितने कारीगर चाहिए' : 'Listening... state required workers'}
            </span>

            <SoundWaves isListening={true} />

            <div className="min-h-[50px] flex items-center justify-center px-4 w-full">
              <p className="text-sm font-semibold text-brandCharcoal font-hindi italic">
                "{interimTranscript || transcript || (isHi ? 'बोलिए: मुझे कल कानपुर में 3 लेबर और 2 मिस्त्री चाहिए...' : 'Speak: I need 3 labour and 2 masons tomorrow in Kanpur...')}"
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

        {/* Phase: Processing */}
        {phase === 'processing' && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-full border-4 border-secondary/20 border-t-secondary animate-spin" />
            <h3 className="text-base font-bold text-brandCharcoal font-hindi">
              {isHi ? 'जॉब की जानकारी निकाल रहे हैं...' : 'Extracting job requirements...'}
            </h3>
            <p className="text-xs text-brandMuted">
              Analyzing worker categories, quantities & wages...
            </p>
          </div>
        )}

        {/* Phase: Extracted Successfully (Screen 3: Requirement Extraction) */}
        {phase === 'extracted' && extractedData && (
          <div className="flex-1 flex flex-col items-center justify-center w-full space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/15 text-primary text-xs font-bold">
              <CheckCircle className="w-4 h-4 text-secondary" />
              <span>{isHi ? 'जॉब की जानकारी तैयार है' : 'Requirements Extracted'}</span>
            </div>

            {/* Spoken original query */}
            <div className="bg-brandBg border border-brandBorder/80 rounded-2xl p-3 w-full text-left">
              <span className="text-[10px] font-bold text-brandMuted uppercase block mb-0.5">
                {isHi ? 'आपने कहा:' : 'Spoken Voice:'}
              </span>
              <p className="text-xs font-semibold text-brandCharcoal font-hindi">
                "{extractedData.rawText}"
              </p>
            </div>

            {/* Extracted Worker Categories Badges */}
            <div className="w-full space-y-2">
              <span className="text-[10px] font-bold text-brandMuted uppercase tracking-wider block text-left">
                {isHi ? 'पहचाने गए कारीगर व दिहाड़ी:' : 'Detected Worker Categories:'}
              </span>

              <div className="space-y-1.5">
                {extractedData.workers.map((w, idx) => (
                  <div key={idx} className="bg-brandBg border border-brandBorder rounded-xl p-2.5 flex items-center justify-between text-left">
                    <div>
                      <span className="text-xs font-bold text-brandCharcoal font-hindi">
                        {w.quantity} × {localizeText(w.skillLabel || w.skill, isHi)}
                      </span>
                      <p className="text-[11px] text-brandMuted">
                        {isHi ? 'स्थान: ' : 'Location: '}{extractedData.location} • {localizeText(extractedData.startDate, isHi)}
                      </p>
                    </div>

                    <div className="bg-brandAccent/50 border border-brandAccent px-2.5 py-1 rounded-lg text-right">
                      <span className="text-xs font-bold text-primary-dark">
                        ₹{w.dailyWage || 500}
                      </span>
                      <span className="text-[10px] text-brandMuted block">{isHi ? '/ दिन' : '/ day'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="w-full space-y-2 pt-2">
              <button
                type="button"
                onClick={handleProceedToPreview}
                className="w-full py-3.5 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-sm shadow-subtle flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
              >
                <span>{isHi ? 'जॉब रिव्यू करें और पब्लिश करें' : 'Review & Publish Job'}</span>
                <CheckCircle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleRetry}
                className="w-full py-2 px-4 rounded-full bg-transparent hover:bg-brandBg text-brandMuted text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isHi ? 'दोबारा बोलकर बताएं' : 'Re-record Request'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Phase: Clarification needed (Missing wage or skill) */}
        {phase === 'clarifying' && extractedData && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4 w-full">
            <div className="w-12 h-12 rounded-full bg-brandAccent/60 flex items-center justify-center text-primary-dark">
              <HelpCircle className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-bold text-brandMuted uppercase tracking-wider">
                {isHi ? 'एक जानकारी और चाहिए:' : 'Additional detail needed:'}
              </h3>
              <p className="text-sm text-primary font-bold font-hindi">
                "{isHi
                  ? (extractedData.followUpQuestionHi || extractedData.followUpQuestion)
                  : (extractedData.followUpQuestion || extractedData.followUpQuestionHi)}"
              </p>
            </div>

            {/* Dynamic quick response pills based on what is missing */}
            {extractedData.missingField === 'skill' ? (
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {[
                  { label: isHi ? 'राजमिस्त्री' : 'Mason', val: 'rajmistri' },
                  { label: isHi ? 'मजदूर' : 'Labour', val: 'labour' },
                  { label: isHi ? 'इलेक्ट्रीशियन' : 'Electrician', val: 'electrician' },
                  { label: isHi ? 'प्लंबर' : 'Plumber', val: 'plumber' }
                ].map(item => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => handleProcessSpeech(`${extractedData.rawText} ${item.val} 700 rupees daily`)}
                    className="px-3.5 py-2 rounded-full bg-brandBg border border-brandBorder hover:border-secondary text-xs font-bold text-brandCharcoal active:scale-95 transition-all"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {[500, 600, 750, 800, 900].map(wage => (
                  <button
                    key={wage}
                    type="button"
                    onClick={() => handleProcessSpeech(`${extractedData.rawText} ${wage} rupees daily`)}
                    className="px-3 py-1.5 rounded-full bg-brandBg border border-brandBorder hover:border-secondary text-xs font-bold text-brandCharcoal active:scale-95"
                  >
                    ₹{wage} {isHi ? '/ दिन' : '/ day'}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleStartListening}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary/10 hover:bg-primary/20 text-xs font-bold text-primary active:scale-95 transition-all"
            >
              <Mic className="w-4 h-4" />
              <span>{isHi ? 'माइक से जवाब दें' : 'Answer with Mic'}</span>
            </button>
          </div>
        )}

        {/* Phase: Error or Idle */}
        {(phase === 'error' || phase === 'idle') && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4">
            {phase === 'error' && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-xs text-brandRed font-medium max-w-xs">
                <AlertTriangle className="w-4 h-4 mx-auto mb-1" />
                {error || (isHi ? 'आवाज साफ नहीं सुनाई दी। कृपया दोबारा बोलें।' : 'Could not hear clearly. Please try again.')}
              </div>
            )}

            <p className="text-xs font-semibold text-brandCharcoal font-hindi max-w-xs">
              {isHi
                ? 'बोलिए: "मुझे कल कानपुर में 3 लेबर और 2 राजमिस्त्री चाहिए, 800 रुपये रोज दूंगा"'
                : 'Say: "I need 3 labour and 2 masons in Kanpur tomorrow with 800 daily wage"'}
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

      {/* Accessible Manual Text fallback for testing */}
      {showManual && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualText.trim()) handleProcessSpeech(manualText.trim());
          }}
          className="bg-brandSurface border border-brandBorder rounded-2xl p-3 flex items-center gap-2 shadow-subtle"
        >
          <input
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="उदा. मुझे कल कानपुर में 3 लेबर और 2 राजमिस्त्री चाहिए..."
            className="flex-1 bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs text-brandCharcoal font-hindi focus:outline-none focus:border-secondary"
          />
          <button
            type="submit"
            className="p-2 bg-primary text-white rounded-xl active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
      </>
      )}

      {/* Contractor Profile Required Gating Modal */}
      <ContractorProfileModal
        isOpen={showProfileModal}
        onClose={() => {
          if (!contractorService.getContractorProfile()) {
            navigate('/contractor');
          } else {
            setShowProfileModal(false);
          }
        }}
        onProfileSuccess={(newProfile) => {
          setContractorProfile(newProfile);
          setShowProfileModal(false);
          if (mode === 'voice') {
            handleStartListening();
          }
        }}
      />
    </div>
  );
}
