import React, { useState, useEffect, useRef } from 'react';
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
  Clock,
  IndianRupee,
  Mic,
  Edit3,
  FileText,
  Volume2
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

// Voice intent helpers for the confirmation & modification loop
const isModifyIntent = (text = '') =>
  /(modify|modification|change|edit|update|badal|badlo|badalna|सही नहीं|बदल|बदलाव)/i.test(text);

const isProceedIntent = (text = '') =>
  /(^|\s)(proceed|submit|publish|confirm|correct|all\s*good|looks\s*good|no\s*change|no\s*modification|yes|yeah|ok|okay|done|haan|han|ji\s*haan|theek\s*hai|sahi\s*hai|aage\s*badho|publish\s*karo|हाँ|हां|ठीक\s*है|सही\s*है|आगे\s*बढ़ें|पब्लिश)(\s|$)/i.test(text);

/**
 * Parses direct spoken modifications like:
 * - "job timing 10 to 6" / "10 am to 6 pm" / "8 se 4"
 * - "wage 700" / "700 rupees"
 * - "5 labour" / "count 4"
 * - "location Lucknow" / "in Varanasi"
 * - "start today" / "Monday"
 */
function applyVoiceModification(currentData, spokenText) {
  const lower = spokenText.toLowerCase();
  const updated = {
    ...currentData,
    workers: (currentData.workers || []).map((w) => ({ ...w }))
  };
  const changes = [];

  // 1. Timing change: e.g., "10 to 6", "10:00 am to 6:00 pm", "8 se 4"
  const timeMatch = lower.match(
    /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:to|se|-|से|तक)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i
  );
  if (timeMatch) {
    const h1 = parseInt(timeMatch[1], 10);
    const m1 = timeMatch[2] || '00';
    const p1 = (timeMatch[3] || (h1 >= 6 && h1 <= 11 ? 'AM' : 'AM')).toUpperCase();
    const h2 = parseInt(timeMatch[4], 10);
    const m2 = timeMatch[5] || '00';
    const p2 = (timeMatch[6] || (h2 <= 8 || h2 < h1 ? 'PM' : 'PM')).toUpperCase();
    updated.workTiming = `${h1}:${m1} ${p1} - ${h2}:${m2} ${p2}`;
    changes.push(`timing (${updated.workTiming})`);
  }

  // 2. Wage change: e.g. "wage 700", "700 rupees", "dihadi 800"
  const wageMatch =
    lower.match(/(?:wage|salary|pay|payment|rate|dihadi|दिहाड़ी|रुपये|rupees|rs|₹)\s*(?:to|is|ko|should be|be)?\s*(\d{3,4})/i) ||
    lower.match(/(\d{3,4})\s*(?:rs|rupaye|rupees|₹|daily|per\s*day|रुपये)/i);
  if (wageMatch && parseInt(wageMatch[1], 10) >= 200 && updated.workers.length > 0) {
    const newWage = parseInt(wageMatch[1], 10);
    updated.workers[0].dailyWage = newWage;
    changes.push(`daily wage (₹${newWage})`);
  }

  // 3. Worker count change: e.g. "5 labour", "count 4", "quantity 6", "4 workers"
  const qtyMatch =
    lower.match(/(?:count|quantity|workers?|labour|mason|rajmistri|electrician|plumber|painter|carpenter|संख्या)\s*(?:to|is|should be)?\s*(\d{1,2})/i) ||
    lower.match(/(\d{1,2})\s*(?:workers?|labour|mason|rajmistri|electrician|plumber|painter|carpenter|मजदूर|कारीगर)/i);
  if (qtyMatch && parseInt(qtyMatch[1], 10) >= 1 && updated.workers.length > 0) {
    const newQty = parseInt(qtyMatch[1], 10);
    updated.workers[0].quantity = newQty;
    changes.push(`count (${newQty})`);
  }

  // 4. Location change
  const locParsed = parseContractorQuery(spokenText);
  if (locParsed.location && /(kanpur|lucknow|agra|prayagraj|varanasi|banaras|delhi|कानपुर|लखनऊ|आगरा|प्रयागराज|वाराणसी|दिल्ली)/i.test(lower)) {
    updated.location = locParsed.location;
    changes.push(`location (${locParsed.location})`);
  }

  // 5. Start date change
  if (/(today|aaj|आज)/i.test(lower)) {
    updated.startDate = 'Today (आज से)';
    changes.push('start date (Today)');
  } else if (/(tomorrow|kal|कल)/i.test(lower)) {
    updated.startDate = 'Tomorrow (कल से)';
    changes.push('start date (Tomorrow)');
  } else if (/(monday|somwar|सोमवार)/i.test(lower)) {
    updated.startDate = 'Monday (सोमवार से)';
    changes.push('start date (Monday)');
  }

  return { updated, changes };
}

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
    isSpeaking,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    speak,
    cancelSpeech,
    isSupported
  } = useVoice(language);

  // Phases: 'listening' | 'processing' | 'extracted' | 'modifying' | 'clarifying' | 'error' | 'idle'
  const [phase, setPhase] = useState('idle');
  const [extractedData, setExtractedData] = useState(null);
  const [lastChangeNote, setLastChangeNote] = useState(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [manualText, setManualText] = useState('');
  const [showManual, setShowManual] = useState(!isSupported);

  const listenTimerRef = useRef(null);
  const extractedRef = useRef(null);
  const phaseRef = useRef(phase);
  const lastTranscriptRef = useRef('');

  useEffect(() => {
    extractedRef.current = extractedData;
  }, [extractedData]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const clearListenTimer = () => {
    if (listenTimerRef.current) {
      clearTimeout(listenTimerRef.current);
      listenTimerRef.current = null;
    }
  };

  const speakThenListen = (textToSpeak) => {
    clearListenTimer();
    stopListening();
    cancelSpeech();
    lastTranscriptRef.current = '';
    speak(textToSpeak, isHi ? 'hi-IN' : 'en-IN', () => {
      listenTimerRef.current = setTimeout(() => {
        startListening({ interruptSpeech: false });
      }, 350);
    });
  };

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
      clearListenTimer();
      stopListening();
      cancelSpeech();
    };
  }, [mode]);

  const handleStartListening = () => {
    clearListenTimer();
    cancelSpeech();
    setPhase('listening');
    setExtractedData(null);
    setLastChangeNote(null);
    startListening();
  };

  const handleDirectPublish = async (jobPayload) => {
    const dataToPublish = jobPayload || extractedRef.current;
    if (!dataToPublish || isPublishing) return;
    clearListenTimer();
    stopListening();
    cancelSpeech();
    setIsPublishing(true);

    const created = contractorService.publishJob({
      ...dataToPublish,
      workTiming: dataToPublish.workTiming || '9:00 AM - 5:00 PM',
      boostPlan: 'free'
    });
    await contractorService.uploadJob(created);

    setIsPublishing(false);
    navigate('/contractor/published-success', {
      state: { publishedJob: contractorService.getJobById(created.id) || created }
    });
  };

  const askForConfirmationOrModify = (jobObj, introPrefix = '') => {
    const timing = jobObj.workTiming || '9:00 AM - 5:00 PM';
    const workerSummary = (jobObj.workers || []).map(w => {
      const name = localizeText(w.skillLabel || w.skill, isHi);
      return isHi
        ? `${w.quantity} ${name} (${w.dailyWage ? w.dailyWage + ' रुपये' : ''})`
        : `${w.quantity} ${name}${w.dailyWage ? ' at ' + w.dailyWage + ' rupees per day' : ''}`;
    }).join(isHi ? ' और ' : ' and ');

    const spokenSummary = isHi
      ? `${introPrefix}जॉब की जानकारी: ${workerSummary}, स्थान ${jobObj.location}, समय ${timing}। क्या सभी जानकारी सही है, या कोई बदलाव करना है? पब्लिश करने के लिए 'आगे बढ़ें' बोलें, या बदलाव बताएं।`
      : `${introPrefix}Job details: ${workerSummary} in ${jobObj.location}, timing ${timing}. Are all details correct, or do you need any modification? Say proceed to publish, or tell me what to change.`;

    setPhase('extracted');
    speakThenListen(spokenSummary);
  };

  const handleEnterModifyMode = () => {
    setPhase('modifying');
    const prompt = isHi
      ? 'आप किस जानकारी में बदलाव करना चाहते हैं? जैसे बोलें "समय 10 से 6", "दिहाड़ी 700", या "शहर लखनऊ"।'
      : 'What changes would you like to make? You can say "timing 10 to 6", "wage 700", "location Lucknow", or "5 labour".';
    speakThenListen(prompt);
  };

  const handleStopListening = () => {
    stopListening();
    const fullSpoken = (transcript + ' ' + interimTranscript).trim();
    if (fullSpoken) {
      handleVoiceInputByPhase(fullSpoken);
    } else {
      setPhase('error');
    }
  };

  const handleVoiceInputByPhase = (spokenText) => {
    const currPhase = phaseRef.current;
    const currData = extractedRef.current;

    // Handle conversational confirmation / modification loop when job is already extracted
    if ((currPhase === 'extracted' || currPhase === 'modifying') && currData) {
      // 1. Check if user directly stated a modification (e.g. "timing 10 to 6", "wage 700")
      const { updated, changes } = applyVoiceModification(currData, spokenText);
      if (changes.length > 0) {
        setExtractedData(updated);
        extractedRef.current = updated;
        setLastChangeNote(
          isHi ? `अपडेट किया गया: ${changes.join(', ')}` : `Updated: ${changes.join(', ')}`
        );
        const prefix = isHi ? 'बदलाव सेव हो गया। ' : 'Updated! ';
        askForConfirmationOrModify(updated, prefix);
        return;
      }

      // 2. If in 'extracted' phase, check if user asked to modify vs proceed
      if (currPhase === 'extracted') {
        if (isModifyIntent(spokenText)) {
          handleEnterModifyMode();
          return;
        }
        if (isProceedIntent(spokenText)) {
          handleDirectPublish(currData);
          return;
        }
        const clarify = isHi
          ? 'पब्लिश करने के लिए "आगे बढ़ें" बोलें, या बदलाव के लिए बोलें जैसे "समय 10 से 6"।'
          : 'Please say "proceed" to publish, or tell me what to change like "timing 10 to 6".';
        speakThenListen(clarify);
        return;
      }

      // 3. In 'modifying' phase, if user said "proceed"
      if (currPhase === 'modifying') {
        if (isProceedIntent(spokenText)) {
          handleDirectPublish(currData);
          return;
        }
        const retryMod = isHi
          ? 'मैं बदलाव समझ नहीं पाया। कृपया ऐसे बोलें: "समय 10 से 6" या "दिहाड़ी 700"।'
          : 'I could not catch the change. Please say something like "timing 10 to 6" or "wage 700".';
        speakThenListen(retryMod);
        return;
      }
    }

    handleProcessSpeech(spokenText);
  };

  const handleProcessSpeech = (spokenText) => {
    setPhase('processing');

    setTimeout(() => {
      const parsed = parseContractorQuery(spokenText, language);
      const withDefaults = {
        ...parsed,
        workTiming: parsed.workTiming || '9:00 AM - 5:00 PM'
      };
      setExtractedData(withDefaults);
      extractedRef.current = withDefaults;

      if (!withDefaults.isComplete && withDefaults.followUpQuestion) {
        setPhase('clarifying');
        const questionToSpeak = isHi ? withDefaults.followUpQuestionHi : withDefaults.followUpQuestion;
        speakThenListen(questionToSpeak);
        return;
      }

      askForConfirmationOrModify(withDefaults);
    }, 500);
  };

  // React to voice recognition final transcript
  useEffect(() => {
    if (transcript && isListening && !isSpeaking && transcript !== lastTranscriptRef.current) {
      lastTranscriptRef.current = transcript;
      stopListening();
      handleVoiceInputByPhase(transcript);
    }
  }, [transcript, isListening, isSpeaking]);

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

        {/* Phase: Extracted Successfully OR Modifying */}
        {(phase === 'extracted' || phase === 'modifying') && extractedData && (
          <div className="flex-1 flex flex-col items-center justify-center w-full space-y-3.5">
            <div className="flex items-center justify-between w-full">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/15 text-primary text-xs font-bold">
                <CheckCircle className="w-4 h-4 text-secondary" />
                <span>
                  {phase === 'modifying'
                    ? (isHi ? 'बदलाव बताएं' : 'Tell Me What to Change')
                    : (isHi ? 'क्या सभी जानकारी सही है?' : 'Are All Details Correct?')}
                </span>
              </div>

              {isSpeaking ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                  <Volume2 className="w-3 h-3 animate-pulse" />
                  {isHi ? 'बोल रहे हैं...' : 'Speaking...'}
                </span>
              ) : isListening ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full animate-pulse">
                  <Mic className="w-3 h-3" />
                  {isHi ? 'सुन रहे हैं...' : 'Listening...'}
                </span>
              ) : null}
            </div>

            {lastChangeNote && (
              <div className="w-full px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold text-left">
                ✓ {lastChangeNote}
              </div>
            )}

            {phase === 'modifying' && (
              <div className="w-full p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold text-left space-y-0.5">
                <p>{isHi ? 'सीधे बोलकर बदलाव करें:' : 'Speak any change directly:'}</p>
                <p className="text-[11px] text-amber-800/90">
                  {isHi
                    ? '"समय 10 से 6", "दिहाड़ी 700", "5 मजदूर", "लखनऊ"'
                    : '"timing 10 to 6", "wage 700", "5 labour", "location Lucknow"'}
                </p>
              </div>
            )}

            {/* Extracted Worker Categories Badges */}
            <div className="w-full space-y-2">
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
                      <p className="text-[11px] text-brandMuted flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-primary" />
                        <span>{isHi ? 'समय: ' : 'Timing: '}{extractedData.workTiming || '9:00 AM - 5:00 PM'}</span>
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

            {/* Conversational Actions */}
            <div className="w-full space-y-2 pt-1">
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => handleDirectPublish(extractedData)}
                className="w-full py-3.5 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-sm shadow-subtle flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
              >
                <span>
                  {isPublishing
                    ? (isHi ? 'पब्लिश हो रहा है...' : 'Publishing...')
                    : (isHi ? 'हाँ, आगे बढ़ें और पब्लिश करें' : 'Yes, Proceed & Publish')}
                </span>
                <CheckCircle className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleEnterModifyMode}
                  className="py-2.5 px-3 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>{isHi ? 'बोलकर बदलें' : 'Modify by Voice'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleProceedToPreview}
                  className="py-2.5 px-3 rounded-full bg-brandBg hover:bg-brandBorder/50 border border-brandBorder text-brandCharcoal text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isHi ? 'प्रीव्यू में बदलें' : 'Edit in Form'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleRetry}
                className="w-full py-1.5 px-4 rounded-full bg-transparent hover:bg-brandBg text-brandMuted text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isHi ? 'शुरू से दोबारा बोलें' : 'Start Over'}</span>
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
