import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HardHat,
  Users,
  Briefcase,
  PlusCircle,
  ArrowRight,
  Sparkles,
  MapPin,
  Calendar,
  Volume2,
  CheckCircle2,
  Clock,
  Mic,
  Edit3,
  ShieldCheck,
  LogOut,
  UserCheck
} from 'lucide-react';
import MicButton from '../../components/voice/MicButton';
import TTSButton from '../../components/voice/TTSButton';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';
import ContractorProfileModal from '../../components/contractor/ContractorProfileModal';
import { defaultContractorProfile } from '../../data/sampleContractorJobs';

export default function ContractorDashboard() {
  const navigate = useNavigate();
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const [jobs, setJobs] = useState([]);
  const [contractorProfile, setContractorProfile] = useState(() => contractorService.getContractorProfile());
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [pendingMode, setPendingMode] = useState('voice');

  const loadJobs = () => setJobs(contractorService.getPostedJobsWithApplications());

  useEffect(() => {
    loadJobs();
    contractorService.fetchReceivedApplications().then(loadJobs);
  }, []);

  const activeJobs = jobs.filter(j => j.status === 'Active');
  const totalWorkersNeeded = activeJobs.reduce((acc, j) => acc + (j.totalWorkersRequired || 0), 0);
  const totalApplications = jobs.reduce((acc, j) => acc + (j.applicationsCount || 0), 0);

  const exampleVoiceCommands = [
    {
      text: "मुझे कल कानपुर में 3 labour और 2 rajmistri चाहिए, labour 500 और mistri 800",
      query: "Mujhe kal Kanpur mein 3 labour aur 2 rajmistri chahiye. Labour ko 500 rupaye aur rajmistri ko 800 rupaye daily dunga."
    },
    {
      text: "कल लखनऊ में 2 electricians चाहिए, 850 रुपये दिहाड़ी",
      query: "Kal Lucknow mein 2 electricians chahiye, 850 rupaye daily wage dunga."
    },
    {
      text: "मुझे कानपुर में 4 plumbers चाहिए, सोमवार से काम शुरू",
      query: "Mujhe Kanpur mein 4 plumbers chahiye, kaam Monday se shuru hoga, 750 rupaye daily."
    }
  ];

  const handlePostJobClick = (chosenMode) => {
    setPendingMode(chosenMode);
    if (!contractorService.getContractorProfile()) {
      setShowProfileModal(true);
    } else {
      navigate('/contractor/create-job', { state: { mode: chosenMode } });
    }
  };

  const handleExampleClick = (query) => {
    if (!contractorService.getContractorProfile()) {
      setPendingMode('voice');
      setShowProfileModal(true);
    } else {
      navigate('/contractor/create-job', { state: { prefilledQuery: query, mode: 'voice' } });
    }
  };

  return (
    <div className="space-y-5 pb-12">
      {/* 1. Header Greeting Section */}
      <section className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-subtle relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/15 text-secondary-dark text-xs font-bold">
              <HardHat className="w-3.5 h-3.5 text-secondary" />
              <span>{isHi ? 'ठेकेदार पोर्टल' : 'Contractor Mode'}</span>
            </div>

            {contractorProfile ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-brandCharcoal flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
                  {contractorProfile.name}
                </span>
                <button
                  onClick={() => {
                    contractorService.logoutContractor();
                    setContractorProfile(null);
                  }}
                  title={isHi ? "लॉगआउट" : "Logout"}
                  className="p-1 rounded-full text-brandMuted hover:text-brandRed"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="text-xs font-bold text-secondary hover:underline flex items-center gap-1"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>{isHi ? 'प्रोफ़ाइल बनाएं / लॉगिन' : 'Create Profile'}</span>
              </button>
            )}
          </div>

          <h1 className="text-xl font-bold text-brandCharcoal leading-tight font-hindi">
            {isHi ? 'नमस्ते! आज कितने workers चाहिए?' : 'Namaste! How many workers do you need?'}
          </h1>

          <p className="text-xs text-brandMuted leading-relaxed">
            {isHi
              ? 'बिना परेशानी के, बोलकर या फ़ॉर्म भरकर अपनी साइट के लिए तुरंत कारीगर खोजें।'
              : 'Post your site requirements simply by speaking or filling a quick form.'}
          </p>

          {/* 100% Free Launch Banner + Freemium Boost Highlight */}
          <div className="mt-2 bg-emerald-50 border border-emerald-200 rounded-2xl p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <p className="text-[11px] font-bold text-emerald-900 font-hindi leading-snug">
                {isHi
                  ? 'लॉन्च ऑफर: बेसिक जॉब पोस्टिंग 100% मुफ़्त (0% कमीशन) • वैकल्पिक अर्जेंट बूस्ट और 50 SMS अलर्ट उपलब्ध'
                  : 'Launch Offer: Standard Posting 100% Free (0% Commission) • Optional Urgent Boost & 50-Worker SMS Alerts'}
              </p>
            </div>
          </div>

          {!contractorProfile && (
            <div className="pt-2">
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <HardHat className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>{isHi ? 'जॉब पोस्ट करने के लिए ठेकेदार प्रोफ़ाइल आवश्यक है' : 'Contractor profile required to post jobs'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="px-3 py-1 rounded-full bg-secondary hover:bg-secondary-dark text-white font-bold text-[11px] shadow-xs active:scale-95 transition-all"
                >
                  {isHi ? 'बनाएं' : 'Create'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="absolute -right-8 -bottom-8 w-28 h-28 rounded-full bg-secondary/10 pointer-events-none" />
      </section>

      {/* 2. Job Posting 2 Options: Voice Mode vs Manual Form */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-brandCharcoal font-hindi">
            {isHi ? 'जॉब पोस्ट करने का तरीका चुनें' : 'Choose How to Post Job'}
          </h2>
          <span className="text-[11px] font-bold text-secondary">
            {isHi ? '2 आसान विकल्प' : '2 Simple Options'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Option 1: बोलकर पोस्ट करें (Voice Mode) */}
          <button
            type="button"
            onClick={() => handlePostJobClick('voice')}
            className="bg-brandSurface hover:bg-[#F2F6F1] border-2 border-primary/25 hover:border-primary rounded-3xl p-5 text-center shadow-card flex flex-col items-center justify-center space-y-2.5 active:scale-[0.98] transition-all group"
          >
            <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-white transition-all shadow-xs">
              <Mic className="w-7 h-7 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-sm font-bold text-brandCharcoal font-hindi block group-hover:text-primary">
                {isHi ? 'बोलकर पोस्ट करें' : 'Voice Mode'}
              </span>
              <span className="text-[10px] text-brandMuted font-medium block mt-0.5">
                {isHi ? 'माइक दबाकर बोलें' : 'Tap & speak requirement'}
              </span>
            </div>
          </button>

          {/* Option 2: फ़ॉर्म भरकर पोस्ट करें (Manual Form Mode) */}
          <button
            type="button"
            onClick={() => handlePostJobClick('manual')}
            className="bg-brandSurface hover:bg-[#F2F6F1] border-2 border-secondary/25 hover:border-secondary rounded-3xl p-5 text-center shadow-card flex flex-col items-center justify-center space-y-2.5 active:scale-[0.98] transition-all group"
          >
            <div className="w-14 h-14 rounded-full bg-secondary/15 border border-secondary/20 flex items-center justify-center text-secondary group-hover:scale-110 group-hover:bg-secondary group-hover:text-white transition-all shadow-xs">
              <Edit3 className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-sm font-bold text-brandCharcoal font-hindi block group-hover:text-secondary-dark">
                {isHi ? 'फ़ॉर्म भरकर पोस्ट करें' : 'Manual Form'}
              </span>
              <span className="text-[10px] text-brandMuted font-medium block mt-0.5">
                {isHi ? 'खुद जानकारी भरें' : 'Select trade & wages'}
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* 3. Small Clean Statistics Bar */}
      <section className="grid grid-cols-3 gap-2">
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-3 shadow-subtle text-center">
          <span className="text-[10px] font-bold text-brandMuted uppercase block">
            {isHi ? 'सक्रिय पोस्ट' : 'Active Jobs'}
          </span>
          <span className="text-lg font-bold text-primary mt-0.5 block">
            {activeJobs.length}
          </span>
        </div>

        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-3 shadow-subtle text-center">
          <span className="text-[10px] font-bold text-brandMuted uppercase block">
            {isHi ? 'ज़रूरत' : 'Workers Req.'}
          </span>
          <span className="text-lg font-bold text-brandCharcoal mt-0.5 block">
            {totalWorkersNeeded}
          </span>
        </div>

        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-3 shadow-subtle text-center">
          <span className="text-[10px] font-bold text-brandMuted uppercase block">
            {isHi ? 'आवेदन मिले' : 'Applications'}
          </span>
          <span className="text-lg font-bold text-secondary mt-0.5 block">
            {totalApplications}
          </span>
        </div>
      </section>

      {/* 4. Example Voice Prompts */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold text-brandMuted uppercase tracking-wider">
            {isHi ? 'आप ऐसे बोलकर पोस्ट कर सकते हैं:' : 'Example Voice Commands:'}
          </h2>
          <TTSButton
            text="ठेकेदार बोल सकते हैं: मुझे कल कानपुर में 3 लेबर और 2 राजमिस्त्री चाहिए। लेबर को 500 रुपये और राजमिस्त्री को 800 रुपये रोजाना दूंगा।"
            size="compact"
          />
        </div>

        <div className="space-y-2">
          {exampleVoiceCommands.map((ex, idx) => (
            <button
              key={idx}
              onClick={() => handleExampleClick(ex.query)}
              className="w-full text-left bg-brandSurface hover:bg-brandBg border border-brandBorder hover:border-secondary/50 rounded-2xl p-3 shadow-subtle transition-all active:scale-[0.99] flex items-center justify-between gap-2.5 group"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-secondary/10 flex items-center justify-center shrink-0 mt-0.5 text-secondary">
                  <Volume2 className="w-3.5 h-3.5" />
                </div>
                <p className="text-xs font-semibold text-brandCharcoal font-hindi leading-snug">
                  "{ex.text}"
                </p>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-brandMuted group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>
      </section>

      {/* 5. Recent Job Listings */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-brandCharcoal font-hindi">
            {isHi ? 'हाल ही में पोस्ट की गई जॉब्स' : 'Recent Job Posts'}
          </h2>
          <button
            onClick={() => navigate('/contractor/my-jobs')}
            className="text-xs font-semibold text-primary hover:text-primary-dark"
          >
            {isHi ? 'सभी देखें' : 'View All'}
          </button>
        </div>

        {jobs.length === 0 ? (
          <div className="bg-brandSurface border border-brandBorder rounded-2xl p-6 text-center space-y-2 shadow-subtle">
            <Briefcase className="w-7 h-7 text-brandMuted mx-auto opacity-50" />
            <p className="text-xs font-bold text-brandCharcoal font-hindi">
              {isHi ? 'आपने अभी तक कोई जॉब पोस्ट नहीं की है' : 'No jobs posted yet'}
            </p>
            <p className="text-[11px] text-brandMuted">
              {isHi
                ? 'ऊपर दिए गए "बोलकर पोस्ट करें" या "फ़ॉर्म भरकर पोस्ट करें" से अपनी पहली जॉब पोस्ट करें।'
                : 'Use Voice Mode or Manual Form above to post your first job.'}
            </p>
          </div>
        ) : (
          <div className="bg-brandSurface border border-brandBorder rounded-2xl divide-y divide-brandBorder shadow-subtle">
            {jobs.slice(0, 3).map((job) => (
              <div
                key={job.id}
                onClick={() => navigate('/contractor/my-jobs')}
                className="p-3.5 hover:bg-brandBg cursor-pointer transition-colors flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      job.status === 'Active' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {job.statusHi || job.status}
                    </span>
                    <span className="text-[11px] text-brandMuted font-medium">
                      {job.createdAtFormatted}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-brandCharcoal font-hindi leading-snug">
                    {job.title}
                  </h3>
                  <p className="text-[11px] text-brandMuted mt-0.5">
                    {job.location} • {job.totalWorkersRequired} वर्कर चाहिए ({job.applicationsCount} आवेदन)
                  </p>
                </div>

                <ArrowRight className="w-4 h-4 text-brandMuted shrink-0" />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Contractor Profile Required Gating Modal */}
      <ContractorProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onProfileSuccess={(newProfile) => {
          setContractorProfile(newProfile);
          loadJobs();
          setShowProfileModal(false);
          navigate('/contractor/create-job', { state: { mode: pendingMode || 'voice' } });
        }}
      />
    </div>
  );
}
