import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HardHat,
  Building,
  Phone,
  MapPin,
  ShieldCheck,
  Edit2,
  Save,
  LogOut,
  PlusCircle,
  Briefcase,
  Users,
  Star,
  CheckCircle,
  Lock,
  Mic,
  LogIn,
  Sparkles
} from 'lucide-react';
import TTSButton from '../../components/voice/TTSButton';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';
import ContractorProfileModal from '../../components/contractor/ContractorProfileModal';
import { defaultContractorProfile } from '../../data/sampleContractorJobs';

/**
 * Contractor Profile Page
 * Displays verified contractor credentials, company information,
 * hiring statistics, and allows in-place editing or logout.
 */
export default function ContractorProfile() {
  const navigate = useNavigate();
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const [profile, setProfile] = useState(() => contractorService.getContractorProfile());
  const [isEditing, setIsEditing] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileModalMode, setProfileModalMode] = useState('voice');
  const [saveToast, setSaveToast] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const [formData, setFormData] = useState({
    name: profile?.name || '',
    company: profile?.company || '',
    phone: profile?.phone || '',
    location: profile?.location || 'Kanpur',
    password: profile?.password || ''
  });

  useEffect(() => {
    const loaded = contractorService.getContractorProfile();
    setProfile(loaded);
    if (loaded) {
      setFormData({
        name: loaded.name || '',
        company: loaded.company || '',
        phone: loaded.phone || '',
        location: loaded.location || 'Kanpur',
        password: loaded.password || ''
      });
    }
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError(null);
    const result = await contractorService.registerContractor({
      ...profile,
      name: formData.name.trim(),
      company: formData.company.trim(),
      phone: formData.phone.trim(),
      location: formData.location.trim(),
      password: formData.password || profile?.password || '1234'
    });
    if (!result.success) {
      setSaveError(result.message);
      return;
    }
    setProfile(result.profile);
    setIsEditing(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const handleLogout = () => {
    contractorService.logoutContractor();
    setProfile(null);
  };

  const jobs = contractorService.getPostedJobs();
  const activeJobsCount = jobs.filter(j => j.status === 'Active').length;
  const totalHired = jobs.reduce((acc, j) => acc + (j.totalWorkersHired || 0), 0) + (profile?.id === 'contractor-1' ? 140 : (profile?.totalHired || 0));

  const ttsText = profile
    ? `ठेकेदार प्रोफ़ाइल: नाम ${profile.name}। कंपनी: ${profile.company}। स्थान: ${profile.location}। फोन नंबर: ${profile.phone}। रेटिंग 4.8 स्टार।`
    : `आपकी ठेकेदार प्रोफाइल अभी नहीं बनी है। प्रोफाइल बनाने के लिए फॉर्म भरें।`;

  return (
    <div className="space-y-4 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'ठेकेदार प्रोफ़ाइल (Contractor Profile)' : 'Contractor Profile'}
          </h1>
          <p className="text-xs text-brandMuted">
            {isHi ? 'आपकी कंपनी एवं सत्यापन विवरण' : 'Your business details & credentials'}
          </p>
        </div>

        {profile && (
          <div className="flex items-center gap-2">
            <TTSButton text={ttsText} size="compact" />
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full border border-brandBorder bg-brandSurface hover:border-secondary transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5 text-primary" />
              <span>{isEditing ? (isHi ? 'रद्द करें' : 'Cancel') : (isHi ? 'बदलें' : 'Edit')}</span>
            </button>
            <button
              onClick={handleLogout}
              title={isHi ? "लॉगआउट करें" : "Logout"}
              className="p-1.5 rounded-full text-brandMuted hover:text-brandRed bg-brandSurface border border-brandBorder"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Save Success Toast */}
      {saveToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{isHi ? 'प्रोफ़ाइल सफलतापूर्वक सेव हो गई!' : 'Profile updated successfully!'}</span>
        </div>
      )}

      {saveError && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-brandRed rounded-2xl text-xs font-bold">
          {saveError}
        </div>
      )}

      {/* If profile does not exist yet */}
      {!profile ? (
        <div className="bg-brandSurface border border-brandBorder rounded-3xl p-6 text-center space-y-4 shadow-card">
          <div className="w-16 h-16 rounded-3xl bg-secondary/15 text-secondary flex items-center justify-center mx-auto">
            <HardHat className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h2 className="text-base font-bold text-brandCharcoal font-hindi">
              {isHi ? 'अपनी ठेकेदार प्रोफ़ाइल बनाएं' : 'Create Contractor Profile'}
            </h2>
            <p className="text-xs text-brandMuted max-w-xs mx-auto leading-relaxed">
              {isHi
                ? 'जॉब पोस्ट करने और कारीगरों से सीधे फोन पर संपर्क करने के लिए अपनी प्रोफ़ाइल बनाएं।'
                : 'Create your profile to post jobs and let verified workers reach you directly.'}
            </p>
          </div>

          <div className="pt-2 max-w-xs mx-auto space-y-2.5">
            {/* 1. Voice Mode */}
            <button
              type="button"
              onClick={() => {
                setProfileModalMode('voice');
                setShowProfileModal(true);
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-secondary hover:bg-secondary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-between active:scale-[0.98] transition-all"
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
              onClick={() => {
                setProfileModalMode('manual');
                setShowProfileModal(true);
              }}
              className="w-full py-3 px-4 rounded-2xl bg-brandBg hover:bg-brandBorder/50 border border-brandBorder text-brandCharcoal font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <Edit2 className="w-3.5 h-3.5 text-brandMuted" />
              <span>{isHi ? 'खुद फॉर्म भरकर बनाएं (Manual Form)' : 'Fill Form Manually'}</span>
            </button>

            {/* 3. Existing Contractor Login */}
            <div className="pt-1 border-t border-brandBorder/60">
              <button
                type="button"
                onClick={() => {
                  setProfileModalMode('login');
                  setShowProfileModal(true);
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-primary/10 hover:bg-primary/20 text-primary font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{isHi ? 'पहले से खाता है? लॉगिन करें (Login)' : 'Already have account? Login'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Active Profile Card */
        <div className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-card space-y-4">
          {/* Avatar & Title Header */}
          <div className="flex items-center gap-3.5 pb-3 border-b border-brandBorder">
            <div className="w-14 h-14 rounded-2xl bg-secondary text-white flex items-center justify-center font-bold text-xl shadow-subtle shrink-0">
              {(profile?.name || 'C').charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-bold text-brandCharcoal font-hindi">
                  {profile?.name || (isHi ? 'ठेकेदार' : 'Contractor')}
                </h2>
                <ShieldCheck className="w-4 h-4 text-secondary" />
              </div>
              <p className="text-xs font-semibold text-secondary mt-0.5">
                {profile?.company || `${profile?.name || 'Contractor'} Construction`}
              </p>
              <p className="text-[11px] text-brandMuted">
                {profile?.phone || ''}
              </p>
            </div>
          </div>

          {/* View Mode */}
          {!isEditing ? (
            <div className="space-y-3 text-xs">
              {/* Stats Bar */}
              <div className="grid grid-cols-3 gap-2 py-1">
                <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5 text-center">
                  <span className="text-[10px] text-brandMuted font-bold uppercase block">
                    {isHi ? 'कुल पोस्ट' : 'Jobs Posted'}
                  </span>
                  <span className="text-sm font-bold text-primary mt-0.5 block">
                    {jobs.length}
                  </span>
                </div>

                <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5 text-center">
                  <span className="text-[10px] text-brandMuted font-bold uppercase block">
                    {isHi ? 'कारीगर hired' : 'Hired'}
                  </span>
                  <span className="text-sm font-bold text-secondary mt-0.5 block">
                    {totalHired}+
                  </span>
                </div>

                <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5 text-center">
                  <span className="text-[10px] text-brandMuted font-bold uppercase block">
                    {isHi ? 'रेटिंग' : 'Rating'}
                  </span>
                  <span className="text-sm font-bold text-amber-600 mt-0.5 flex items-center justify-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    4.8
                  </span>
                </div>
              </div>

              {/* Location & Company Details */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5">
                  <span className="text-[10px] text-brandMuted font-bold uppercase block">
                    {isHi ? 'शहर / स्थान' : 'City / Location'}
                  </span>
                  <span className="text-xs font-bold text-brandCharcoal mt-0.5 block">
                    {profile.location || 'Kanpur'}
                  </span>
                </div>

                <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5">
                  <span className="text-[10px] text-brandMuted font-bold uppercase block">
                    {isHi ? 'सत्यापन स्थिति' : 'Verification'}
                  </span>
                  <span className="text-xs font-bold text-emerald-700 mt-0.5 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    {isHi ? 'सत्यापित ठेकेदार' : 'Verified'}
                  </span>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/contractor/create-job')}
                  className="w-full py-3 px-4 rounded-2xl bg-secondary hover:bg-secondary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{isHi ? 'नई जॉब पोस्ट करें (Post Job)' : 'Post a New Job'}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Edit Mode Form */
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                  {isHi ? 'ठेकेदार का नाम' : 'Name'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                  {isHi ? 'कंपनी / फ़र्म का नाम' : 'Company Name'}
                </label>
                <input
                  type="text"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                  {isHi ? 'मोबाइल नंबर' : 'Phone'}
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                  {isHi ? 'शहर / स्थान' : 'City / Location'}
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
                  {isHi ? 'पासवर्ड / पिन बदलें' : 'Password / PIN'}
                </label>
                <input
                  type="password"
                  placeholder="••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-secondary"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-secondary hover:bg-secondary-dark text-white font-bold text-xs shadow-subtle active:scale-95 transition-all flex items-center justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isHi ? 'सेव करें' : 'Save Changes'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2.5 rounded-xl bg-brandBg border border-brandBorder font-semibold text-xs text-brandMuted"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Modal for creating profile if not logged in */}
      <ContractorProfileModal
        isOpen={showProfileModal}
        initialMode={profileModalMode}
        onClose={() => setShowProfileModal(false)}
        onProfileSuccess={(newProfile) => {
          setProfile(newProfile);
          setShowProfileModal(false);
          setSaveToast(true);
          setTimeout(() => setSaveToast(false), 3000);
        }}
      />
    </div>
  );
}
