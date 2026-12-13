import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, CheckCircle2, ArrowRight, Home, Briefcase, Volume2, Share2 } from 'lucide-react';
import TTSButton from '../components/voice/TTSButton';
import WhatsAppShareModal from '../components/voice/WhatsAppShareModal';
import { useWorker } from '../context/WorkerContext';
import { playEarcon, speakText } from '../services/voiceService';

/**
 * Screen 5: Application Confirmation
 * Shows a professional, subtle success state:
 * - "Badhaai ho! Aapka application submit ho gaya hai."
 * - Applied job title, employer name, application status, date.
 * - Text-to-speech audio feedback.
 * - Subtle checkmark animation.
 */
export default function ApplicationSuccess() {
  const location = useLocation();
  const navigate = useNavigate();
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const {
    jobTitle = 'Rajmistri Required (राजमिस्त्री)',
    contractorName = 'Ramesh Sharma Contractor',
    dailyWage = 800,
    location: jobLocation = 'Kanpur',
    applicationId = 'app-101',
    job = null
  } = location.state || {};

  const [showShareModal, setShowShareModal] = useState(false);

  const shareableJob = job || {
    id: applicationId,
    title: jobTitle,
    dailyWage,
    location: jobLocation,
    workersRequired: 2,
    workStarts: 'Tomorrow (कल से)'
  };

  const announcement = isHi
    ? `बधाई हो! आपका आवेदन सफलतापूर्वक सबमिट हो गया है। काम: ${jobTitle}। ठेकेदार: ${contractorName}। ठेकेदार जल्द ही आपसे संपर्क करेंगे।`
    : `Congratulations! Your application has been submitted successfully. Job: ${jobTitle}. Contractor: ${contractorName}. The contractor will contact you soon.`;

  useEffect(() => {
    // Play celebratory earcon
    playEarcon('success');

    // Read confirmation text aloud
    speakText(announcement, language);
  }, []);

  return (
    <div className="space-y-6 pt-4 flex flex-col items-center text-center">
      {/* Subtle Checkmark Animation (Not excessive) */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-20 h-20 rounded-full bg-secondary/15 border-2 border-secondary flex items-center justify-center text-secondary relative"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
        >
          <Check className="w-10 h-10 stroke-[3]" />
        </motion.div>
      </motion.div>

      {/* Heading */}
      <div className="space-y-1.5 max-w-xs">
        <span className="text-xs font-bold text-secondary uppercase tracking-wider">
          {isHi ? 'आवेदन सफल' : 'Application Submitted'}
        </span>
        <h1 className="text-xl font-bold text-brandCharcoal font-hindi">
          {isHi ? 'बधाई हो! आपका आवेदन सबमिट हो गया है।' : 'Congratulations! Application Submitted'}
        </h1>
        <p className="text-xs text-brandMuted">
          {isHi
            ? 'ठेकेदार आपके आवेदन की समीक्षा करके जल्द ही फोन करेंगे।'
            : 'The contractor will review your profile and contact you soon.'}
        </p>
      </div>

      {/* TTS Button */}
      <TTSButton
        text={announcement}
        label={isHi ? 'पुष्टिकरण सुनें' : 'Listen Confirmation'}
        className="bg-brandAccent/50 border-brandAccent text-primary-dark font-bold text-xs"
      />

      {/* Application Details Summary Card */}
      <div className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-card w-full text-left space-y-3.5">
        <div className="flex items-center justify-between pb-3 border-b border-brandBorder">
          <div>
            <span className="text-[10px] text-brandMuted font-bold uppercase block">
              {isHi ? 'आवेदन स्थिति' : 'Status'}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-secondary bg-secondary/10 px-2 py-0.5 rounded-full mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              {isHi ? 'भेज दिया गया (Applied)' : 'Applied'}
            </span>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-brandMuted font-bold uppercase block">
              {isHi ? 'तारीख' : 'Date'}
            </span>
            <span className="text-xs font-semibold text-brandCharcoal">
              {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>

        <div>
          <span className="text-[10px] text-brandMuted font-bold uppercase block">
            {isHi ? 'काम का नाम' : 'Job Title'}
          </span>
          <p className="text-sm font-bold text-brandCharcoal font-hindi mt-0.5">
            {jobTitle}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div>
            <span className="text-[10px] text-brandMuted font-bold uppercase block">
              {isHi ? 'ठेकेदार' : 'Employer / Contractor'}
            </span>
            <p className="text-xs font-semibold text-brandCharcoal mt-0.5">
              {contractorName}
            </p>
          </div>

          <div>
            <span className="text-[10px] text-brandMuted font-bold uppercase block">
              {isHi ? 'तय दिहाड़ी' : 'Daily Wage'}
            </span>
            <p className="text-xs font-bold text-primary-dark mt-0.5">
              ₹{dailyWage} {isHi ? '/ दिन' : '/ day'}
            </p>
          </div>
        </div>
      </div>

      {/* Viral WhatsApp Referral Prompt */}
      <div className="w-full bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-left flex items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-emerald-900 font-hindi">
            {isHi ? 'क्या आपके दोस्त को भी काम चाहिए?' : 'Know a fellow worker looking for work?'}
          </p>
          <p className="text-[11px] text-emerald-800/80">
            {isHi
              ? '1 टैप में इस काम का ऑडियो अलर्ट व्हाट्सऐप पर भेजें।'
              : 'Forward this audio job alert on WhatsApp in 1 tap.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowShareModal(true)}
          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95 transition-all"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{isHi ? 'भेजें' : 'Share'}</span>
        </button>
      </div>

      {/* Navigation CTA Buttons */}
      <div className="w-full space-y-2 pt-2">
        <Link
          to="/my-applications"
          className="w-full py-3.5 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-sm shadow-subtle flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
        >
          <Briefcase className="w-4 h-4" />
          <span>{isHi ? 'मेरे आवेदन देखें (View My Applications)' : 'View My Applications'}</span>
        </Link>

        <Link
          to="/"
          className="w-full py-2.5 px-4 rounded-full bg-brandBg hover:bg-brandBorder/40 text-brandCharcoal font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
        >
          <Home className="w-3.5 h-3.5 text-brandMuted" />
          <span>{isHi ? 'होम पेज पर जाएं' : 'Back to Home'}</span>
        </Link>
      </div>

      <WhatsAppShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        job={shareableJob}
      />
    </div>
  );
}
