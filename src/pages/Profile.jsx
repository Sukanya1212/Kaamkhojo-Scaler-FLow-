import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  ShieldCheck,
  UserPlus,
  Mic,
  Sparkles,
  LogIn,
  LogOut
} from 'lucide-react';
import TTSButton from '../components/voice/TTSButton';
import { useWorker } from '../context/WorkerContext';
import VoiceProfileModal from '../components/profile/VoiceProfileModal';
import ManualProfileModal from '../components/profile/ManualProfileModal';
import PhotoPicker from '../components/profile/PhotoPicker';
import LoginModal from '../components/common/LoginModal';

/**
 * Screen 7: Worker Profile
 * Supports both:
 * 1. Empty/Guest State: Allows worker to create profile directly via Voice Mode or Manual Form.
 * 2. Active Profile State: Displays verified trade credentials, audio readout, and in-place editing.
 */
export default function Profile() {
  const navigate = useNavigate();
  const { profile, updateProfile, updatePhoto, logout, language } = useWorker();
  const isHi = language === 'hi-IN';

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(profile || {
    name: '',
    phone: '',
    primarySkill: 'rajmistri',
    primarySkillLabel: 'राजमिस्त्री (Mason)',
    skills: ['राजमिस्त्री (Mason)'],
    experience: '5 साल',
    preferredLocation: 'Kanpur',
    preferredLanguage: language,
    dailyWageExpectation: '₹800',
    availability: 'Available',
    availabilityLabel: 'Available for work'
  });
  const [saveToast, setSaveToast] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // Modals for creating profile directly from Profile tab
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Calculate Profile Completion Percentage
  const calculateCompletion = (p) => {
    if (!p) return 0;
    let score = 0;
    if (p.name && p.name.trim()) score += 25;
    if (p.phone && p.phone.trim()) score += 25;
    if (p.primarySkill && p.primarySkill.trim()) score += 20;
    if (p.preferredLocation && p.preferredLocation.trim()) score += 10;
    if (p.experience && p.experience.trim()) score += 10;
    if (p.photoData || p.photoUrl) score += 10;
    return Math.min(score, 100);
  };

  const completionPercent = calculateCompletion(profile);

  // Availability Options
  const availabilityOptions = [
    {
      id: 'Available',
      labelHi: 'काम के लिए उपलब्ध (Available for work)',
      labelEn: 'Available for work',
      dotColor: 'bg-emerald-500',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200'
    },
    {
      id: 'Working',
      labelHi: 'वर्तमान में कार्यरत (Currently working)',
      labelEn: 'Currently working',
      dotColor: 'bg-amber-500',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200'
    },
    {
      id: 'NotAvailable',
      labelHi: 'उपलब्ध नहीं (Not available)',
      labelEn: 'Not available',
      dotColor: 'bg-red-500',
      badgeColor: 'bg-red-50 text-red-700 border-red-200'
    }
  ];

  const currentAvailability = profile?.availability || 'Available';

  const handleAvailabilityChange = async (optId) => {
    const opt = availabilityOptions.find(o => o.id === optId);
    const updated = {
      availability: optId,
      availabilityLabel: isHi ? opt.labelHi : opt.labelEn
    };
    await updateProfile(updated);
  };

  const showSaved = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const toggleEditing = () => {
    setFormData(profile);
    setSaveError(null);
    setIsEditing(!isEditing);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError(null);
    // Only the fields on this form: the photo is saved separately
    const { name, phone, primarySkill, primarySkillLabel, experience, preferredLocation } = formData;
    const result = await updateProfile({ name, phone, primarySkill, primarySkillLabel, experience, preferredLocation });
    if (result.rejected) {
      setSaveError(result.message);
      return;
    }
    setIsEditing(false);
    showSaved();
  };

  const handlePhotoChange = async (photoData) => {
    setSaveError(null);
    const result = await updatePhoto(photoData);
    if (result.ok) {
      showSaved();
    } else {
      setSaveError(
        isHi
          ? 'बदलाव इस फ़ोन पर सेव है। इंटरनेट मिलते ही अपने आप भेज दिया जाएगा।'
          : 'Saved on this phone. It will be sent automatically when you are back online.'
      );
    }
  };

  const handleProfileCreated = (newProfile) => {
    setFormData(newProfile);
    setShowVoiceModal(false);
    setShowManualModal(false);
    setShowLoginModal(false);
    showSaved();
  };

  const ttsText = profile
    ? `कामखोजो प्रोफाइल: नाम ${profile.name}। हुनर: ${profile.primarySkillLabel}। अनुभव: ${profile.experience}। पसंदीदा स्थान: ${profile.preferredLocation}। दैनिक दिहाड़ी उम्मीद: ${profile.dailyWageExpectation}।`
    : `आपकी प्रोफाइल अभी नहीं बनी है। प्रोफाइल बनाने के लिए बोलकर प्रोफाइल बनाएं या फॉर्म भरें।`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'कारीगर प्रोफ़ाइल' : 'Worker Profile'}
          </h1>
          <p className="text-xs text-brandMuted">
            {isHi ? 'आपकी बुनियादी पहचान और हुनर' : 'Your trade credentials'}
          </p>
        </div>

        {profile && (
          <div className="flex items-center gap-2">
            <TTSButton text={ttsText} size="compact" />
            <button
              onClick={toggleEditing}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full border border-brandBorder bg-brandSurface hover:border-secondary transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5 text-primary" />
              <span>{isEditing ? (isHi ? 'रद्द करें' : 'Cancel') : (isHi ? 'बदलें' : 'Edit')}</span>
            </button>
            <button
              onClick={logout}
              title="लॉगआउट करें"
              className="p-1.5 rounded-full text-brandMuted hover:text-brandRed bg-brandSurface border border-brandBorder"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Save Success Alert */}
      {saveToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{isHi ? 'प्रोफ़ाइल सफलतापूर्वक सेव हो गई!' : 'Profile saved successfully!'}</span>
        </div>
      )}

      {saveError && (
        <div role="alert" className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl text-xs font-bold">
          {saveError}
        </div>
      )}

      {/* बोलकर काम ढूंढें (Voice Job Search - Same as Homepage) */}
      <div
        onClick={() => navigate('/voice-search')}
        className="bg-white border-2 border-primary/25 hover:border-primary rounded-2xl p-4 shadow-card text-center cursor-pointer active:scale-[0.98] transition-all hover:shadow-md group"
      >
        <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 mx-auto flex items-center justify-center text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-white transition-all mb-2">
          <Mic className="w-6 h-6 stroke-[2.2]" />
        </div>
        <h3 className="text-sm font-bold text-brandCharcoal font-hindi group-hover:text-primary transition-colors">
          {isHi ? 'बोलकर काम ढूंढें' : 'Speak to Find Jobs'}
        </h3>
        <p className="text-xs font-semibold text-brandMuted group-hover:text-primary transition-colors mt-0.5">
          {isHi ? 'माइक दबाकर बोलें (Tap to speak in Hindi)' : 'Tap to speak in English'}
        </p>
      </div>

      {/* A. Profile Completion Indicator */}
      {profile && (
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brandCharcoal font-hindi">
              {isHi ? 'आपकी प्रोफ़ाइल' : 'Your Profile'}
            </span>
            <span className="text-xs font-extrabold text-primary">
              {completionPercent}%
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-brandBg h-2 rounded-full overflow-hidden border border-brandBorder/60">
            <div
              className="bg-primary h-full rounded-full transition-all duration-500 ease-out"
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          <p className="text-[11px] text-brandMuted">
            {isHi
              ? 'काम की बेहतर मैचिंग के लिए अपनी प्रोफ़ाइल पूरी करें।'
              : 'Complete your profile to improve job matching.'}
          </p>
        </div>
      )}

      {/* C. Availability Toggle Card */}
      {profile && (
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brandCharcoal font-hindi">
              {isHi ? 'कार्य उपलब्धता' : 'Availability Status'}
            </span>
            <span className="text-[10px] text-brandMuted">
              {isHi ? 'ठेकेदारों को तुरंत दिखेगा' : 'Visible to contractors'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {availabilityOptions.map(opt => {
              const isSelected = currentAvailability === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleAvailabilityChange(opt.id)}
                  className={`py-2 px-3 rounded-xl border text-left text-xs font-bold flex items-center gap-2 transition-all active:scale-95 ${
                    isSelected
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-brandBg text-brandCharcoal border-brandBorder hover:border-secondary/40'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : opt.dotColor}`} />
                  <span className="truncate">{opt.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* IF PROFILE DOES NOT EXIST YET (Guest State) */}
      {!profile ? (
        <div className="bg-brandSurface border border-brandBorder rounded-3xl p-6 text-center space-y-4 shadow-card">
          <div className="w-16 h-16 rounded-3xl bg-secondary/15 text-primary flex items-center justify-center mx-auto">
            <UserPlus className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h2 className="text-base font-bold text-brandCharcoal font-hindi">
              {isHi ? 'अपनी कारीगर प्रोफ़ाइल बनाएं' : 'Create Worker Profile'}
            </h2>
            <p className="text-xs text-brandMuted max-w-xs mx-auto leading-relaxed">
              {isHi
                ? 'नौकरियों में सीधे अप्लाई करने और ठेकेदारों से काम पाने के लिए अपनी प्रोफाइल बनाएं।'
                : 'Create your profile to apply for jobs and let verified contractors hire you directly.'}
            </p>
          </div>

          <div className="space-y-2.5 pt-2 max-w-xs mx-auto">
            {/* 1. Voice Mode */}
            <button
              type="button"
              onClick={() => setShowVoiceModal(true)}
              className="w-full py-3.5 px-4 rounded-2xl bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-between active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4" />
                <span>{isHi ? 'बोलकर प्रोफ़ाइल बनाएं (Voice Mode)' : 'Create via Voice Mode'}</span>
              </div>
              <Sparkles className="w-3.5 h-3.5 text-brandAccent" />
            </button>

            {/* 2. Manual Form Mode */}
            <button
              type="button"
              onClick={() => setShowManualModal(true)}
              className="w-full py-3 px-4 rounded-2xl bg-brandBg hover:bg-brandBorder/50 border border-brandBorder text-brandCharcoal font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <span>{isHi ? 'खुद फॉर्म भरकर बनाएं (Manual Form)' : 'Fill Form Manually'}</span>
            </button>

            {/* 3. Existing User Login Option */}
            <div className="pt-2 border-t border-brandBorder/60">
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="w-full py-2.5 px-4 rounded-2xl bg-secondary/10 hover:bg-secondary/20 text-secondary-dark font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <LogIn className="w-4 h-4" />
                <span>{isHi ? 'पहले से खाता है? लॉगिन करें (Login)' : 'Already have account? Login'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ACTIVE PROFILE VIEW */
        <div className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-card space-y-4">
          {/* Photo & Name */}
          <PhotoPicker
            name={profile.name}
            photo={profile.photoData || profile.photoUrl}
            isHi={isHi}
            onChange={handlePhotoChange}
          />
          <div className="flex items-center gap-3.5 pb-3 border-b border-brandBorder">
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
                {profile.primarySkillLabel || profile.primarySkill}
              </p>
              <p className="text-[11px] text-brandMuted">
                {profile.phone}
              </p>
            </div>
          </div>

          {/* View Mode */}
          {!isEditing ? (
            <div className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-brandMuted uppercase tracking-wider block">
                  {isHi ? 'हुनर एवं काम के प्रकार' : 'Skills & Work Types'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(profile.skills || [profile.primarySkillLabel]).map((s, idx) => (
                    <span
                      key={idx}
                      className="bg-brandBg border border-brandBorder text-brandCharcoal font-medium px-2.5 py-1 rounded-full text-xs"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5">
                  <span className="text-[10px] text-brandMuted font-bold uppercase block">
                    {isHi ? 'कार्य अनुभव' : 'Experience'}
                  </span>
                  <span className="text-xs font-bold text-brandCharcoal mt-0.5 block">
                    {profile.experience || '5 साल'}
                  </span>
                </div>

                <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5">
                  <span className="text-[10px] text-brandMuted font-bold uppercase block">
                    {isHi ? 'उम्मीद दिहाड़ी' : 'Expected Wage'}
                  </span>
                  <span className="text-xs font-bold text-primary-dark mt-0.5 block">
                    {profile.dailyWageExpectation || '₹800'} / दिन
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5">
                  <span className="text-[10px] text-brandMuted font-bold uppercase block">
                    {isHi ? 'पसंदीदा शहर' : 'Location'}
                  </span>
                  <span className="text-xs font-bold text-brandCharcoal mt-0.5 block">
                    {profile.preferredLocation || 'Kanpur'}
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
            /* Edit Mode */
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
                      labour: 'मजदूर / बेलदार (Labour)',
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
      )}

      {/* Voice and Manual Modals */}
      <VoiceProfileModal
        isOpen={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
        onProfileCreated={handleProfileCreated}
      />

      <ManualProfileModal
        isOpen={showManualModal}
        onClose={() => setShowManualModal(false)}
        onProfileCreated={handleProfileCreated}
      />

      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onLoginSuccess={handleProfileCreated}
      />
    </div>
  );
}
