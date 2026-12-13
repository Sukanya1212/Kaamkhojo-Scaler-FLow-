import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  SlidersHorizontal,
  Volume2,
  RefreshCw,
  MapPin,
  Sparkles,
  ArrowUpDown,
  SearchX
} from 'lucide-react';
import JobCard from '../components/jobs/JobCard';
import TTSButton from '../components/voice/TTSButton';
import { jobService } from '../services/jobService';
import { useWorker } from '../context/WorkerContext';
import { speakText, stopSpeech } from '../services/voiceService';
import { useVoice } from '../hooks/useVoice';
import { parseSpokenQuery } from '../services/intentService';
import { SUPPORTED_CITIES } from '../data/cities';

const TACTILE_SKILL_CHIPS = [
  { key: 'rajmistri', labelHi: 'राजमिस्त्री', labelEn: 'Mason' },
  { key: 'labour', labelHi: 'मजदूर', labelEn: 'Labour' },
  { key: 'plumber', labelHi: 'प्लंबर', labelEn: 'Plumber' },
  { key: 'painter', labelHi: 'पेंटर', labelEn: 'Painter' },
  { key: 'carpenter', labelHi: 'बढ़ई', labelEn: 'Carpenter' },
  { key: 'electrician', labelHi: 'इलेक्ट्रीशियन', labelEn: 'Electrician' }
];

/**
 * Screen 3: Job Search Results
 * Shows matching job listings with prominent wage info,
 * reads results aloud in Hindi, and allows voice refinement (e.g. "Sirf 700 se zyada").
 */
