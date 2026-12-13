import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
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
  Send,
  Share2,
  Volume2,
  Flame,
  Star
} from 'lucide-react';
import TTSButton from '../components/voice/TTSButton';
import WhatsAppShareModal from '../components/voice/WhatsAppShareModal';
import ProfileRequiredModal from '../components/profile/ProfileRequiredModal';
import VoiceProfileModal from '../components/profile/VoiceProfileModal';
import ManualProfileModal from '../components/profile/ManualProfileModal';
import LoginModal from '../components/common/LoginModal';
import { jobService } from '../services/jobService';
import { shareService } from '../services/shareService';
import { useWorker } from '../context/WorkerContext';
import { speakText, stopSpeech } from '../services/voiceService';
import { useVoice } from '../hooks/useVoice';
import { parseSpokenQuery } from '../services/intentService';
import { localizeText, localizeDescription, formatPostedDate } from '../utils/localize';

/**
 * Screen 4: Job Details
 * Shows contractor info, wage, work duration, workers required, description, and payment terms.
 * Includes 2 primary interactions:
 * 1. Listen to job details
 * 2. Apply for this job (Supports both button and voice "Isme apply karo")
 */
export default function JobDetails() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { applyForJob, hasApplied, language, profile, setReferredBy } = useWorker();
  const isHi = language === 'hi-IN';

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isApplyingVoice, setIsApplyingVoice] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isReferredVisit, setIsReferredVisit] = useState(false);

  // Profile Gating Modals
  const [showProfileRequiredModal, setShowProfileRequiredModal] = useState(false);
  const [showVoiceProfileModal, setShowVoiceProfileModal] = useState(false);
  const [showManualProfileModal, setShowManualProfileModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const { isListening, transcript, startListening, stopListening } = useVoice(language);

  const alreadyApplied = job ? hasApplied(job._id || job.id) : false;

  useEffect(() => {
    let isMounted = true;
    const refParam = searchParams.get('ref');
    const audioParam = searchParams.get('audio');

    if (refParam) {
      setReferredBy(refParam);
      setIsReferredVisit(true);
      shareService.trackReferralEvent({ jobId: id, refCode: refParam, type: 'referral_open' });
    }

    const loadJob = async () => {
      setLoading(true);
      const data = await jobService.getJobById(id);
      if (isMounted) {
        setJob(data);
        setLoading(false);
        if (data && audioParam === '1') {
          setTimeout(() => {
            speakText(shareService.buildHindiVoiceScript(data), 'hi-IN');
          }, 400);
        }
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
        speakText(
          isHi ? 'कृपया बोलें: "इस काम के लिए अप्लाई करो"' : 'Please say: "Apply for this job"',
          language
        );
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
        applicationId: result.application.id,
        job
      }
    });
  };

  const handleProfileCreated = () => {
    setShowVoiceProfileModal(false);
    setShowManualProfileModal(false);
    setShowProfileRequiredModal(false);
    setShowLoginModal(false);
    executeApplication();
  };

  const toggleVoiceApply = () => {
    if (isListening) {
      stopListening();
      setIsApplyingVoice(false);
    } else {
      setIsApplyingVoice(true);
      speakText(
        isHi ? 'अप्लाई करने के लिए बोलिए: "अप्लाई करो"' : 'To apply, please say: "Apply"',
        language,
        () => {
          startListening();
        }
      );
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
        <p className="text-sm font-bold text-brandCharcoal">
          {isHi ? 'काम की जानकारी नहीं मिली।' : 'Job details not found.'}
        </p>
        <button
          onClick={() => navigate('/jobs')}
          className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-full"
        >
          {isHi ? 'वापस नौकरियों पर जाएं' : 'Back to Jobs'}
        </button>
      </div>
    );
  }

  const displayTitle = localizeText(job.title, isHi);
  const displaySkill = localizeText(job.skillLabel || job.skill, isHi);
  const displayStarts = localizeText(job.workStarts, isHi);
  const displayPayment = localizeText(job.paymentTerms, isHi);
  const displayDuration = localizeText(job.duration, isHi);
  const displayDesc = localizeDescription(job, isHi);

  const detailedSpeechText = isHi
    ? `${displayTitle}। ठेकेदार: ${job.contractor.name}। स्थान: ${job.location}। दिहाड़ी: ${job.dailyWage} रुपये रोजाना। काम की अवधि: ${displayDuration}। काम ${displayStarts} से शुरू होगा। कुल ${job.workersRequired} वर्कर की जरूरत है। भुगतान: ${displayPayment}। विवरण: ${displayDesc}`
    : `${displayTitle}. Contractor: ${job.contractor.name}. Location: ${job.location}. Daily wage: ${job.dailyWage} rupees per day. Duration: ${displayDuration}. Starts ${displayStarts}. ${job.workersRequired} workers needed. Payment: ${displayPayment}. Details: ${displayDesc}`;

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

      {/* Referred Audio Alert Banner */}
      {isReferredVisit && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <p className="text-xs font-bold text-emerald-900 font-hindi">
              {isHi
                ? 'दोस्त द्वारा भेजा गया ऑडियो जॉब अलर्ट (0% कमीशन)'
                : 'Audio Job Alert shared by a fellow worker (0% Commission)'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => speakText(shareService.buildHindiVoiceScript(job), 'hi-IN')}
            className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold shrink-0"
          >
            {isHi ? 'सुनें' : 'Play'}
          </button>
        </div>
      )}

      {/* Main Job Header Card */}
      <div className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-card space-y-4">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
            <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
              {displaySkill}
            </span>
            {job.isUrgent && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                <Flame className="w-3 h-3 text-amber-600" />
                {isHi ? 'तत्काल (URGENT)' : 'URGENT'}
              </span>
            )}
            {job.isFeatured && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-primary/10 text-primary border border-primary/20">
                <Star className="w-3 h-3 fill-primary text-primary" />
                {isHi ? 'फीचर्ड' : 'FEATURED'}
              </span>
            )}
          </div>
          <h1 className="text-lg font-bold text-brandCharcoal font-hindi leading-snug">
            {displayTitle}
          </h1>
          <p className="text-[11px] font-semibold text-brandMuted mt-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-secondary" />
            <span>{formatPostedDate(job.createdAt, isHi)}</span>
          </p>
        </div>

        {/* Zero Commission Trust Pill */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/80 border border-emerald-200/80">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{isHi ? '0% कमीशन • कारीगरों के लिए हमेशा मुफ़्त' : '0% Commission • Free Forever for Workers'}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 active:scale-95 transition-all"
          >
            <Share2 className="w-3 h-3" />
            <span>{isHi ? 'व्हाट्सऐप भेजें' : 'WhatsApp'}</span>
          </button>
        </div>

        {/* Wage highlight box */}
        <div className="flex items-center justify-between p-3.5 bg-brandBg border border-brandBorder/80 rounded-2xl">
          <div>
            <span className="text-[11px] font-medium text-brandMuted block">
              {isHi ? 'दिहाड़ी' : 'Daily Wage'}
            </span>
            <div className="flex items-baseline gap-1 text-primary-dark font-bold">
              <span className="text-base">₹</span>
              <span className="text-2xl leading-none">{job.dailyWage}</span>
              <span className="text-xs text-brandMuted font-medium">{isHi ? '/ दिन' : '/ day'}</span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] font-medium text-brandMuted block">
              {isHi ? 'भुगतान का नियम' : 'Payment Terms'}
            </span>
            <span className="text-xs font-bold text-brandCharcoal">
              {displayPayment}
            </span>
          </div>
        </div>

        {/* Meta Grid */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="bg-brandBg/60 border border-brandBorder/60 rounded-xl p-2.5 flex items-start gap-2">
            <Users className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] text-brandMuted block">{isHi ? 'ज़रूरत' : 'Required'}</span>
              <span className="text-xs font-bold text-brandCharcoal">
                {job.workersRequired} {isHi ? 'वर्कर' : 'Workers'}
              </span>
            </div>
          </div>

          <div className="bg-brandBg/60 border border-brandBorder/60 rounded-xl p-2.5 flex items-start gap-2">
            <Calendar className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] text-brandMuted block">{isHi ? 'काम शुरू' : 'Starts'}</span>
              <span className="text-xs font-bold text-brandCharcoal">{displayStarts}</span>
            </div>
          </div>

          <div className="bg-brandBg/60 border border-brandBorder/60 rounded-xl p-2.5 flex items-start gap-2">
            <Clock className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] text-brandMuted block">{isHi ? 'अवधि' : 'Duration'}</span>
              <span className="text-xs font-bold text-brandCharcoal">{displayDuration}</span>
            </div>
          </div>

          <div className="bg-brandBg/60 border border-brandBorder/60 rounded-xl p-2.5 flex items-start gap-2">
            <MapPin className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] text-brandMuted block">{isHi ? 'दूरी' : 'Distance'}</span>
              <span className="text-xs font-bold text-brandCharcoal">
                {job.distance} {isHi ? 'km दूर' : 'km away'}
              </span>
            </div>
          </div>

          <div className="col-span-2 bg-brandBg/60 border border-brandBorder/60 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary shrink-0" />
              <span className="text-[10px] font-bold text-brandMuted uppercase">
                {isHi ? 'काम का समय' : 'Job Timing'}
              </span>
            </div>
            <span className="text-xs font-bold text-brandCharcoal">
              {job.workTiming || '9:00 AM - 5:00 PM'}
            </span>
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
                ★ {job.contractor.rating} • {job.contractor.totalHires}+ {isHi ? 'काम दिए' : 'hires'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Work Description (Strictly in selected language) */}
      <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-brandMuted uppercase tracking-wider">
            {isHi ? 'काम का विवरण' : 'Work Description'}
          </span>
          <TTSButton text={displayDesc} size="compact" />
        </div>
        <p className="text-xs text-brandCharcoal font-hindi leading-relaxed">
          {displayDesc}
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
        onStartLoginMode={() => {
          setShowProfileRequiredModal(false);
          setShowLoginModal(true);
        }}
      />

      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onLoginSuccess={handleProfileCreated}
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

      <WhatsAppShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        job={job}
      />
    </div>
  );
}
