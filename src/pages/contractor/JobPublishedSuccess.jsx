import React, { useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Briefcase,
  Home,
  MapPin,
  Calendar,
  Users,
  IndianRupee,
  Volume2
} from 'lucide-react';
import TTSButton from '../../components/voice/TTSButton';
import { useWorker } from '../../context/WorkerContext';
import { playEarcon, speakText } from '../../services/voiceService';
import { localizeText } from '../../utils/localize';

/**
 * Screen 5: Job Published Successfully
 * Confirms job posting, shows Job ID, location, worker counts, daily wage, start date,
 * and subtle checkmark animation + Hindi TTS readout.
 */
export default function JobPublishedSuccess() {
  const location = useLocation();
  const navigate = useNavigate();
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const job = location.state?.publishedJob || {
    id: `cjob-${Date.now()}`,
    location: 'Kanpur',
    startDate: 'Tomorrow (कल से)',
    totalWorkersRequired: 5,
    workers: [
      { skill: 'Labour', quantity: 3, dailyWage: 500 },
      { skill: 'Rajmistri', quantity: 2, dailyWage: 800 }
    ]
  };

  const announcement = isHi
    ? `आपकी जॉब सफलतापूर्वक पब्लिश हो गई है! कुल ${job.totalWorkersRequired} कारीगरों की मांग पोस्ट की गई है। इच्छुक कारीगरों के आवेदन आपको माय जॉब्स में मिलेंगे।`
    : `Your job has been published successfully! Requirement for ${job.totalWorkersRequired} workers in ${job.location} is now live. You can view incoming applications in My Jobs.`;

  useEffect(() => {
    playEarcon('success');
    speakText(announcement, language);
  }, []);

  return (
    <div className="space-y-6 pt-3 flex flex-col items-center text-center">
      {/* Subtle animated checkmark */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="w-20 h-20 rounded-full bg-secondary/15 border-2 border-secondary flex items-center justify-center text-secondary relative"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 220 }}
        >
          <Check className="w-10 h-10 stroke-[3]" />
        </motion.div>
      </motion.div>

      {/* Confirmation text */}
      <div className="space-y-1 max-w-xs">
        <span className="text-xs font-bold text-secondary uppercase tracking-wider">
          {isHi ? 'सफल पोस्टिंग' : 'Job Published'}
        </span>
        <h1 className="text-xl font-bold text-brandCharcoal font-hindi">
          {isHi ? 'आपकी जॉब सफलतापूर्वक पब्लिश हो गई है!' : 'Your Job is Successfully Published!'}
        </h1>
        <p className="text-xs text-brandMuted">
          {isHi
            ? 'आपके क्षेत्र के कारीगरों को यह जॉब दिखनी शुरू हो गई है।'
            : 'Workers in your locality can now discover and apply for this job.'}
        </p>
      </div>

      {/* Audio speech button */}
      <TTSButton
        text={announcement}
        label={isHi ? 'पुष्टिकरण सुनें' : 'Listen Confirmation'}
        className="bg-brandAccent/50 border-brandAccent text-primary-dark font-bold text-xs"
      />

      {/* Job Details Card */}
      <div className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-card w-full text-left space-y-3.5">
        <div className="flex items-center justify-between pb-3 border-b border-brandBorder">
          <div>
            <span className="text-[10px] text-brandMuted font-bold uppercase block">
              {isHi ? 'जॉब आईडी' : 'Job ID'}
            </span>
            <span className="text-xs font-mono font-bold text-brandCharcoal">
              #{job.id.slice(-6).toUpperCase()}
            </span>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-brandMuted font-bold uppercase block">
              {isHi ? 'स्थिति' : 'Status'}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              {isHi ? 'सक्रिय' : 'Active'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-brandMuted font-bold uppercase block">
              {isHi ? 'स्थान' : 'Location'}
            </span>
            <p className="text-xs font-bold text-brandCharcoal mt-0.5">
              {job.location}
            </p>
          </div>

          <div>
            <span className="text-[10px] text-brandMuted font-bold uppercase block">
              {isHi ? 'काम कब से' : 'Starts'}
            </span>
            <p className="text-xs font-bold text-brandCharcoal mt-0.5">
              {localizeText(job.startDate, isHi)}
            </p>
          </div>

          <div className="col-span-2 pt-1">
            <span className="text-[10px] text-brandMuted font-bold uppercase block">
              {isHi ? 'काम का समय' : 'Job Timing'}
            </span>
            <p className="text-xs font-bold text-brandCharcoal mt-0.5">
              {job.workTiming || '9:00 AM - 5:00 PM'}
            </p>
          </div>
        </div>

        {/* Worker Categories Summary */}
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] text-brandMuted font-bold uppercase block">
            {isHi ? 'मांगे गए कारीगर एवं दिहाड़ी:' : 'Requested Workers & Daily Wage:'}
          </span>
          <div className="space-y-1">
            {job.workers.map((w, idx) => (
              <div
                key={idx}
                className="bg-brandBg border border-brandBorder/70 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
              >
                <span className="font-bold text-brandCharcoal font-hindi">
                  {w.quantity} × {localizeText(w.skillLabel || w.skill, isHi)}
                </span>
                <span className="font-bold text-primary-dark">
                  ₹{w.dailyWage} {isHi ? '/ दिन' : '/ day'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Nav Actions */}
      <div className="w-full space-y-2 pt-2">
        <Link
          to="/contractor/my-jobs"
          className="w-full py-3.5 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-sm shadow-subtle flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
        >
          <Briefcase className="w-4 h-4" />
          <span>{isHi ? 'मेरी पोस्ट की गई जॉब्स देखें' : 'View My Posted Jobs'}</span>
        </Link>

        <Link
          to="/contractor"
          className="w-full py-2.5 px-4 rounded-full bg-brandBg hover:bg-brandBorder/40 text-brandCharcoal font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
        >
          <Home className="w-3.5 h-3.5 text-brandMuted" />
          <span>{isHi ? 'ठेकेदार डैशबोर्ड पर जाएं' : 'Back to Dashboard'}</span>
        </Link>
      </div>
    </div>
  );
}
