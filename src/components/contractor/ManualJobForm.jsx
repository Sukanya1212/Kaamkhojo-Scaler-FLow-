import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  MapPin,
  Calendar,
  Clock,
  IndianRupee,
  Plus,
  Trash2,
  CheckCircle,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';

/**
 * Manual Job Creation Form
 * Allows contractors to post a job manually by selecting trades,
 * quantity, daily wages, location, and dates.
 */
export default function ManualJobForm({ onPreviewJob }) {
  const navigate = useNavigate();
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const tradeOptions = [
    { id: 'rajmistri', labelHi: 'राजमिस्त्री (Mason)', labelEn: 'Mason (राजमिस्त्री)', defaultWage: 800 },
    { id: 'labour', labelHi: 'मजदूर / बेलदार (Labour)', labelEn: 'Labour (मजदूर)', defaultWage: 550 },
    { id: 'electrician', labelHi: 'इलेक्ट्रीशियन (Electrician)', labelEn: 'Electrician', defaultWage: 850 },
    { id: 'plumber', labelHi: 'प्लंबर (Plumber)', labelEn: 'Plumber', defaultWage: 750 },
    { id: 'painter', labelHi: 'पेंटर (Painter)', labelEn: 'Painter', defaultWage: 700 },
    { id: 'carpenter', labelHi: 'बढ़ई (Carpenter)', labelEn: 'Carpenter', defaultWage: 800 }
  ];

  const [workers, setWorkers] = useState([
    {
      skill: 'Rajmistri',
      skillLabel: isHi ? 'राजमिस्त्री (Mason)' : 'Mason (राजमिस्त्री)',
      quantity: 2,
      dailyWage: 800
    }
  ]);

  const [location, setLocation] = useState('Kalyanpur, Kanpur');
  const [startDate, setStartDate] = useState(isHi ? 'कल से (Tomorrow)' : 'Tomorrow');
  const [workTiming, setWorkTiming] = useState('9:00 AM - 5:00 PM');
  const [duration, setDuration] = useState(isHi ? '7 दिन (7 Days)' : '7 Days');
  const [paymentType, setPaymentType] = useState(isHi ? 'रोजाना नकद (Daily Cash)' : 'Daily Cash');
  const [description, setDescription] = useState('');

  const handleAddWorkerCategory = () => {
    const newCategory = {
      skill: 'Labour',
      skillLabel: isHi ? 'मजदूर (Labour)' : 'Labour',
      quantity: 3,
      dailyWage: 550
    };
    setWorkers([...workers, newCategory]);
  };

  const handleRemoveCategory = (index) => {
    if (workers.length <= 1) return;
    setWorkers(workers.filter((_, idx) => idx !== index));
  };

  const handleWorkerChange = (index, field, value) => {
    const updated = [...workers];
    updated[index] = { ...updated[index], [field]: value };
    setWorkers(updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const normalizedWorkers = workers.map((w) => ({
      ...w,
      quantity: Math.max(1, parseInt(w.quantity, 10) || 1),
      dailyWage: Math.max(1, parseInt(w.dailyWage, 10) || 500)
    }));

    const totalQty = normalizedWorkers.reduce((acc, w) => acc + w.quantity, 0);
    const primaryWorker = normalizedWorkers[0];
    const generatedTitle = normalizedWorkers.length > 1
      ? `${normalizedWorkers.map(w => w.skill).join(' & ')} Required`
      : `${primaryWorker.skill} Required (${location.split(',')[0].trim()})`;

    const jobData = {
      title: generatedTitle,
      workers: normalizedWorkers,
      location: location.trim(),
      city: location.split(',')[1]?.trim() || location.split(',')[0]?.trim() || 'Kanpur',
      startDate: startDate,
      workTiming: workTiming.trim() || '9:00 AM - 5:00 PM',
      duration: duration,
      paymentType: paymentType,
      workDescription: description.trim() || `Required ${totalQty} workers in ${location}. Payment on site.`,
      workDescriptionHi: description.trim() || `${location} में ${totalQty} कारीगरों की जरूरत। साइट पर भुगतान।`
    };

    if (onPreviewJob) {
      onPreviewJob(jobData);
    } else {
      navigate('/contractor/preview-job', { state: { jobData } });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* 1. Worker Categories Card */}
      <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-brandCharcoal uppercase tracking-wider">
              {isHi ? 'कारीगर एवं दिहाड़ी' : 'Workers & Daily Wages'}
            </h3>
            <p className="text-[11px] text-brandMuted">
              {isHi ? 'आप एक साथ कई तरह के कारीगर चुन सकते हैं' : 'Add multiple worker roles for your site'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddWorkerCategory}
            className="inline-flex items-center gap-1 text-xs font-bold text-primary bg-primary/10 hover:bg-primary hover:text-white px-2.5 py-1 rounded-full transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isHi ? '+ दूसरा हुनर' : '+ Add Trade'}</span>
          </button>
        </div>

        {workers.map((worker, idx) => (
          <div
            key={idx}
            className="bg-brandBg border border-brandBorder/80 rounded-xl p-3 space-y-2.5 relative"
          >
            {workers.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveCategory(idx)}
                className="absolute top-2.5 right-2.5 text-brandMuted hover:text-brandRed p-1 rounded-md"
                title="हटाएं"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
                  {isHi ? 'हुनर / काम का प्रकार' : 'Trade / Skill'}
                </label>
                <select
                  value={worker.skill}
                  onChange={(e) => {
                    const selectedVal = e.target.value;
                    const opt = tradeOptions.find(o => o.id.toLowerCase() === selectedVal.toLowerCase()) || {
                      labelHi: selectedVal,
                      labelEn: selectedVal,
                      defaultWage: 700
                    };
                    handleWorkerChange(idx, 'skill', selectedVal);
                    handleWorkerChange(idx, 'skillLabel', isHi ? opt.labelHi : opt.labelEn);
                    if (!worker.dailyWage || worker.dailyWage === 800 || worker.dailyWage === 550) {
                      handleWorkerChange(idx, 'dailyWage', opt.defaultWage);
                    }
                  }}
                  className="w-full bg-brandSurface border border-brandBorder rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:border-secondary"
                >
                  {tradeOptions.map(opt => (
                    <option key={opt.id} value={opt.id}>
                      {isHi ? opt.labelHi : opt.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
                    {isHi ? 'संख्या (Qty)' : 'Count'}
                  </label>
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => handleWorkerChange(idx, 'quantity', Math.max(1, (parseInt(worker.quantity, 10) || 1) - 1))}
                      className="w-7 h-7 bg-brandSurface border border-brandBorder rounded-l-lg font-bold text-brandCharcoal hover:bg-brandBorder/40 active:scale-95"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={worker.quantity}
                      onChange={(e) => {
                        const raw = e.target.value;
                        handleWorkerChange(idx, 'quantity', raw === '' ? '' : Math.max(1, parseInt(raw, 10) || 1));
                      }}
                      onBlur={() => {
                        if (worker.quantity === '' || Number(worker.quantity) < 1) {
                          handleWorkerChange(idx, 'quantity', 1);
                        }
                      }}
                      className="w-10 h-7 text-center bg-brandSurface border-y border-brandBorder text-xs font-bold focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleWorkerChange(idx, 'quantity', (parseInt(worker.quantity, 10) || 1) + 1)}
                      className="w-7 h-7 bg-brandSurface border border-brandBorder rounded-r-lg font-bold text-brandCharcoal hover:bg-brandBorder/40 active:scale-95"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
                    {isHi ? 'दिहाड़ी (₹/दिन)' : 'Daily Wage'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1.5 text-xs font-bold text-primary-dark">₹</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={worker.dailyWage}
                      onChange={(e) => {
                        const raw = e.target.value;
                        handleWorkerChange(idx, 'dailyWage', raw === '' ? '' : parseInt(raw, 10));
                      }}
                      onBlur={() => {
                        if (worker.dailyWage === '' || isNaN(Number(worker.dailyWage)) || Number(worker.dailyWage) <= 0) {
                          handleWorkerChange(idx, 'dailyWage', 500);
                        }
                      }}
                      className="w-full bg-brandSurface border border-brandBorder rounded-lg pl-6 pr-2 py-1.5 text-xs font-bold text-primary-dark focus:outline-none focus:border-secondary"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 2. Site Location & Schedule Card */}
      <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-3">
        <h3 className="text-xs font-bold text-brandCharcoal uppercase tracking-wider">
          {isHi ? 'साइट का स्थान एवं समय' : 'Site Location & Schedule'}
        </h3>

        <div>
          <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
            {isHi ? 'साइट का पता / शहर' : 'Site Location / City'} *
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-primary absolute left-3 top-2.5" />
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="उदा. कल्याणपुर, कानपुर"
              className="w-full bg-brandBg border border-brandBorder rounded-xl pl-9 pr-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div>
            <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
              {isHi ? 'काम कब शुरू होगा?' : 'Start Date'}
            </label>
            <select
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-brandBg border border-brandBorder rounded-xl px-2.5 py-2 text-xs font-semibold focus:outline-none focus:border-secondary"
            >
              <option value={isHi ? 'कल से (Tomorrow)' : 'Tomorrow'}>{isHi ? 'कल से (Tomorrow)' : 'Tomorrow'}</option>
              <option value={isHi ? 'आज से (Today)' : 'Today'}>{isHi ? 'आज से (Today)' : 'Today'}</option>
              <option value={isHi ? '2 दिन में' : 'In 2 Days'}>{isHi ? '2 दिन में' : 'In 2 Days'}</option>
              <option value={isHi ? 'अगले सोमवार से' : 'Next Monday'}>{isHi ? 'अगले सोमवार से' : 'Next Monday'}</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
              {isHi ? 'काम की अवधि' : 'Duration'}
            </label>
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full bg-brandBg border border-brandBorder rounded-xl px-2.5 py-2 text-xs font-semibold focus:outline-none focus:border-secondary"
            >
              <option value={isHi ? '7 दिन (7 Days)' : '7 Days'}>{isHi ? '7 दिन (7 Days)' : '7 Days'}</option>
              <option value={isHi ? '15 दिन (15 Days)' : '15 Days'}>{isHi ? '15 दिन (15 Days)' : '15 Days'}</option>
              <option value={isHi ? '1 महीना (1 Month)' : '1 Month'}>{isHi ? '1 महीना (1 Month)' : '1 Month'}</option>
              <option value={isHi ? '2-3 दिन (Short term)' : '2-3 Days'}>{isHi ? '2-3 दिन' : '2-3 Days'}</option>
            </select>
          </div>
        </div>

        {/* Editable Job Timing (Default 9:00 AM - 5:00 PM) */}
        <div className="pt-1 space-y-1.5">
          <label className="text-[10px] font-bold text-brandMuted uppercase block">
            {isHi ? 'काम का समय (Job Timing)' : 'Job Timing'}
          </label>
          <input
            type="text"
            value={workTiming}
            onChange={(e) => setWorkTiming(e.target.value)}
            placeholder="9:00 AM - 5:00 PM"
            className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-semibold text-brandCharcoal focus:outline-none focus:border-secondary"
          />
          <div className="flex flex-wrap gap-1.5">
            {['9:00 AM - 5:00 PM', '8:00 AM - 4:00 PM', '10:00 AM - 6:00 PM'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setWorkTiming(preset)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                  workTiming === preset
                    ? 'bg-primary text-white border-primary'
                    : 'bg-brandBg text-brandMuted border-brandBorder hover:border-secondary'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
            {isHi ? 'भुगतान का नियम' : 'Payment Type'}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'Daily Cash', labelHi: 'रोजाना नकद (Daily Cash)', labelEn: 'Daily Cash' },
              { id: 'Weekly', labelHi: 'साप्ताहिक (Weekly)', labelEn: 'Weekly' }
            ].map(p => {
              const isSelected = paymentType.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPaymentType(isHi ? p.labelHi : p.labelEn)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                    isSelected
                      ? 'bg-primary text-white border-primary shadow-xs font-bold'
                      : 'bg-brandBg text-brandCharcoal border-brandBorder hover:border-secondary'
                  }`}
                >
                  {isHi ? p.labelHi : p.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-brandMuted uppercase block mb-1">
            {isHi ? 'काम का विवरण (वैकल्पिक)' : 'Description (Optional)'}
          </label>
          <textarea
            rows="2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={isHi ? 'उदा. 2 मंजिला मकान की ईंट जुड़ाई और प्लास्टर का काम...' : 'e.g. 2-storey house brickwork and plastering...'}
            className="w-full bg-brandBg border border-brandBorder rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:border-secondary"
          />
        </div>
      </div>

      {/* Action Button: Preview & Publish */}
      <button
        type="submit"
        className="w-full py-3.5 px-4 rounded-2xl bg-secondary hover:bg-secondary-dark text-white font-bold text-xs shadow-card flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
      >
        <span>{isHi ? 'जॉब प्रीव्यू एवं पब्लिश करें' : 'Preview & Publish Job'}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}
