import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  Plus,
  Trash2,
  MapPin,
  Calendar,
  IndianRupee,
  RotateCcw,
  Send,
  Building,
  Volume2,
  Sparkles,
  Flame,
  MessageSquare
} from 'lucide-react';
import TTSButton from '../../components/voice/TTSButton';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';
import { localizeText } from '../../utils/localize';

/**
 * Screen 4: Job Preview and Confirmation
 * Displays extracted requirements in a polished layout.
 * Contractors can edit fields, change counts/wages, add/remove categories, and confirm.
 * Primary action: "Publish Job" (never publishes automatically without confirmation).
 */
export default function JobPreview() {
  const location = useLocation();
  const navigate = useNavigate();
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const initialJobData = location.state?.jobData || {
    location: 'Kanpur',
    startDate: 'Tomorrow (कल से)',
    paymentType: 'Daily Cash (रोजाना नकद)',
    workers: [
      { skill: 'Labour', skillLabel: 'मजदूर (Labour)', quantity: 3, dailyWage: 500 },
      { skill: 'Rajmistri', skillLabel: 'राजमिस्त्री (Mason)', quantity: 2, dailyWage: 800 }
    ],
    duration: '7 Days (7 दिन)'
  };

  const [form, setForm] = useState(initialJobData);
  const [boostPlan, setBoostPlan] = useState('free');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update specific worker category
  const handleWorkerChange = (index, field, value) => {
    const updated = [...form.workers];
    updated[index] = { ...updated[index], [field]: value };
    setForm({ ...form, workers: updated });
  };

  // Remove category
  const handleRemoveWorker = (index) => {
    if (form.workers.length <= 1) return; // Keep at least one
    const updated = form.workers.filter((_, idx) => idx !== index);
    setForm({ ...form, workers: updated });
  };

  // Add new worker category
  const handleAddWorker = () => {
    const newCategory = {
      skill: 'Labour',
      skillLabel: 'मजदूर (Labour)',
      quantity: 2,
      dailyWage: 550
    };
    setForm({ ...form, workers: [...form.workers, newCategory] });
  };

  // Publish Job (Free standard by default, or optional freemium boost)
  const handlePublish = async () => {
    setIsSubmitting(true);
    const isUrgent = boostPlan === 'urgent' || boostPlan === 'combo';
    const isFeatured = boostPlan === 'urgent' || boostPlan === 'combo';
    const created = contractorService.publishJob({
      ...form,
      isUrgent,
      isFeatured,
      boostPlan
    });

    if (boostPlan !== 'free') {
      await contractorService.boostJob(created.id, boostPlan);
    }

    // Ensure the job is uploaded to the backend database before navigating
    await contractorService.uploadJob(created);

    setIsSubmitting(false);
    navigate('/contractor/published-success', {
      state: { publishedJob: contractorService.getJobById(created.id) || created }
    });
  };

  const previewSpeech = isHi
    ? `जॉब प्रीव्यू: स्थान ${form.location}। काम शुरू ${localizeText(form.startDate, true)} से। कुल ${form.workers.length} तरह के कारीगर चाहिए: ${form.workers.map(w => `${w.quantity} ${w.skill}, दिहाड़ी ${w.dailyWage} रुपये`).join(', ')}।`
    : `Job Preview: Location ${form.location}. Starts ${localizeText(form.startDate, false)}. ${form.workers.length} worker categories: ${form.workers.map(w => `${w.quantity} ${w.skill} at ${w.dailyWage} rupees per day`).join(', ')}.`;

  return (
    <div className="space-y-4 pb-20">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandMuted hover:text-brandCharcoal bg-brandSurface border border-brandBorder px-3 py-1.5 rounded-full"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isHi ? 'वापस' : 'Back'}</span>
        </button>

        <TTSButton text={previewSpeech} size="compact" />
      </div>

      {/* Main Review Card */}
      <div className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-card space-y-4">
        <div>
          <span className="text-[11px] font-bold text-secondary uppercase tracking-wider block mb-0.5">
            {isHi ? 'पुष्टिकरण (Job Preview)' : 'Job Preview'}
          </span>
          <h1 className="text-base font-bold text-brandCharcoal font-hindi leading-snug">
            {isHi ? 'जॉब पोस्ट की समीक्षा करें' : 'Review & Confirm Requirements'}
          </h1>
          <p className="text-xs text-brandMuted mt-0.5">
            {isHi
              ? 'कृपया सभी विवरण जांच लें। आवश्यकतानुसार बदलाव भी कर सकते हैं।'
              : 'Verify all extracted fields before publishing to workers.'}
          </p>
        </div>

        {/* Location & Start Date Settings */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="bg-brandBg border border-brandBorder/80 rounded-2xl p-3">
            <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
              {isHi ? 'स्थान (शहर)' : 'City / Location'}
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full bg-brandSurface border border-brandBorder rounded-xl px-2.5 py-1.5 text-xs font-bold text-brandCharcoal focus:outline-none focus:border-secondary"
            />
          </div>

          <div className="bg-brandBg border border-brandBorder/80 rounded-2xl p-3">
            <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
              {isHi ? 'काम कब से शुरू' : 'Start Date'}
            </label>
            <input
              type="text"
              value={localizeText(form.startDate, isHi)}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="w-full bg-brandSurface border border-brandBorder rounded-xl px-2.5 py-1.5 text-xs font-bold text-brandCharcoal focus:outline-none focus:border-secondary"
            />
          </div>
        </div>

        {/* Worker Categories Editor */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-brandCharcoal uppercase tracking-wider">
              {isHi ? 'कारीगरों की संख्या व दैनिक भुगतान:' : 'Worker Categories & Wages:'}
            </span>
            <button
              type="button"
              onClick={handleAddWorker}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary-dark"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isHi ? '+ अन्य श्रेणी जोड़ें' : '+ Add Category'}</span>
            </button>
          </div>

          <div className="space-y-2">
            {form.workers.map((w, index) => (
              <div
                key={index}
                className="bg-brandBg border border-brandBorder rounded-2xl p-3 space-y-2.5 relative"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-brandMuted font-bold uppercase block mb-0.5">
                      {isHi ? 'हुनर (श्रेणी)' : 'Skill Category'}
                    </label>
                    <input
                      type="text"
                      value={w.skill}
                      onChange={(e) => handleWorkerChange(index, 'skill', e.target.value)}
                      className="w-full bg-brandSurface border border-brandBorder rounded-xl px-2.5 py-1 text-xs font-bold text-brandCharcoal focus:outline-none focus:border-secondary"
                    />
                  </div>

                  {form.workers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveWorker(index)}
                      className="p-1.5 text-brandMuted hover:text-brandRed transition-colors rounded-lg mt-3"
                      title="हटाएं"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-brandMuted font-bold uppercase block mb-0.5">
                      {isHi ? 'संख्या' : 'Count'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={w.quantity}
                      onChange={(e) => handleWorkerChange(index, 'quantity', e.target.value)}
                      className="w-full bg-brandSurface border border-brandBorder rounded-xl px-2.5 py-1 text-xs font-bold text-brandCharcoal focus:outline-none focus:border-secondary"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-brandMuted font-bold uppercase block mb-0.5">
                      {isHi ? 'दिहाड़ी ₹ / दिन' : 'Daily Wage (₹/day)'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={w.dailyWage}
                      onChange={(e) => handleWorkerChange(index, 'dailyWage', e.target.value)}
                      className="w-full bg-brandSurface border border-brandBorder rounded-xl px-2.5 py-1 text-xs font-bold text-primary-dark focus:outline-none focus:border-secondary"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Terms & Duration */}
        <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
          <div className="bg-brandBg border border-brandBorder/80 rounded-2xl p-2.5">
            <span className="text-[10px] font-bold text-brandMuted uppercase block">
              {isHi ? 'भुगतान का प्रकार' : 'Payment Type'}
            </span>
            <span className="font-bold text-brandCharcoal mt-0.5 block">
              {localizeText(form.paymentType || 'Daily Cash', isHi)}
            </span>
          </div>

          <div className="bg-brandBg border border-brandBorder/80 rounded-2xl p-2.5">
            <span className="text-[10px] font-bold text-brandMuted uppercase block">
              {isHi ? 'काम की अवधि' : 'Work Duration'}
            </span>
            <span className="font-bold text-brandCharcoal mt-0.5 block">
              {localizeText(form.duration || '7 Days', isHi)}
            </span>
          </div>
        </div>

        {/* Freemium Plan Selector: Free by default, optional Urgent / SMS Boost */}
        <div className="pt-2 border-t border-brandBorder/60 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-brandCharcoal flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              {isHi ? 'लिस्टिंग प्लान चुनें' : 'Select Listing Plan'}
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              {isHi ? 'बेसिक पोस्टिंग 100% मुफ़्त' : 'Standard 100% Free'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'free', labelHi: 'स्टैंडर्ड पोस्ट', labelEn: 'Standard Free', price: '₹0', sub: isHi ? '0% कमीशन' : 'Launch Free' },
              { id: 'urgent', labelHi: 'तत्काल / फीचर्ड', labelEn: 'Urgent Featured', price: '₹99', sub: isHi ? 'टॉप लिस्टिंग' : 'Top Pinned' },
              { id: 'sms_blast', labelHi: '50 कारीगर SMS', labelEn: '50 Worker SMS', price: '₹149', sub: isHi ? 'नज़दीकी अलर्ट' : 'Nearby Alert' },
              { id: 'combo', labelHi: 'कॉम्बो बूस्ट', labelEn: 'Super Combo', price: '₹199', sub: isHi ? 'फीचर्ड + 50 SMS' : 'Top + 50 SMS' }
            ].map((opt) => {
              const active = boostPlan === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBoostPlan(opt.id)}
                  className={`p-2.5 rounded-2xl border text-left transition-all ${
                    active
                      ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                      : 'border-brandBorder bg-brandBg/60 hover:border-secondary/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-brandCharcoal font-hindi">
                      {isHi ? opt.labelHi : opt.labelEn}
                    </span>
                    <span className={`text-xs font-extrabold ${opt.id === 'free' ? 'text-emerald-700' : 'text-primary-dark'}`}>
                      {opt.price}
                    </span>
                  </div>
                  <p className="text-[10px] text-brandMuted mt-0.5">{opt.sub}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-16 left-0 right-0 p-3 bg-brandSurface/95 backdrop-blur-md border-t border-brandBorder z-30">
        <div className="max-w-md mx-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/contractor/create-job')}
            className="p-3.5 rounded-full bg-brandBg border border-brandBorder text-brandMuted hover:text-brandCharcoal active:scale-95 transition-transform shrink-0"
            title="दोबारा रिकॉर्ड करें"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          {/* Primary Publish Button */}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handlePublish}
            className="flex-1 py-3.5 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-sm shadow-subtle flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
          >
            <span>
              {isSubmitting
                ? (isHi ? 'पब्लिश हो रहा है...' : 'Publishing...')
                : (isHi ? 'जॉब पब्लिश करें' : 'Publish Job')}
            </span>
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
