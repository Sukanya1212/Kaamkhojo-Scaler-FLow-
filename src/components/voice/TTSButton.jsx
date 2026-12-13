import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { speakText, stopSpeech } from '../../services/voiceService';
import { useWorker } from '../../context/WorkerContext';

/**
 * Text-to-Speech Speaker Button
 * Respects the active app language (Hindi or English) for both voice and button labels.
 */
export default function TTSButton({
  text,
  lang,
  size = 'default',
  label,
  className = ''
}) {
  const { language } = useWorker();
  const effectiveLang = lang || language || 'hi-IN';
  const isHi = effectiveLang.startsWith('hi');
  const displayLabel = label || (isHi ? 'सुनें' : 'Listen');
  const stopLabel = isHi ? 'रोकें' : 'Stop';

  const [isPlaying, setIsPlaying] = useState(false);

  const handleClick = (e) => {
    e.stopPropagation(); // prevent card click
    if (isPlaying) {
      stopSpeech();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      speakText(text, effectiveLang, () => {
        setIsPlaying(false);
      });
    }
  };

  const isCompact = size === 'compact';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Text to speech"
      className={`inline-flex items-center justify-center gap-1.5 font-medium rounded-full transition-all active:scale-95 ${
        isPlaying
          ? 'bg-secondary text-white ring-2 ring-secondary/30'
          : 'bg-brandBg hover:bg-brandAccent/60 text-brandCharcoal border border-brandBorder'
      } ${
        isCompact
          ? 'p-2 text-xs'
          : 'px-3 py-1.5 text-xs'
      } ${className}`}
    >
      {isPlaying ? (
        <>
          <VolumeX className="w-4 h-4 animate-pulse stroke-[2.2]" />
          {!isCompact && <span>{stopLabel}</span>}
        </>
      ) : (
        <>
          <Volume2 className="w-4 h-4 text-primary stroke-[2.2]" />
          {!isCompact && <span>{displayLabel}</span>}
        </>
      )}
    </button>
  );
}
