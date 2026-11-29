import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Volume2, Languages, ShieldCheck, HardHat, Briefcase, UserCheck } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, appMode, setAppMode } = useWorker();
  const isHi = language === 'hi-IN';
  const isContractor = appMode === 'contractor' || location.pathname.startsWith('/contractor');

  const toggleLanguage = () => {
    setLanguage(isHi ? 'en-IN' : 'hi-IN');
  };

  const handleToggleMode = () => {
    if (isContractor) {
      setAppMode('worker');
      navigate('/');
    } else {
      setAppMode('contractor');
      navigate('/contractor');
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-brandSurface/95 backdrop-blur-sm border-b border-brandBorder px-4 py-3">
      <div className="max-w-md mx-auto flex items-center justify-between">
        {/* Brand Logo & Name */}
        <Link to={isContractor ? "/contractor" : "/"} className="flex items-center space-x-2 group focus:outline-none">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-subtle group-active:scale-95 transition-all ${
            isContractor ? 'bg-secondary' : 'bg-primary'
          }`}>
            {isContractor ? (
              <HardHat className="w-5 h-5" />
            ) : (
              <span className="font-bold text-lg font-hindi">काम</span>
            )}
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-xl font-bold tracking-tight text-primary font-hindi">
                {isHi ? 'कामखोजो' : 'KaamKhojo'}
              </span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider ${
                isContractor 
                  ? 'bg-secondary/15 text-secondary-dark border border-secondary/30' 
                  : 'bg-primary/10 text-primary'
              }`}>
                {isContractor 
                  ? (isHi ? 'ठेकेदार' : 'Contractor') 
                  : (isHi ? 'कारीगर' : 'Worker')}
              </span>
            </div>
            <p className="text-[10px] text-brandMuted -mt-0.5 font-medium flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-secondary inline" />
              <span>
                {isContractor 
                  ? (isHi ? 'ठेकेदार पोर्टल (Contractor)' : 'Contractor Portal') 
                  : (isHi ? 'सत्यापित रोज़गार मंच' : 'Verified Job Platform')}
              </span>
            </p>
          </div>
        </Link>

        {/* Right Action Controls: Mode Switcher & Language */}
        <div className="flex items-center gap-2">
          {/* Mode Switcher Pill */}
          <button
            onClick={handleToggleMode}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 ${
              isContractor
                ? 'bg-primary text-white border-primary shadow-subtle'
                : 'bg-brandBg text-primary border-primary/20 hover:border-primary'
            }`}
            title={isContractor 
              ? (isHi ? "कारीगर मोड में बदलें" : "Switch to Worker Mode") 
              : (isHi ? "ठेकेदार मोड में बदलें" : "Switch to Contractor Mode")}
          >
            {isContractor ? (
              <>
                <UserCheck className="w-3.5 h-3.5" />
                <span>{isHi ? 'कारीगर' : 'Worker'}</span>
              </>
            ) : (
              <>
                <HardHat className="w-3.5 h-3.5" />
                <span>{isHi ? 'ठेकेदार' : 'Contractor'}</span>
              </>
            )}
          </button>

          {/* Language selector toggle */}
          <button
            onClick={toggleLanguage}
            aria-label="Change Language"
            className="flex items-center space-x-1 px-2 py-1.5 rounded-full bg-brandBg border border-brandBorder text-xs font-medium text-brandCharcoal hover:border-secondary transition-all active:scale-95"
          >
            <span className="font-semibold text-primary">{isHi ? 'हिन्दी' : 'EN'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
