import React from 'react';
import { motion } from 'framer-motion';

/**
 * Animated sound wave bars for tactile visual feedback during speech
 */
export default function SoundWaves({ isListening }) {
  if (!isListening) return null;

  return (
    <div className="flex items-center justify-center space-x-1.5 h-10 px-4 py-2">
      <div className="w-1.5 bg-secondary rounded-full animate-bar-1" />
      <div className="w-1.5 bg-primary rounded-full animate-bar-2" />
      <div className="w-1.5 bg-secondary-dark rounded-full animate-bar-3" />
      <div className="w-1.5 bg-primary-light rounded-full animate-bar-4" />
      <div className="w-1.5 bg-secondary rounded-full animate-bar-5" />
    </div>
  );
}
