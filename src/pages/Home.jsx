import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  Search,
  Briefcase,
  MapPin,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { useWorker } from '../context/WorkerContext';
import { jobService } from '../services/jobService';
import { localizeText, formatPostedDate } from '../utils/localize';
import LocationPermissionModal from '../components/common/LocationPermissionModal';
import ProfileRequiredModal from '../components/profile/ProfileRequiredModal';
import VoiceProfileModal from '../components/profile/VoiceProfileModal';
import ManualProfileModal from '../components/profile/ManualProfileModal';
import LoginModal from '../components/common/LoginModal';

/**
 * Screen 1: Redesigned Homepage matching the user's reference image:
 * - Top Forest Green Hero Banner: "कामखोजो" + "Demo App", "काम ढूंढना अब आसान!", "बोलिए और अपना काम खोजिए।"
 * - Tap to speak in Hindi central voice input box.
 * - "आप क्या करना चाहते हैं?" Feature Cards:
 *     1. "काम ढूंढें" (Worker)
 *     2. "काम दें" (Contractor)
 * - "Nearby jobs" with Mason, Labour clean cards.
 * - Location Permission Modal and "Profile Required" Voice Gating on Job Apply.
 */
export default function Home() {
  const navigate = useNavigate();
  const { language, setAppMode, profile, applyForJob, userLocation, setUserLocation } = useWorker();
  const isHi = language === 'hi-IN';

  const [nearbyJobs, setNearbyJobs] = useState([]);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [pendingJobToApply, setPendingJobToApply] = useState(null);

  // Profile Gating Modals
  const [showProfileRequiredModal, setShowProfileRequiredModal] = useState(false);
  const [showVoiceProfileModal, setShowVoiceProfileModal] = useState(false);
  const [showManualProfileModal, setShowManualProfileModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    async function loadJobs() {
      // 1. Try worker's city + trade skill first
      let results = await jobService.getJobs({
        location: userLocation.city || 'Kanpur',
        skill: profile?.primarySkill || null
      });
      // 2. If none match the worker's exact trade, show all jobs in their city
      if (results.length === 0 && profile?.primarySkill) {
        results = await jobService.getJobs({
          location: userLocation.city || 'Kanpur'
        });
      }
      // 3. If still none in that city, show all active jobs across cities
      if (results.length === 0) {
        results = await jobService.getJobs({});
      }
      setNearbyJobs(results.slice(0, 4));
    }
    loadJobs();
  }, [userLocation.city, profile?.primarySkill]);

  // Handle Role Exploration: "काम ढूंढें" (Worker)
  const handleChooseWorker = () => {
    setAppMode('worker');
    if (!userLocation.isAllowed) {
      setShowLocationModal(true);
    } else {
      navigate('/jobs');
    }
  };

  // Handle Role Exploration: "काम दें" (Contractor)
  const handleChooseContractor = () => {
    setAppMode('contractor');
    navigate('/contractor');
  };

  // Location granted callback
  const handleLocationAllowed = (loc) => {
    setUserLocation(loc);
    setShowLocationModal(false);
    navigate('/jobs');
  };

  // Job application attempt with Profile Gating
  const handleApplyClick = (e, job) => {
    e.stopPropagation();
    setPendingJobToApply(job);

    if (!profile) {
      // Worker has not created profile yet -> Open Voice-Prompted Gating Modal
      setShowProfileRequiredModal(true);
    } else {
      // Profile exists -> Proceed directly to application
      executeApply(job);
    }
  };

  const executeApply = (job) => {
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

  // Profile Created / Logged-in Callback
  const handleProfileCreated = (newProfile) => {
    setShowVoiceProfileModal(false);
    setShowManualProfileModal(false);
    setShowProfileRequiredModal(false);
    setShowLoginModal(false);

    // Auto-resume application if user had clicked apply on a job
    if (pendingJobToApply) {
      executeApply(pendingJobToApply);
      setPendingJobToApply(null);
    } else {
      navigate('/jobs');
    }
  };

  return (
    <div className="space-y-5 -mx-4 -mt-4">
      {/* 1. Top Green Banner matching user reference PDF/image */}
      <section className="bg-[#114b30] text-white pt-6 pb-7 px-5 rounded-b-[2rem] shadow-subtle relative overflow-hidden">
        {/* Top Header line */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-xl font-bold tracking-tight font-hindi">
            {isHi ? 'कामखोजो' : 'KaamKhojo'}
          </span>

        </div>

        {/* Title and Subtitle */}
        <div className="space-y-1 mb-5">
          <h1 className="text-2xl font-extrabold tracking-tight font-hindi leading-tight">
            {isHi ? 'काम ढूंढना अब आसान!' : 'Finding Work Is Now Easy!'}
          </h1>
          <p className="text-xs text-white/80 font-hindi">
            {isHi ? 'बोलिए और अपना काम खोजिए।' : 'Speak and discover nearby jobs.'}
          </p>
        </div>

        {/* Big White Voice Search Input Box */}
        <div
          onClick={() => navigate('/voice-search')}
          className="bg-white rounded-2xl p-5 shadow-card text-center cursor-pointer active:scale-[0.99] transition-transform hover:shadow-lg group"
        >
          <div className="w-12 h-12 rounded-full bg-brandBg border border-brandBorder mx-auto flex items-center justify-center text-primary group-hover:scale-105 transition-transform mb-2">
            <Mic className="w-6 h-6 stroke-[2.2]" />
          </div>
          <p className="text-xs font-semibold text-brandMuted group-hover:text-primary transition-colors">
            {isHi ? 'माइक दबाकर बोलें (Tap to speak in Hindi)' : 'Tap to speak in English'}
          </p>
        </div>

        {/* Zero Commission & 5-City Launch Trust Strip */}
        <div className="mt-3.5 flex items-center justify-center gap-2 text-[11px] font-semibold text-emerald-100/95">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span>
            {isHi
              ? '0% कमीशन • कारीगरों के लिए हमेशा मुफ़्त • 5 UP शहरों में उपलब्ध'
              : '0% Commission • Free Forever for Workers • Live in 5 UP Cities'}
          </span>
        </div>
      </section>

      {/* Main Container below Banner */}
      <div className="px-4 space-y-6">
        {/* 2. "आप क्या करना चाहते हैं?" Feature Exploration Section */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-brandCharcoal font-hindi">
            {isHi ? 'आप क्या करना चाहते हैं?' : 'What would you like to do?'}
          </h2>

          <div className="grid grid-cols-2 gap-3">
            {/* Card 1: काम ढूंढें (Worker) */}
            <button
              type="button"
              onClick={handleChooseWorker}
              className="bg-brandSurface hover:bg-[#F2F6F1] border border-brandBorder/80 rounded-2xl p-4 text-center shadow-subtle flex flex-col items-center justify-center space-y-1.5 active:scale-[0.98] transition-all group"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                <Search className="w-5 h-5 stroke-[2.2]" />
              </div>
              <span className="text-sm font-bold text-brandCharcoal font-hindi group-hover:text-primary">
                {isHi ? 'काम ढूंढें' : 'Find Work'}
              </span>
              <span className="text-[11px] text-brandMuted font-medium">
                {isHi ? 'कारीगर (Worker)' : 'Worker'}
              </span>
            </button>

            {/* Card 2: काम दें (Contractor) */}
            <button
              type="button"
              onClick={handleChooseContractor}
              className="bg-brandSurface hover:bg-[#F2F6F1] border border-brandBorder/80 rounded-2xl p-4 text-center shadow-subtle flex flex-col items-center justify-center space-y-1.5 active:scale-[0.98] transition-all group"
            >
              <div className="w-10 h-10 rounded-full bg-secondary/15 flex items-center justify-center text-secondary group-hover:bg-secondary group-hover:text-white transition-colors">
                <Briefcase className="w-5 h-5 stroke-[2.2]" />
              </div>
              <span className="text-sm font-bold text-brandCharcoal font-hindi group-hover:text-secondary-dark">
                {isHi ? 'काम दें' : 'Post Work'}
              </span>
              <span className="text-[11px] text-brandMuted font-medium">
                {isHi ? 'ठेकेदार (Contractor)' : 'Contractor'}
              </span>
            </button>
          </div>
        </section>

        {/* 3. Nearby Jobs Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-brandCharcoal font-hindi">
              {isHi ? 'आस-पास के काम' : 'Nearby Jobs'}
            </h2>
            <button
              onClick={() => navigate('/jobs')}
              className="text-xs font-semibold text-primary hover:text-primary-dark"
            >
              {isHi ? 'सभी देखें' : 'View All'}
            </button>
          </div>

          <div className="space-y-2.5">
            {nearbyJobs.map((job) => {
              const jobId = job._id || job.id;
              return (
                <div
                  key={jobId}
                  onClick={() => navigate(`/jobs/${jobId}`)}
                  className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle hover:border-secondary/40 transition-all cursor-pointer relative"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-brandCharcoal font-hindi">
                        {localizeText(job.title, isHi)}
                      </h3>
                      <div className="flex items-baseline gap-1 font-bold text-primary-dark mt-1">
                        <span className="text-base leading-none">₹{job.dailyWage}</span>
                        <span className="text-xs text-brandMuted font-medium">{isHi ? '/ दिन' : '/ day'}</span>
                      </div>
                      <p className="text-[11px] text-brandMuted mt-1">
                        {job.city || 'Kanpur'} • {job.distance} {isHi ? 'किमी दूर' : 'km away'} • {job.workersRequired} {isHi ? 'वर्कर' : 'vacancies'}
                      </p>
                      <p className="text-[10px] font-semibold text-secondary mt-0.5">
                        {formatPostedDate(job.createdAt, isHi)}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {isHi ? 'उपलब्ध' : 'Available'}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => handleApplyClick(e, job)}
                        className="px-3 py-1.5 rounded-full bg-primary hover:bg-primary-dark text-white text-[11px] font-bold shadow-subtle active:scale-95 transition-transform"
                      >
                        {isHi ? 'अप्लाई करें' : 'Apply Now'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <p className="text-[11px] text-center text-brandMuted pt-2 pb-4">
          Illustrative prototype screen • KaamKhojo Voice Platform
        </p>
      </div>

      {/* Modals */}
      <LocationPermissionModal
        isOpen={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onAllow={handleLocationAllowed}
      />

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
    </div>
  );
}