export default function JobResults() {
  const navigate = useNavigate();
  const { activeVoiceSearch, setActiveVoiceSearch, userLocation, setUserLocation, language } = useWorker();
  const isHi = language === 'hi-IN';

  const activeCity = activeVoiceSearch.location || userLocation?.city || null;

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterMinWage, setFilterMinWage] = useState(activeVoiceSearch.minWage || 0);
  const [filterRadius, setFilterRadius] = useState(activeVoiceSearch.radius || 10);
  const [showSliders, setShowSliders] = useState(true);
  const [isRefiningVoice, setIsRefiningVoice] = useState(false);

  const { isListening, transcript, startListening, stopListening, setTranscript } = useVoice(language);

  // Load jobs matching the search state
  useEffect(() => {
    let isMounted = true;
    const fetchJobs = async () => {
      setLoading(true);
      const results = await jobService.getJobs({
        skill: activeVoiceSearch.skill,
        location: activeCity,
        radius: filterRadius,
        minWage: filterMinWage > 0 ? filterMinWage : null
      });

      if (isMounted) {
        setJobs(results);
        setLoading(false);

        // Natural spoken description of matching jobs in the selected language
        if (results.length > 0) {
          const count = results.length;
          const cityName = activeCity || (isHi ? 'उत्तर प्रदेश' : 'Uttar Pradesh');

          let announcement = isHi
            ? `${cityName} में आपके लिए ${count} काम मिले हैं। `
            : `Found ${count} jobs for you in ${cityName}. `;

          if (count === 1) {
            const j1 = results[0];
            const cleanTitle = (j1.skillLabel || j1.title).replace(/\(.*?\)/g, '').replace(/[()]/g, '').trim();
            announcement += isHi
              ? `यह काम ${cleanTitle} का है, जिसमें ${j1.dailyWage} रुपये रोजाना दिहाड़ी मिलेगी, और यह जगह ${j1.distance} किलोमीटर दूर है।`
              : `This job is for ${cleanTitle} with a daily wage of ${j1.dailyWage} rupees, ${j1.distance} kilometers away.`;
          } else if (count >= 2) {
            const j1 = results[0];
            const j2 = results[1];
            const title1 = (j1.skillLabel || j1.title).replace(/\(.*?\)/g, '').replace(/[()]/g, '').trim();
            const title2 = (j2.skillLabel || j2.title).replace(/\(.*?\)/g, '').replace(/[()]/g, '').trim();

            announcement += isHi
              ? `पहला काम ${title1} का है जिसमें ${j1.dailyWage} रुपये दिहाड़ी है, और दूसरा काम ${title2} का है जिसमें ${j2.dailyWage} रुपये रोजाना मिलेंगे।`
              : `First job is ${title1} paying ${j1.dailyWage} rupees per day, and second is ${title2} paying ${j2.dailyWage} rupees per day.`;

            if (count > 2) {
              announcement += isHi
                ? ` इसके अलावा ${count - 2} और काम भी उपलब्ध हैं।`
                : ` Plus ${count - 2} more jobs available.`;
            }
          }

          console.log('[KaamKhojo TTS]', announcement);
          setTimeout(() => {
            speakText(announcement, language);
          }, 350);
        } else {
          setTimeout(() => {
            speakText(
              isHi
                ? 'माफ कीजिए, इस खोज के लिए अभी कोई काम नहीं मिला। कृपया दूरी बढ़ाकर या दूसरा हुनर बोलकर खोजें।'
                : 'Sorry, no jobs were found for this search. Please try another city or trade.',
              language
            );
          }, 350);
        }
      }
    };

    fetchJobs();

    return () => {
      isMounted = false;
    };
  }, [activeVoiceSearch.skill, activeCity, filterRadius, filterMinWage]);

  // Handle voice refinement command (e.g. "Sirf ₹700 se zyada wali jobs dikhao")
  useEffect(() => {
    if (transcript && isListening) {
      stopListening();
      const parsed = parseSpokenQuery(transcript, language);
      if (parsed.minWage) {
        setFilterMinWage(parsed.minWage);
        speakText(`सिर्फ ${parsed.minWage} रुपये से ज्यादा की नौकरियां दिखा रहे हैं।`, language);
      } else if (parsed.skill || parsed.location) {
        setActiveVoiceSearch(prev => ({
          ...prev,
          skill: parsed.skill || prev.skill,
          skillLabel: parsed.skillLabel || prev.skillLabel,
          location: parsed.location || prev.location
        }));
      }
      setIsRefiningVoice(false);
    }
  }, [transcript]);

  const toggleVoiceRefine = () => {
    if (isRefiningVoice) {
      stopListening();
      setIsRefiningVoice(false);
    } else {
      setIsRefiningVoice(true);
      startListening();
    }
  };

  return (
    <div className="space-y-4">
      {/* Search Header & Active Criteria */}
      <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-secondary" />
            <h1 className="text-sm font-bold text-brandCharcoal font-hindi">
              {isHi ? 'मिले हुए काम (Matching Jobs)' : 'Matching Jobs'}
            </h1>
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
            {jobs.length} {isHi ? 'काम उपलब्ध' : 'Available'}
          </span>
        </div>

        {/* Search tags pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {activeVoiceSearch.skill && (
            <span className="text-xs font-semibold bg-brandBg border border-brandBorder text-brandCharcoal px-2.5 py-1 rounded-full">
              {isHi ? 'हुनर: ' : 'Trade: '}{activeVoiceSearch.skillLabel || activeVoiceSearch.skill}
            </span>
          )}
          {activeCity && (
            <span className="text-xs font-semibold bg-brandBg border border-brandBorder text-brandCharcoal px-2.5 py-1 rounded-full flex items-center gap-1">
              <MapPin className="w-3 h-3 text-primary" />
              {activeCity} ({filterRadius} {isHi ? 'किमी' : 'km'})
            </span>
          )}
          {filterMinWage > 0 && (
            <span className="text-xs font-semibold bg-brandAccent/60 border border-brandAccent text-primary-dark px-2.5 py-1 rounded-full">
              {isHi ? 'न्यूनतम: ' : 'Min: '}₹{filterMinWage}+
            </span>
          )}
        </div>

        {/* Multi-City Quick Selector Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 mt-2.5 border-t border-brandBorder/60 no-scrollbar">
          {SUPPORTED_CITIES.map((city) => {
            const isSelected = activeCity && activeCity.toLowerCase() === city.name.toLowerCase();
            return (
              <button
                key={city.name}
                type="button"
                onClick={() => {
                  setUserLocation({ ...(userLocation || {}), city: city.name, isAllowed: true });
                  setActiveVoiceSearch((prev) => ({ ...prev, location: city.name }));
                }}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  isSelected
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-brandBg text-brandCharcoal border-brandBorder hover:border-primary/50'
                }`}
              >
                {isHi ? city.labelHi : city.name}
              </button>
            );
          })}
        </div>
      </div>

        {/* Tactile Fallback: One-Tap Skill Chips & Slider Filters (Works in Noisy Places) */}
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brandCharcoal flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
              <span>{isHi ? 'हुनर चुनें (1-टैप फ़िल्टर)' : 'One-Tap Skill Chips & Filters'}</span>
            </span>
            {(activeVoiceSearch.skill || filterMinWage > 0 || filterRadius !== 10) && (
              <button
                type="button"
                onClick={() => {
                  setFilterMinWage(0);
                  setFilterRadius(10);
                  setActiveVoiceSearch((prev) => ({
                    ...prev,
                    skill: null,
                    skillLabel: null,
                    radius: 10,
                    minWage: null
                  }));
                }}
                className="text-[11px] font-bold text-primary hover:underline"
              >
                {isHi ? 'रीसेट करें' : 'Reset'}
              </button>
            )}
          </div>

          {/* One-Tap Skill Chips */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                setActiveVoiceSearch((prev) => ({ ...prev, skill: null, skillLabel: null }))
              }
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 ${
                !activeVoiceSearch.skill
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-brandBg text-brandCharcoal border-brandBorder hover:border-secondary'
              }`}
            >
              {isHi ? 'सभी' : 'All'}
            </button>

            {TACTILE_SKILL_CHIPS.map((chip) => {
              const selected = activeVoiceSearch.skill === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() =>
                    setActiveVoiceSearch((prev) => ({
                      ...prev,
                      skill: selected ? null : chip.key,
                      skillLabel: selected ? null : (isHi ? chip.labelHi : chip.labelEn)
                    }))
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 ${
                    selected
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-brandBg text-brandCharcoal border-brandBorder hover:border-secondary'
                  }`}
                >
                  {isHi ? chip.labelHi : chip.labelEn}
                </button>
              );
            })}
          </div>

          {/* Slider Filters: Minimum Daily Wage & Distance Radius */}
          {showSliders && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-brandBorder/60">
              {/* Minimum Daily Wage Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-brandMuted">
                    {isHi ? 'न्यूनतम दिहाड़ी' : 'Min Daily Wage'}
                  </span>
                  <span className="font-extrabold text-primary-dark">
                    {filterMinWage > 0 ? `₹${filterMinWage}+` : (isHi ? 'कोई भी' : 'Any')}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1200"
                  step="50"
                  value={filterMinWage}
                  onChange={(e) => setFilterMinWage(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer h-1.5 bg-brandBorder rounded-lg"
                />
                <div className="flex justify-between text-[9px] text-brandMuted font-medium">
                  <span>₹0</span>
                  <span>₹600</span>
                  <span>₹1200</span>
                </div>
              </div>

              {/* Distance Radius Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-brandMuted">
                    {isHi ? 'दूरी का दायरा' : 'Distance Radius'}
                  </span>
                  <span className="font-extrabold text-primary-dark">
                    {filterRadius} {isHi ? 'किमी' : 'km'}
                  </span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="20"
                  step="1"
                  value={filterRadius}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setFilterRadius(val);
                    setActiveVoiceSearch((prev) => ({ ...prev, radius: val }));
                  }}
                  className="w-full accent-primary cursor-pointer h-1.5 bg-brandBorder rounded-lg"
                />
                <div className="flex justify-between text-[9px] text-brandMuted font-medium">
                  <span>2 km</span>
                  <span>10 km</span>
                  <span>20 km</span>
                </div>
              </div>
            </div>
          )}
        </div>

          {/* बोलकर काम ढूंढें - Homepage Style Voice Search Box */}
          <div
            onClick={() => navigate('/voice-search')}
            className="bg-brandSurface border-2 border-primary/20 hover:border-primary rounded-2xl p-4 shadow-card text-center cursor-pointer active:scale-[0.99] transition-all group"
          >
            <div className="w-12 h-12 rounded-full bg-brandBg border border-brandBorder mx-auto flex items-center justify-center text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-white transition-all mb-2 shadow-xs">
              <Mic className="w-6 h-6 stroke-[2.2]" />
            </div>
            <h2 className="text-sm font-bold text-brandCharcoal font-hindi group-hover:text-primary transition-colors">
              {isHi ? 'बोलकर काम ढूंढें' : 'Speak to Find Jobs'}
            </h2>
            <p className="text-xs font-semibold text-brandMuted group-hover:text-primary transition-colors mt-0.5">
              {isHi ? 'माइक दबाकर बोलें' : 'Tap to speak in English'}
            </p>
          </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map(n => (
            <div key={n} className="bg-brandSurface border border-brandBorder rounded-2xl p-4 h-36 animate-pulse" />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && jobs.length === 0 && (
        <div className="bg-brandSurface border border-brandBorder rounded-3xl p-8 text-center space-y-4 shadow-subtle">
          <div className="w-12 h-12 rounded-full bg-brandBg border border-brandBorder mx-auto flex items-center justify-center text-brandMuted">
            <SearchX className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-brandCharcoal font-hindi">
              {isHi ? 'कोई काम नहीं मिला' : 'No Jobs Found'}
            </h3>
            <p className="text-xs text-brandMuted max-w-xs mx-auto">
              {isHi
                ? 'आपकी खोज के अनुसार कोई नौकरी नहीं मिली। कृपया दूरी बढ़ाकर या कोई अन्य हुनर बोलकर खोजें।'
                : 'No jobs matched your search. Try switching cities or searching for another trade.'}
            </p>
          </div>
          <button
            onClick={() => {
              setFilterMinWage(null);
              setActiveVoiceSearch({
                skill: null,
                skillLabel: null,
                location: null,
                radius: 10,
                minWage: null,
                rawQuery: '',
                confirmed: false
              });
            }}
            className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-full"
          >
            {isHi ? 'सभी उपलब्ध काम दिखाएं' : 'Show All Available Jobs'}
          </button>
        </div>
      )}

      {/* Job Listings Cards */}
      {!loading && jobs.length > 0 && (
        <div className="space-y-3">
          {jobs.map((job) => (
            <JobCard key={job._id || job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
