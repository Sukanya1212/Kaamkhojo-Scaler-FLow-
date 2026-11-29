import React from 'react';
import { motion } from 'framer-motion';
import { Mic, MicOff, Square } from 'lucide-react';

/**
 * Circular Microphone Button
 * Distinctive, large circular microphone control with subtle animated rings when listening.
 * Follows design requirements: NOT a generic rectangle, high contrast, tactile.
 */
export default function MicButton({
  isListening,
  onClick,
  size = 'large', // 'large' (hero), 'medium' (overlay), 'compact' (header/searchbar)
  label = null,
  disabled = false
}) {
  const dimensions = {
    large: {
      btn: 'w-24 h-24',
      icon: 'w-10 h-10',
      ringOffset: 'inset-[-12px]'
    },
    medium: {
      btn: 'w-20 h-20',
      icon: 'w-8 h-8',
      ringOffset: 'inset-[-10px]'
    },
    compact: {
      btn: 'w-12 h-12',
      icon: 'w-5 h-5',
      ringOffset: 'inset-[-6px]'
    }
  }[size];

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <div className="relative flex items-center justify-center">
        {/* Animated breathing ripple rings during active listening */}
        {isListening && (
          <>
            <motion.div
              className={`absolute ${dimensions.ringOffset} rounded-full bg-secondary/20 pointer-events-none`}
              animate={{
                scale: [1, 1.35, 1],
                opacity: [0.6, 0.1, 0.6]
              }}
              transition={{
                duration: 1.8,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            />
            <motion.div
              className={`absolute ${dimensions.ringOffset} rounded-full bg-primary/15 pointer-events-none`}
              animate={{
                scale: [1.1, 1.6, 1.1],
                opacity: [0.4, 0, 0.4]
              }}
              transition={{
                duration: 2.2,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 0.3
              }}
            />
          </>
        )}

        {/* Circular Button */}
        <motion.button
          type="button"
          onClick={onClick}
          disabled={disabled}
          whileTap={{ scale: 0.94 }}
          whileHover={{ scale: 1.02 }}
          aria-label={isListening ? 'बोलना बंद करें (Stop listening)' : 'बोलकर खोजें (Tap to speak)'}
          className={`${dimensions.btn} rounded-full flex items-center justify-center transition-colors relative z-10 ${
            isListening
              ? 'bg-brandRed text-white shadow-lg ring-4 ring-brandRed/20 animate-pulse'
              : 'bg-primary hover:bg-primary-dark text-white shadow-card ring-4 ring-primary/10'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}
        >
          {isListening ? (
            <Square className={`${dimensions.icon} fill-current`} />
          ) : (
            <Mic className={`${dimensions.icon} stroke-[2.2]`} />
          )}
        </motion.button>
      </div>

      {label && (
        <span className="mt-3 text-xs font-semibold text-brandMuted tracking-tight text-center">
          {label}
        </span>
      )}
    </div>
  );
}
