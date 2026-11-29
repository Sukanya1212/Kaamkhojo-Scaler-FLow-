import React, { useState } from 'react';
import {
  User,
  Phone,
  Wrench,
  Clock,
  MapPin,
  Languages,
  CheckCircle,
  Edit2,
  Save,
  ShieldCheck
} from 'lucide-react';
import TTSButton from '../components/voice/TTSButton';
import { useWorker } from '../context/WorkerContext';

/**
 * Screen 7: Worker Profile
 * Simple, accessible worker profile with basic editing:
 * - Worker name
 * - Phone number
 * - Skills
 * - Experience
 * - Preferred location
 * - Preferred language
 */
export default function Profile() {
  const { profile, updateProfile, language, setLanguage } = useWorker();
  const isHi = language === 'hi-IN';

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ ...profile });
  const [saveToast, setSaveToast] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updateProfile(formData);
    setIsEditing(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const ttsText = `कामखोजो प्रोफाइल: नाम ${profile.name}। हुनर: ${profile.primarySkillLabel}। अनुभव: ${profile.experience}। पसंदीदा स्थान: ${profile.preferredLocation}। दैनिक दिहाड़ी उम्मीद: ${profile.dailyWageExpectation}।`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'कारीगर प्रोफ़ाइल' : 'Worker Profile'}
          </h1>
          <p className="text-xs text-brandMuted">
            {isHi ? 'आपकी बुनियादी पहचान और हुनर' : 'Your basic credentials & trade'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <TTSButton text={ttsText} size="compact" />
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full border border-brandBorder bg-brandSurface hover:border-secondary transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5 text-primary" />
            <span>{isEditing ? (isHi ? 'रद्द करें' : 'Cancel') : (isHi ? 'बदलें' : 'Edit')}</span>
          </button>
        </div>
      </div>

      {/* Save Success Alert */}
      {saveToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{isHi ? 'प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई!' : 'Profile updated successfully!'}</span>
        </div>
      )}

      {/* Profile Card */}
      <div className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-card space-y-4">
        {/* Avatar & Name */}
        <div className="flex items-center gap-3.5 pb-3 border-b border-brandBorder">
          <div className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center font-bold text-xl shadow-subtle shrink-0">
            {profile.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-base font-bold text-brandCharcoal font-hindi">
                {profile.name}
              </h2>
              {profile.verified && (
                <ShieldCheck className="w-4 h-4 text-secondary" />
              )}
            </div>
            <p className="text-xs font-semibold text-secondary mt-0.5">
              {profile.primarySkillLabel}
            </p>
            <p className="text-[11px] text-brandMuted">
              {profile.phone}
            </p>
          </div>
        </div>

        {/* View / Edit Mode */}
        {!isEditing ? (
          <div className="space-y-3 text-xs">
            {/* Skills */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-brandMuted uppercase tracking-wider block">
                {isHi ? 'हुनर एवं काम के प्रकार' : 'Skills & Work Types'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.map((s, idx) => (
                  <span
                    key={idx}
                    className="bg-brandBg border border-brandBorder text-brandCharcoal font-medium px-2.5 py-1 rounded-full text-xs"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            {/* Experience & Wage */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5">
                <span className="text-[10px] text-brandMuted font-bold uppercase block">
                  {isHi ? 'कार्य अनुभव' : 'Experience'}
                </span>
                <span className="text-xs font-bold text-brandCharcoal mt-0.5 block">
                  {profile.experience}
                </span>
              </div>

              <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5">
                <span className="text-[10px] text-brandMuted font-bold uppercase block">
                  {isHi ? 'उम्मीद दिहाड़ी' : 'Expected Wage'}
                </span>
                <span className="text-xs font-bold text-primary-dark mt-0.5 block">
                  {profile.dailyWageExpectation} / दिन
                </span>
              </div>
            </div>

            {/* Location & Language */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5">
                <span className="text-[10px] text-brandMuted font-bold uppercase block">
                  {isHi ? 'पसंदीदा शहर' : 'Location'}
                </span>
                <span className="text-xs font-bold text-brandCharcoal mt-0.5 block">
                  {profile.preferredLocation}
                </span>
              </div>

              <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5">
                <span className="text-[10px] text-brandMuted font-bold uppercase block">
                  {isHi ? 'पसंदीदा भाषा' : 'Language'}
                </span>
                <span className="text-xs font-bold text-brandCharcoal mt-0.5 block">
                  {isHi ? 'हिन्दी (Hindi)' : 'English'}
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Basic Profile Edit Form */
          <form onSubmit={handleSave} className="space-y-3 text-xs">
            <div>
              <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                नाम (Name)
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                मोबाइल नंबर (Phone)
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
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
                  const val = e.target.value;
                  const labelMap = {
                    rajmistri: 'राजमिस्त्री (Mason)',
                    labour: 'मजदूर (Labour)',
                    electrician: 'इलेक्ट्रीशियन (Electrician)',
                    plumber: 'प्लंबर (Plumber)',
                    painter: 'पेंटर (Painter)',
                    carpenter: 'कारपेंटर (Carpenter)'
                  };
                  setFormData({
                    ...formData,
                    primarySkill: val,
                    primarySkillLabel: labelMap[val] || val
                  });
                }}
                className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
              >
                <option value="rajmistri">राजमिस्त्री (Mason)</option>
                <option value="labour">मजदूर / बेलदार (Labour)</option>
                <option value="electrician">इलेक्ट्रीशियन (Electrician)</option>
                <option value="plumber">प्लंबर (Plumber)</option>
                <option value="painter">पेंटर (Painter)</option>
                <option value="carpenter">बढ़ई (Carpenter)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                  अनुभव (Years)
                </label>
                <input
                  type="text"
                  value={formData.experience}
                  onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                  शहर (City)
                </label>
                <input
                  type="text"
                  value={formData.preferredLocation}
                  onChange={(e) => setFormData({ ...formData, preferredLocation: e.target.value })}
                  className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-primary text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-subtle active:scale-[0.99] transition-transform mt-2"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isHi ? 'सेव करें' : 'Save Changes'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
