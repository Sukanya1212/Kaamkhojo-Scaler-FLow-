import React, { useState } from 'react';
import { X, Flame, MessageSquare, Sparkles, CheckCircle2, ShieldCheck, IndianRupee } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';

const BOOST_PLANS = [
  {
    id: 'urgent',
    price: 99,
    titleHi: 'तत्काल / फीचर्ड लिस्टिंग',
    titleEn: 'Urgent / Featured Listing',
    descHi: '48 घंटे के लिए सर्च में सबसे ऊपर और "तत्काल भर्ती" बैज।',
    descEn: 'Pinned to top of search for 48 hrs with URGENT badge.',
    badge: '3x Views',
    icon: Flame
  },
  {
    id: 'sms_blast',
    price: 149,
    titleHi: '50 नज़दीकी कारीगरों को SMS अलर्ट',
    titleEn: 'SMS Alert to 50 Nearby Workers',
    descHi: 'आपके शहर के 50 नज़दीकी मिस्त्री/मजदूरों को तुरंत हिंदी SMS अलर्ट।',
    descEn: 'Instant Hindi SMS broadcast to 50 nearby matching workers.',
    badge: '50 SMS',
    icon: MessageSquare
  },
  {
    id: 'combo',
    price: 199,
    titleHi: 'सुपर कॉम्बो (फीचर्ड + 50 SMS)',
    titleEn: 'Super Combo (Featured + 50 SMS)',
    descHi: 'सबसे ऊपर लिस्टिंग + 50 नज़दीकी कारीगरों को तुरंत SMS अलर्ट।',
    descEn: 'Top featured placement + 50 nearby worker SMS alerts.',
    badge: 'Best Value',
    icon: Sparkles
  }
];

export default function BoostJobModal({ isOpen, onClose, job, onBoosted }) {
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const [selectedPlan, setSelectedPlan] = useState('combo');
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultInfo, setResultInfo] = useState(null);

  if (!isOpen || !job) return null;

  const activePlan = BOOST_PLANS.find((p) => p.id === selectedPlan) || BOOST_PLANS[2];

  const handleConfirmBoost = async () => {
    setIsProcessing(true);
    const res = await contractorService.boostJob(job.id, selectedPlan);
    setIsProcessing(false);
    setResultInfo(res);

    setTimeout(() => {
      if (onBoosted) onBoosted(res?.job);
      setResultInfo(null);
      onClose();
    }, 1600);
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-brandSurface w-full max-w-sm rounded-3xl p-5 shadow-card border border-brandBorder space-y-4 relative max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-brandMuted hover:text-brandCharcoal rounded-full"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="space-y-1 pr-6">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-800 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" />
            {isHi ? 'ठेकेदार बूस्ट (Optional)' : 'Contractor Boost (Optional)'}
          </span>
          <h3 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'तेज़ी से कारीगर पाएं' : 'Hire Faster with Boost'}
          </h3>
          <p className="text-[11px] text-brandMuted">
            {isHi
              ? 'बेसिक पोस्टिंग हमेशा 100% मुफ़्त है। तुरंत भर्ती के लिए बूस्ट चुनें:'
              : 'Standard posting is 100% free. Boost for urgent site hiring:'}
          </p>
        </div>

        {/* Plans */}
        <div className="space-y-2">
          {BOOST_PLANS.map((plan) => {
            const Icon = plan.icon;
            const selected = selectedPlan === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlan(plan.id)}
                className={`w-full text-left p-3 rounded-2xl border-2 transition-all ${
                  selected
                    ? 'border-primary bg-primary/5 shadow-xs'
                    : 'border-brandBorder bg-brandBg/60 hover:border-secondary/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        selected ? 'bg-primary text-white' : 'bg-brandSurface text-primary border border-brandBorder'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-brandCharcoal font-hindi">
                          {isHi ? plan.titleHi : plan.titleEn}
                        </span>
                        <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800">
                          {plan.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-brandMuted mt-0.5 leading-snug">
                        {isHi ? plan.descHi : plan.descEn}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-extrabold text-primary-dark flex items-center">
                      <IndianRupee className="w-3 h-3" />
                      {plan.price}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Success Feedback or Checkout Button */}
        {resultInfo ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-center space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
            <p className="text-xs font-bold text-emerald-900 font-hindi">
              {isHi ? 'जॉब बूस्ट सक्रिय हो गया!' : 'Job Boost Activated!'}
            </p>
            {resultInfo.smsBlast?.sent && (
              <p className="text-[11px] text-emerald-800">
                {isHi
                  ? `${resultInfo.smsBlast.targetCity} में ${resultInfo.smsBlast.recipientCount} नज़दीकी कारीगरों को SMS अलर्ट भेज दिया गया।`
                  : `SMS alert sent to ${resultInfo.smsBlast.recipientCount} nearby workers in ${resultInfo.smsBlast.targetCity}.`}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleConfirmBoost}
              className="w-full py-3 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <span>
                {isProcessing
                  ? (isHi ? 'सक्रिय हो रहा है...' : 'Activating...')
                  : (isHi ? `₹${activePlan.price} — UPI से तुरंत बूस्ट करें (Demo)` : `Activate Boost • ₹${activePlan.price} (UPI Demo)`)}
              </span>
            </button>
            <p className="text-[10px] text-center text-brandMuted flex items-center justify-center gap-1">
              <ShieldCheck className="w-3 h-3 text-secondary" />
              <span>{isHi ? 'कारीगरों से कोई शुल्क नहीं • सुरक्षित UPI डेमो' : 'Workers stay free forever • Simulated UPI Demo'}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
