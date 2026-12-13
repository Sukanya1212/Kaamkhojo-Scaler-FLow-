import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BellRing, X, ArrowRight } from 'lucide-react';
import Header from './Header';
import BottomNav from './BottomNav';
import { useWorker } from '../../context/WorkerContext';
import { localizeText } from '../../utils/localize';

export default function Layout({ children }) {
  const navigate = useNavigate();
  const {
    language,
    latestIncomingAlert,
    dismissIncomingAlert,
    markNotificationAsRead
  } = useWorker();
  const isHi = language === 'hi-IN';

  const handleOpenAlert = async () => {
    if (!latestIncomingAlert) return;
    const jobId = latestIncomingAlert.jobId;
    await markNotificationAsRead(latestIncomingAlert._id);
    navigate(`/jobs/${jobId}`);
  };

  return (
    <div className="min-h-screen bg-brandBg text-brandCharcoal flex flex-col font-sans selection:bg-brandAccent selection:text-primary-dark">
      {/* Sticky App Header */}
      <Header />

      {/* Live Incoming Skill-Matched Job Alert Banner */}
      {latestIncomingAlert && (
        <div className="sticky top-[61px] z-30 px-4 pt-2 max-w-md w-full mx-auto">
          <div className="bg-primary text-white rounded-2xl p-3 shadow-card flex items-center justify-between gap-2.5 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4 text-brandAccent animate-bounce" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-brandAccent">
                  {isHi ? 'नया काम मिला!' : 'New Matching Job!'}
                </p>
                <p className="text-xs font-bold truncate font-hindi">
                  {localizeText(latestIncomingAlert.jobTitle, isHi)} • ₹{latestIncomingAlert.dailyWage}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleOpenAlert}
                className="px-2.5 py-1.5 rounded-full bg-white text-primary text-[11px] font-extrabold flex items-center gap-1 active:scale-95"
              >
                <span>{isHi ? 'देखें' : 'View'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={dismissIncomingAlert}
                className="p-1 text-white/80 hover:text-white rounded-full"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area: Centered container restricted to optimal mobile / tablet width */}
      <main className="flex-1 max-w-md w-full mx-auto pb-24 px-4 pt-4">
        {children}
      </main>

      {/* Mobile Fixed Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
