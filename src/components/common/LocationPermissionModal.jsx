import React from 'react';
import { MapPin, Navigation, X } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import { speakText } from '../../services/voiceService';

export default function LocationPermissionModal({ isOpen, onClose, onAllow }) {
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  if (!isOpen) return null;

  const handleAllow = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          onAllow({ city: 'Kanpur', coords: pos.coords, isAllowed: true });
        },
        () => {
          // If browser prompt blocked or rejected, fallback gracefully to Kanpur
          onAllow({ city: 'Kanpur', isAllowed: true });
        }
      );
    } else {
      onAllow({ city: 'Kanpur', isAllowed: true });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-brandSurface w-full max-w-sm rounded-3xl p-5 text-center shadow-card space-y-4 border border-brandBorder relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-brandMuted hover:text-brandCharcoal rounded-full"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-14 h-14 rounded-2xl bg-secondary/15 text-secondary flex items-center justify-center mx-auto mt-2">
          <MapPin className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'आस-पास का काम देखने के लिए लोकेशन अनुमति दें' : 'Allow Location Access'}
          </h3>
          <p className="text-xs text-brandMuted leading-relaxed">
            {isHi
              ? 'हम आपके 5 से 10 किलोमीटर के दायरे में चल रही दिहाड़ी और हुनर की नौकरियां दिखाएंगे।'
              : 'Allow location to discover nearby jobs and daily wages within 5-10 km of you.'}
          </p>
        </div>

        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={handleAllow}
            className="w-full py-3 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{isHi ? 'हाँ, लोकेशन चालू करें' : 'Allow Location'}</span>
          </button>

          <button
            type="button"
            onClick={() => onAllow({ city: 'Kanpur', isAllowed: true })}
            className="w-full py-2 px-4 rounded-full bg-brandBg hover:bg-brandBorder/40 text-brandMuted text-xs font-semibold"
          >
            {isHi ? 'कानपुर डिफ़ॉल्ट रखें' : 'Use Kanpur Default'}
          </button>
        </div>
      </div>
    </div>
  );
}
