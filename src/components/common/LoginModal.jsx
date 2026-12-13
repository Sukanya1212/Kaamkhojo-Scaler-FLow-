import React, { useState } from 'react';
import { Phone, LogIn, X, AlertCircle, CheckCircle } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import { profileService } from '../../services/profileService';

export default function LoginModal({ isOpen, onClose, onLoginSuccess }) {
  const { language, updateProfile } = useWorker();
  const isHi = language === 'hi-IN';

  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    const clean = phoneNumber.replace(/\D/g, '');
    if (clean.length < 10) {
      setErrorMsg(isHi ? 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें' : 'Please enter a valid 10-digit mobile number');
      return;
    }
    if (!password) {
      setErrorMsg(isHi ? 'कृपया अपना पासवर्ड दर्ज करें' : 'Please enter your password');
      return;
    }

    setIsLoading(true);
    const result = await profileService.loginByPhone(phoneNumber, password);
    setIsLoading(false);

    if (result.success && result.profile) {
      updateProfile(result.profile);
      setPhoneNumber('');
      setPassword('');
      if (onLoginSuccess) {
        onLoginSuccess(result.profile);
      }
      if (onClose) {
        onClose();
      }
    } else {
      setErrorMsg(result.message || (isHi ? 'लॉगिन असफल रहा। कृपया नंबर और पासवर्ड जांचें।' : 'Login failed. Please check phone and password.'));
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-brandSurface w-full max-w-sm rounded-3xl p-5 shadow-card space-y-4 border border-brandBorder relative text-center">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-brandMuted hover:text-brandCharcoal rounded-full"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mt-2">
          <LogIn className="w-7 h-7" />
        </div>

        <div className="space-y-1">
          <h3 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'मोबाइल नंबर से लॉगिन करें' : 'Login with Mobile Number'}
          </h3>
          <p className="text-xs text-brandMuted">
            {isHi
              ? 'अपना पंजीकृत मोबाइल नंबर डालें और अपनी प्रोफ़ाइल तुरंत खोलें।'
              : 'Enter your registered 10-digit mobile number to login.'}
          </p>
        </div>

        {errorMsg && (
          <div className="p-2.5 bg-red-50 border border-red-200 text-brandRed rounded-xl text-xs flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-3 text-left text-xs pt-1">
          <div>
            <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
              {isHi ? 'मोबाइल नंबर (10 अंक)' : '10-Digit Mobile Number'}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs text-brandMuted font-bold">+91</span>
              <input
                type="tel"
                required
                maxLength="10"
                placeholder="98765 43210"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-brandBg border border-brandBorder rounded-xl pl-12 pr-3 py-2 text-xs font-bold text-brandCharcoal focus:outline-none focus:border-secondary tracking-wider"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-brandCharcoal block mb-1">
              {isHi ? 'पासवर्ड / सुरक्षा पिन' : 'Password / Security PIN'}
            </label>
            <input
              type="password"
              required
              placeholder="••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-brandBg border border-brandBorder rounded-xl px-3 py-2 text-xs font-bold text-brandCharcoal focus:outline-none focus:border-secondary"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-subtle active:scale-95 transition-transform mt-2"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{isLoading ? (isHi ? 'खोज रहे हैं...' : 'Checking...') : (isHi ? 'लॉगिन करें' : 'Login')}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
