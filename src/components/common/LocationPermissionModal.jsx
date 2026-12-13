import React from 'react';
import { MapPin, Navigation, X } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import { SUPPORTED_CITIES, findNearestSupportedCity } from '../../data/cities';

export default function LocationPermissionModal({ isOpen, onClose, onAllow }) {
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  if (!isOpen) return null;

  const handleAllow = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const detectedCity = findNearestSupportedCity(
            pos.coords.latitude,
            pos.coords.longitude
          );
          onAllow({ city: detectedCity, coords: pos.coords, isAllowed: true });
        },
        () => {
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
            {isHi ? 'अपना शहर चुनें या लोकेशन चालू करें' : 'Choose Your City or Allow Location'}
          </h3>
          <p className="text-xs text-brandMuted leading-relaxed">
            {isHi
              ? 'अब कानपुर, लखनऊ, आगरा, प्रयागराज और वाराणसी में रोजाना दिहाड़ी का काम उपलब्ध है।'
              : 'Discover verified daily-wage jobs across Kanpur, Lucknow, Agra, Prayagraj & Varanasi.'}
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleAllow}
            className="w-full py-3 px-4 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{isHi ? 'मेरी लोकेशन से शहर पहचानें' : 'Auto-Detect Nearest City'}</span>
          </button>

          <div className="pt-1">
            <p className="text-[11px] font-semibold text-brandMuted mb-2">
              {isHi ? 'या सीधे शहर चुनें:' : 'Or select your city:'}
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {SUPPORTED_CITIES.map((city) => (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => onAllow({ city: city.name, isAllowed: true })}
                  className="px-3 py-1.5 rounded-full bg-brandBg hover:bg-primary/10 hover:text-primary border border-brandBorder text-xs font-semibold text-brandCharcoal transition-colors"
                >
                  {isHi ? city.labelHi : city.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
