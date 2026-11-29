import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  IndianRupee,
  Calendar,
  Clock,
  Users,
  Building,
  Phone,
  ShieldCheck,
  CheckCircle2,
  Mic,
  Send
} from 'lucide-react';
import TTSButton from '../components/voice/TTSButton';
import ProfileRequiredModal from '../components/profile/ProfileRequiredModal';
import VoiceProfileModal from '../components/profile/VoiceProfileModal';
import ManualProfileModal from '../components/profile/ManualProfileModal';
import { jobService } from '../services/jobService';
import { useWorker } from '../context/WorkerContext';
import { speakText, stopSpeech } from '../services/voiceService';
import { useVoice } from '../hooks/useVoice';
import { parseSpokenQuery } from '../services/intentService';

/**
 * Screen 4: Job Details
 * Shows contractor info, wage, work duration, workers required, description, and payment terms.
 * Includes 2 primary interactions:
 * 1. Listen to job details
 * 2. Apply for this job (Supports both button and voice "Isme apply karo")
 */
export default function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { applyForJob, hasApplied, language, profile } = useWorker();
  const isHi = language === 'hi-IN';

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isApplyingVoice, setIsApplyingVoice] = useState(false);

  // Profile Gating Modals
  const [showProfileRequiredModal, setShowProfileRequiredModal] = useState(false);
  const [showVoiceProfileModal, setShowVoiceProfileModal] = useState(false);
  const [showManualProfileModal, setShowManualProfileModal] = useState(false);

  const { isListening, transcript, startListening, stopListening } = useVoice(language);

  const alreadyApplied = job ? hasApplied(job.id) : false;

  useEffect(() => {
    let isMounted = true;
    const loadJob = async () => {
      setLoading(true);
      const data = await jobService.getJobById(id);
      if (isMounted) {
        setJob(data);
        setLoading(false);
      }
    };
    loadJob();

    return () => {
      isMounted = false;
      stopSpeech();
    };
  }, [id]);

  // Voice command detection for applying ("Isme apply karo" or "Aavedan karo")
  useEffect(() => {
    if (transcript && isListening && job) {
      stopListening();
      setIsApplyingVoice(false);
      const parsed = parseSpokenQuery(transcript, language);
      if (parsed.intent === 'APPLY_FOR_JOB' || /apply|aavedan|kaam.*chahiye/i.test(transcript)) {
        handleApply();
      } else {
        speakText('कृपया बोलें: "इस काम के लिए अप्लाई करो"', language);
      }
    }
  }, [transcript]);

  const handleApply = () => {
    if (!job) return;

    if (!profile) {
      setShowProfileRequiredModal(true);
      return;
    }

    executeApplication();
  };

  const executeApplication = () => {
    const result = applyForJob(job);
    navigate('/application-success', {
      state: {
        jobTitle: job.title,
        contractorName: job.contractor.name,
        dailyWage: job.dailyWage,
        location: job.location,
        applicationId: result.application.id
      }
    });
  };

  const handleProfileCreated = () => {
    setShowVoiceProfileModal(false);
    setShowManualProfileModal(false);
    setShowProfileRequiredModal(false);
    executeApplication();
  };

  const toggleVoiceApply = () => {
    if (isListening) {
      stopListening();
      setIsApplyingVoice(false);
    } else {
      setIsApplyingVoice(true);
      speakText('अप्लाई करने के लिए बोलिए: "अप्लाई करो"', language, () => {
        startListening();
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-24 bg-brandBorder rounded-full animate-pulse" />
        <div className="h-44 bg-brandSurface border border-brandBorder rounded-3xl animate-pulse" />
        <div className="h-60 bg-brandSurface border border-brandBorder rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="p-8 text-center bg-brandSurface border border-brandBorder rounded-3xl space-y-3">
        <p className="text-sm font-bold text-brandCharcoal">काम की जानकारी नहीं मिली।</p>
        <button
          onClick={() => navigate('/jobs')}
          className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-full"
        >
          वापस नौकरियों पर जाएं
        </button>
      </div>
    );
  }

  const detailedSpeechText = `${job.title}। ठेकेदार: ${job.contractor.name}। स्थान: ${job.location}। दिहाड़ी: ${job.dailyWage} रुपये रोजाना। काम की अवधि: ${job.duration}। काम ${job.workStarts} से शुरू होगा। कुल ${job.workersRequired} वर्कर की जरूरत है। भुगतान: ${job.paymentTerms}। विवरण: ${job.workDescriptionHi}`;

  return (
    <div className="space-y-4 pb-12">
      {/* Top back navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandMuted hover:text-brandCharcoal bg-brandSurface border border-brandBorder px-3 py-1.5 rounded-full"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isHi ? 'वापस' : 'Back'}</span>
        </button>

        {/* Listen to all details TTS Button */}
        <TTSButton
          text={detailedSpeechText}
          label={isHi ? 'पूरा विवरण सुनें' : 'Listen to Details'}
          className="bg-brandAccent/60 text-primary-dark font-bold border-brandAccent"
        />
      </div>

      {/* Main Job Header Card */}
      <div className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-card space-y-4">
        <div>
          <span className="text-[11px] font-bold text-secondary uppercase tracking-wider block mb-1">
            {job.skillLabel}
          </span>
          <h1 className="text-lg font-bold text-brandCharcoal font-hindi leading-snug">
            {job.title}
          </h1>
        </div>

        {/* Wage highlight box */}
        <div className="flex items-center justify-between p-3.5 bg-brandBg border border-brandBorder/80 rounded-2xl">
          <div>
            <span className="text-[11px] font-medium text-brandMuted block">
              {isHi ? 'दिहाड़ी (Daily Wage)' : 'Daily Wage'}
            </span>
            <div className="flex items-baseline gap-1 text-primary-dark font-bold">
              <span className="text-base">₹</span>
              <span className="text-2xl leading-none">{job.dailyWage}</span>
              <span className="text-xs text-brandMuted font-medium">/ दिन</span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] font-medium text-brandMuted block">
              {isHi ? 'भुगतान का नियम' : 'Payment Terms'}
            </span>
            <span className="text-xs font-bold text-brandCharcoal">
              {job.paymentTerms}
            </span>
          </div>
        </div>

        {/* Meta Grid */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="bg-brandBg/60 border border-brandBorder/60 rounded-xl p-2.5 flex items-start gap-2">
            <Users className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] text-brandMuted block">{isHi ? 'ज़रूरत' : 'Required'}</span>
              <span className="text-xs font-bold text-brandCharcoal">{job.workersRequired} वर्कर</span>
            </div>
          </div>

          <div className="bg-brandBg/60 border border-brandBorder/60 rounded-xl p-2.5 flex items-start gap-2">
            <Calendar className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] text-brandMuted block">{isHi ? 'काम शुरू' : 'Starts'}</span>
              <span className="text-xs font-bold text-brandCharcoal">{job.workStarts}</span>
            </div>
          </div>

          <div className="bg-brandBg/60 border border-brandBorder/60 rounded-xl p-2.5 flex items-start gap-2">
            <Clock className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] text-brandMuted block">{isHi ? 'अवधि' : 'Duration'}</span>
              <span className="text-xs font-bold text-brandCharcoal">{job.duration}</span>
            </div>
          </div>

          <div className="bg-brandBg/60 border border-brandBorder/60 rounded-xl p-2.5 flex items-start gap-2">
            <MapPin className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] text-brandMuted block">{isHi ? 'दूरी' : 'Distance'}</span>
              <span className="text-xs font-bold text-brandCharcoal">{job.distance} km दूर</span>
            </div>
          </div>
        </div>
      </div>

      {/* Contractor Details */}
      <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-2">
        <span className="text-[11px] font-bold text-brandMuted uppercase tracking-wider block">
          {isHi ? 'ठेकेदार / नियोक्ता' : 'Contractor Information'}
        </span>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-brandCharcoal font-hindi">
                  {job.contractor.name}
                </h4>
                {job.contractor.verified && (
                  <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
                )}
              </div>
              <p className="text-[11px] text-brandMuted">
                ★ {job.contractor.rating} • {job.contractor.totalHires}+ काम दिए
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Work Description */}
      <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-brandMuted uppercase tracking-wider">
            {isHi ? 'काम का विवरण (Work Details)' : 'Work Description'}
          </span>
          <TTSButton text={job.workDescriptionHi} size="compact" />
        </div>
        <p className="text-xs text-brandCharcoal font-hindi leading-relaxed">
          {job.workDescriptionHi}
        </p>
        <p className="text-[11px] text-brandMuted leading-relaxed pt-1 border-t border-brandBorder/50">
          {job.workDescription}
        </p>
      </div>

      {/* Fixed Sticky Action Bar at Bottom for Applying */}
      <div className="fixed bottom-16 left-0 right-0 p-3 bg-brandSurface/95 backdrop-blur-md border-t border-brandBorder z-30">
        <div className="max-w-md mx-auto flex items-center gap-2.5">
          {/* Voice Apply Mic Trigger */}
          {!alreadyApplied && (
            <button
              onClick={toggleVoiceApply}
              className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border transition-all active:scale-95 ${
                isListening
                  ? 'bg-brandRed text-white border-brandRed animate-pulse'
                  : 'bg-brandBg border-brandBorder hover:border-secondary text-primary'
              }`}
              aria-label="बोलकर अप्लाई करें"
            >
              <Mic className="w-5 h-5" />
            </button>
          )}

          {/* Primary Apply Button */}
          {alreadyApplied ? (
            <button
              disabled
              className="flex-1 py-3.5 px-4 rounded-full bg-secondary/15 text-secondary-dark font-bold text-xs flex items-center justify-center gap-2 cursor-default"
            >
              <CheckCircle2 className="w-4 h-4 text-secondary" />
              <span>{isHi ? 'आप इस काम में पहले ही अप्लाई कर चुके हैं' : 'Already Applied'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleApply}
              className="flex-1 py-3.5 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-sm shadow-subtle flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
            >
              <span>{isHi ? 'इस काम के लिए अप्लाई करें' : 'Apply for this Job'}</span>
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Profile Gating Modals */}
      <ProfileRequiredModal
        isOpen={showProfileRequiredModal}
        onClose={() => setShowProfileRequiredModal(false)}
        onStartVoiceMode={() => {
          setShowProfileRequiredModal(false);
          setShowVoiceProfileModal(true);
        }}
        onStartManualMode={() => {
          setShowProfileRequiredModal(false);
          setShowManualProfileModal(true);
        }}
      />

      <VoiceProfileModal
        isOpen={showVoiceProfileModal}
        onClose={() => setShowVoiceProfileModal(false)}
        onProfileCreated={handleProfileCreated}
      />

      <ManualProfileModal
        isOpen={showManualProfileModal}
        onClose={() => setShowManualProfileModal(false)}
        onProfileCreated={handleProfileCreated}
      />
    </div>
  );
}
