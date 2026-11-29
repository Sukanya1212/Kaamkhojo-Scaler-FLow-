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
  Clock
} from 'lucide-react';
import MicButton from '../../components/voice/MicButton';
import TTSButton from '../../components/voice/TTSButton';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';
import { defaultContractorProfile } from '../../data/sampleContractorJobs';

export default function ContractorDashboard() {
  const navigate = useNavigate();
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    setJobs(contractorService.getPostedJobs());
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

  const handleMicClick = () => {
    navigate('/contractor/create-job');
  };

  const handleExampleClick = (query) => {
    navigate('/contractor/create-job', { state: { prefilledQuery: query } });
  };

  return (
    <div className="space-y-5">
      {/* 1. Header Greeting Section */}
      <section className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-subtle relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/15 text-secondary-dark text-xs font-bold mb-2.5">
            <HardHat className="w-3.5 h-3.5 text-secondary" />
            <span>{isHi ? 'ठेकेदार पोर्टल' : 'Contractor Mode'}</span>
          </div>

          <h1 className="text-xl font-bold text-brandCharcoal leading-tight font-hindi">
            {isHi ? 'नमस्ते! आज कितने workers चाहिए?' : 'Namaste! How many workers do you need?'}
          </h1>

          <p className="text-xs text-brandMuted mt-1 leading-relaxed">
            {isHi
              ? 'बिना फॉर्म भरे, बस बोलकर अपनी साइट के लिए तुरंत राजमिस्त्री और मजदूर खोजें।'
              : 'Post your site requirements simply by speaking in Hindi or English.'}
          </p>
        </div>

        <div className="absolute -right-8 -bottom-8 w-28 h-28 rounded-full bg-secondary/10 pointer-events-none" />
      </section>

      {/* 2. Hero Circular Microphone Action Card */}
      <section className="bg-brandSurface border border-brandBorder rounded-3xl p-6 shadow-card flex flex-col items-center text-center">
        <p className="text-sm font-bold text-brandCharcoal mb-1 font-hindi">
          {isHi ? 'बोलकर जॉब पोस्ट करें' : 'Speak to Post a Job'}
        </p>
        <p className="text-xs text-brandMuted mb-5">
          {isHi ? 'माइक दबाएं और बताएं: कितने मजदूर या मिस्त्री चाहिए' : 'Tap the mic and state required workers, wage & city'}
        </p>

        {/* Circular Hero Mic */}
        <MicButton
          size="large"
          isListening={false}
          onClick={handleMicClick}
          label={isHi ? 'माइक दबाएं और बोलें' : 'Tap Mic to Speak'}
        />

        <div className="mt-4 inline-flex items-center gap-2 bg-brandBg border border-brandBorder px-3 py-1.5 rounded-full text-[11px] text-brandMuted">
          <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
          <span>{isHi ? 'मजदूर, मिस्त्री, इलेक्ट्रीशियन सब बोलें' : 'Handles multiple worker categories at once'}</span>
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
      </section>
    </div>
  );
}
