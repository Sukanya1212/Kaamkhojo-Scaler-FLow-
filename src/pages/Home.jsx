import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, Volume2, Search, MapPin, Compass } from 'lucide-react';
import MicButton from '../components/voice/MicButton';
import TTSButton from '../components/voice/TTSButton';
import { useWorker } from '../context/WorkerContext';
import { sampleJobs } from '../data/sampleJobs';

export default function Home() {
  const navigate = useNavigate();
  const { language, profile, setActiveVoiceSearch } = useWorker();
  const isHi = language === 'hi-IN';

  const greeting = isHi
    ? `नमस्ते ${profile.name.split(' ')[0]} जी! आज काम ढूंढें?`
    : `Namaste ${profile.name.split(' ')[0]}! Find work today?`;

  const exampleQueries = [
    {
      text: 'मुझे कानपुर में 5 किमी के अंदर राजमिस्त्री का काम चाहिए।',
      roman: 'Mujhe Kanpur mein 5 kilometre ke andar rajmistri ka kaam chahiye.',
      skill: 'rajmistri',
      location: 'Kanpur',
      radius: 5
    },
    {
      text: 'लखनऊ में इलेक्ट्रीशियन की जॉब बताओ।',
      roman: 'Lucknow mein electrician ki job batao.',
      skill: 'electrician',
      location: 'Lucknow',
      radius: 8
    },
    {
      text: 'मेरे आस-पास लेबर / मजदूर का काम है?',
      roman: 'Mere aas-paas labour ka kaam hai?',
      skill: 'labour',
      location: 'Kanpur',
      radius: 5
    }
  ];

  const handleStartVoice = () => {
    navigate('/voice-search');
  };

  const handleExampleClick = (example) => {
    setActiveVoiceSearch({
      skill: example.skill,
      skillLabel: example.skill === 'rajmistri' ? 'राजमिस्त्री' : example.skill === 'electrician' ? 'इलेक्ट्रीशियन' : 'मजदूर',
      location: example.location,
      radius: example.radius,
      minWage: null,
      rawQuery: example.roman,
      confirmed: false
    });
    navigate('/voice-search', { state: { prefilledQuery: example.roman } });
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Greeting Section */}
      <section className="bg-brandSurface border border-brandBorder rounded-3xl p-5 shadow-subtle relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-semibold mb-2.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isHi ? 'आवाज से काम ढूंढें' : 'Voice-Powered Discovery'}</span>
          </div>

          <h1 className="text-xl font-bold text-brandCharcoal leading-tight font-hindi">
            {greeting}
          </h1>

          <p className="text-xs text-brandMuted mt-1.5 leading-relaxed">
            {isHi
              ? 'बिना फॉर्म भरे या टाइप किए, बस बोलकर अपने आस-पास दिहाड़ी और हुनर का काम पाएं।'
              : 'Find nearby jobs simply by speaking. No complex typing or forms required.'}
          </p>
        </div>

        {/* Soft background shape */}
        <div className="absolute -right-10 -bottom-10 w-32 h-32 rounded-full bg-brandAccent/30 pointer-events-none" />
      </section>

      {/* 2. Hero Circular Microphone Section */}
      <section className="bg-brandSurface border border-brandBorder rounded-3xl p-6 shadow-card flex flex-col items-center text-center relative">
        <p className="text-sm font-bold text-brandCharcoal mb-1 font-hindi">
          बोलकर बताएं, आपको कैसा काम चाहिए?
        </p>
        <p className="text-xs text-brandMuted mb-6">
          Tap the mic below and state your skill & city
        </p>

        {/* Distinctive Hero Mic Button */}
        <MicButton
          size="large"
          isListening={false}
          onClick={handleStartVoice}
          label={isHi ? 'माइक दबाएं और बोलें' : 'Tap to Speak'}
        />

        <div className="mt-5 inline-flex items-center gap-2 bg-brandBg border border-brandBorder px-3 py-1.5 rounded-full text-[11px] text-brandMuted">
          <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
          <span>{isHi ? 'हिन्दी और English दोनों समझता है' : 'Understands Hindi & English'}</span>
        </div>
      </section>

      {/* 3. Example Voice Commands */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold text-brandMuted uppercase tracking-wider">
            {isHi ? 'आप ऐसे बोल सकते हैं:' : 'Example Voice Commands:'}
          </h2>
          <TTSButton
            text="आप बोल सकते हैं: मुझे कानपुर में 5 किलोमीटर के अंदर राजमिस्त्री का काम चाहिए, या लखनऊ में इलेक्ट्रीशियन की जॉब बताओ।"
            size="compact"
          />
        </div>

        <div className="space-y-2">
          {exampleQueries.map((ex, idx) => (
            <button
              key={idx}
              onClick={() => handleExampleClick(ex)}
              className="w-full text-left bg-brandSurface hover:bg-brandBg border border-brandBorder hover:border-secondary/50 rounded-2xl p-3.5 shadow-subtle transition-all active:scale-[0.99] flex items-center justify-between gap-3 group"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-secondary/10 flex items-center justify-center shrink-0 mt-0.5 text-secondary">
                  <Volume2 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-brandCharcoal font-hindi leading-snug">
                    "{ex.text}"
                  </p>
                  <p className="text-[11px] text-brandMuted mt-0.5">
                    "{ex.roman}"
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-brandMuted group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>
      </section>

      {/* 4. Recent Local Opportunities Snippet */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold text-brandCharcoal">
              {isHi ? 'कानपुर में हालिया काम' : 'Recent Work in Kanpur'}
            </h2>
          </div>
          <button
            onClick={() => navigate('/jobs')}
            className="text-xs font-semibold text-primary hover:text-primary-dark"
          >
            {isHi ? 'सभी देखें' : 'View All'}
          </button>
        </div>

        <div className="bg-brandSurface border border-brandBorder rounded-2xl divide-y divide-brandBorder shadow-subtle">
          {sampleJobs.slice(0, 3).map((job) => (
            <div
              key={job.id}
              onClick={() => navigate(`/jobs/${job.id}`)}
              className="p-3.5 hover:bg-brandBg cursor-pointer transition-colors flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-bold text-brandCharcoal font-hindi">
                  {job.title}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-brandMuted mt-0.5">
                  <span className="flex items-center gap-0.5">
                    <MapPin className="w-3 h-3 text-secondary" />
                    {job.location}
                  </span>
                  <span>•</span>
                  <span>{job.workStarts}</span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-xs font-bold text-primary-dark bg-brandAccent/40 px-2 py-1 rounded-lg">
                  ₹{job.dailyWage} / दिन
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
