import React, { useState } from 'react';
import { X, Flame, Briefcase, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';

const LISTING_OPTIONS = [
  {
    id: 'free',
    titleHi: 'स्टैंडर्ड पोस्ट',
    titleEn: 'Standard Post',
    descHi: 'कारीगरों की सामान्य जॉब सूची में दिखाई देगा।',
    descEn: 'Regular job listing in the worker feed.',
    icon: Briefcase
  },
  {
    id: 'urgent',
    titleHi: 'तत्काल',
    titleEn: 'Immediate',
    descHi: 'सर्च में सबसे ऊपर और "तत्काल भर्ती" बैज के साथ दिखाई देगा।',
    descEn: 'Pinned to the top of search results with an Immediate badge.',
    icon: Flame
  }
];

export default function BoostJobModal({ isOpen, onClose, job, onBoosted }) {
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const [selectedPlan, setSelectedPlan] = useState(job?.isUrgent ? 'urgent' : 'free');
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultInfo, setResultInfo] = useState(null);

  if (!isOpen || !job) return null;

  const handleConfirmPlan = async () => {
    setIsProcessing(true);
    let res;
    if (selectedPlan === 'free') {
      const updated = contractorService.updateJob(job.id, {
        isUrgent: false,
        isFeatured: false,
        boostPlan: 'free'
      });
      if (updated) contractorService.syncToWorkerDataset(updated);
      res = { success: true, job: updated };
    } else {
      res = await contractorService.boostJob(job.id, 'urgent');
    }
    setIsProcessing(false);
    setResultInfo(res);

    setTimeout(() => {
      if (onBoosted) onBoosted(res?.job);
      setResultInfo(null);
      onClose();
    }, 1200);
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
            {isHi ? 'लिस्टिंग प्लान' : 'Listing Plan'}
          </span>
          <h3 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'लिस्टिंग का प्रकार चुनें' : 'Choose Listing Type'}
          </h3>
          <p className="text-[11px] text-brandMuted">
            {isHi
              ? 'अपनी ज़रूरत के अनुसार स्टैंडर्ड पोस्ट या तत्काल चुनें।'
              : 'Select Standard Post or Immediate based on your hiring urgency.'}
          </p>
        </div>

        {/* 2 Plans: Standard Post & Immediate (No Prices) */}
        <div className="space-y-2">
          {LISTING_OPTIONS.map((plan) => {
            const Icon = plan.icon;
            const selected = selectedPlan === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlan(plan.id)}
                className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all ${
                  selected
                    ? 'border-primary bg-primary/5 shadow-xs'
                    : 'border-brandBorder bg-brandBg/60 hover:border-secondary/60'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      selected ? 'bg-primary text-white' : 'bg-brandSurface text-primary border border-brandBorder'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-brandCharcoal font-hindi block">
                      {isHi ? plan.titleHi : plan.titleEn}
                    </span>
                    <p className="text-[11px] text-brandMuted mt-0.5 leading-snug">
                      {isHi ? plan.descHi : plan.descEn}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Success Feedback or Confirm Button */}
        {resultInfo ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-center space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
            <p className="text-xs font-bold text-emerald-900 font-hindi">
              {isHi ? 'लिस्टिंग अपडेट हो गई!' : 'Listing Updated!'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleConfirmPlan}
              className="w-full py-3 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <span>
                {isProcessing
                  ? (isHi ? 'अपडेट हो रहा है...' : 'Updating...')
                  : (isHi ? 'प्लान सेव करें' : 'Save Plan')}
              </span>
            </button>
            <p className="text-[10px] text-center text-brandMuted flex items-center justify-center gap-1">
              <ShieldCheck className="w-3 h-3 text-secondary" />
              <span>{isHi ? '100% मुफ़्त • कोई कमीशन नहीं' : '100% Free • Zero Commission'}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
