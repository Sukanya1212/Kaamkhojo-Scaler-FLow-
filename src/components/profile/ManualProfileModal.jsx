import React, { useState } from 'react';
import { X, Save, User, Phone, Wrench, MapPin } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import PhotoPicker from './PhotoPicker';

export default function ManualProfileModal({ isOpen, onClose, onProfileCreated }) {
  const { language, updateProfile } = useWorker();
  const isHi = language === 'hi-IN';

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    password: '',
    primarySkill: 'rajmistri',
    primarySkillLabel: 'राजमिस्त्री (Mason)',
    skills: ['राजमिस्त्री (Mason)'],
    experience: '5 साल',
    preferredLocation: 'Kanpur',
    preferredLanguage: language,
    dailyWageExpectation: '₹800',
    verified: true,
    photoData: null
  });
  const [errorMsg, setErrorMsg] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const skillOptions = [
    { key: 'rajmistri', label: 'राजमिस्त्री (Mason)' },
    { key: 'labour', label: 'मजदूर / बेलदार (Labour)' },
    { key: 'electrician', label: 'इलेक्ट्रीशियन (Electrician)' },
    { key: 'plumber', label: 'प्लंबर (Plumber)' },
    { key: 'painter', label: 'पेंटर (Painter)' },
    { key: 'carpenter', label: 'कारपेंटर (Carpenter)' }
  ];

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    setErrorMsg(null);
    setIsSaving(true);
    const result = await updateProfile(formData);
    setIsSaving(false);
    if (result.rejected) {
      setErrorMsg(result.message);
      return;
    }
    onProfileCreated(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-brandSurface w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 shadow-card space-y-4 border border-brandBorder relative max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-brandMuted hover:text-brandCharcoal rounded-full"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">
            {isHi ? 'त्वरित प्रोफ़ाइल' : 'Quick Profile'}
          </span>
          <h3 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'अपनी बुनियादी जानकारी भरें' : 'Enter Basic Information'}
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-left text-xs">
          <PhotoPicker
            name={formData.name}
            photo={formData.photoData}
            isHi={isHi}
            onChange={(photoData) => setFormData((prev) => ({ ...prev, photoData }))}
          />

          <div>
            <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
              आपका पूरा नाम (Name) *
            </label>
            <input
              type="text"
              required
              placeholder="उदा. संतोष कुमार"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
              मोबाइल नंबर (Phone) *
            </label>
            <input
              type="tel"
              required
              maxLength="10"
              placeholder="98765 43210"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })}
              className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
              पासवर्ड / सुरक्षा पिन (Password / PIN) *
            </label>
            <input
              type="password"
              required
              placeholder="लॉगिन के लिए 4 अंकों का पिन या पासवर्ड"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
              मुख्य हुनर (Primary Trade)
            </label>
            <select
              value={formData.primarySkill}
              onChange={(e) => {
                const opt = skillOptions.find(o => o.key === e.target.value);
                setFormData({
                  ...formData,
                  primarySkill: e.target.value,
                  primarySkillLabel: opt?.label || e.target.value,
                  skills: [opt?.label || e.target.value]
                });
              }}
              className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
            >
              {skillOptions.map(opt => (
                <option key={opt.key} value={opt.key}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
              पसंदीदा शहर (Preferred City)
            </label>
            <input
              type="text"
              value={formData.preferredLocation}
              onChange={(e) => setFormData({ ...formData, preferredLocation: e.target.value })}
              className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="p-2.5 bg-red-50 border border-red-200 text-brandRed rounded-xl text-xs font-semibold">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="disabled:opacity-60 w-full py-3 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-subtle active:scale-95 transition-transform mt-2"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {isSaving
                ? (isHi ? 'सेव हो रहा है...' : 'Saving...')
                : (isHi ? 'प्रोफ़ाइल सेव करें और अप्लाई करें' : 'Save & Apply')}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
