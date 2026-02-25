import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Group, Item } from '../types';

interface NumberScrambleProps {
  isSpinning: boolean;
  result: Item | null;
  groups: Group[];
  onSpinComplete: () => void;
}

export const NumberScramble: React.FC<NumberScrambleProps> = ({
  isSpinning,
  result,
  groups,
  onSpinComplete,
}) => {
  const [displayValue, setDisplayValue] = useState<string>('000');
  const [showSmoke, setShowSmoke] = useState(false);

  useEffect(() => {
    if (isSpinning) {
      setShowSmoke(false);
      let interval: NodeJS.Timeout;
      const duration = 3000; // 3 seconds spin
      const startTime = Date.now();

      const updateNumber = () => {
        const elapsed = Date.now() - startTime;
        
        if (elapsed < duration) {
          // Show random number
          const randomNum = Math.floor(Math.random() * 999); // Or based on max range
          setDisplayValue(randomNum.toString().padStart(3, '0'));
        } else {
          // Final result
          if (result) {
            setDisplayValue(result.value);
            setShowSmoke(true);
            onSpinComplete();
          }
          clearInterval(interval);
        }
      };

      interval = setInterval(updateNumber, 50); // Update every 50ms

      return () => clearInterval(interval);
    } else {
      // Not spinning
      if (result) {
        setDisplayValue(result.value);
        setShowSmoke(true);
      } else {
        setDisplayValue('000');
        setShowSmoke(false);
      }
    }
  }, [isSpinning, result]);

  return (
    <div className="relative flex flex-col items-center justify-center w-full max-w-4xl mx-auto perspective-1000">
      {/* Smoke Effect */}
      <AnimatePresence>
        {showSmoke && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: [0, 0.6, 0], scale: [0.5, 1.5, 2] }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="absolute inset-0 bg-cyan-400 rounded-full blur-[100px] z-0 mix-blend-screen"
            style={{ pointerEvents: 'none' }}
          />
        )}
      </AnimatePresence>

      {/* Number Display */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full">
        <motion.div
          key={displayValue}
          className="font-black tracking-widest leading-none relative"
          style={{
            fontSize: '12rem',
            fontFamily: '"Arial Black", "Helvetica Neue", sans-serif',
            background: 'linear-gradient(to bottom, #ffffff 0%, #e0f7fa 50%, #06b6d4 51%, #0891b2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 0 10px rgba(6,182,212,0.5))',
            fontVariantNumeric: 'tabular-nums'
          }}
          animate={showSmoke ? { scale: [1, 1.1, 1] } : {}}
          transition={{ duration: 0.5 }}
        >
          {displayValue}
        </motion.div>

        {/* Reflection */}
        <div 
          className="font-black tracking-widest leading-none absolute top-full left-0 right-0 text-center transform scale-y-[-1] opacity-30 origin-top"
          style={{
            fontSize: '12rem',
            fontFamily: '"Arial Black", "Helvetica Neue", sans-serif',
            background: 'linear-gradient(to bottom, #ffffff 0%, #e0f7fa 50%, #06b6d4 51%, #0891b2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)',
            WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)',
            fontVariantNumeric: 'tabular-nums'
          }}
        >
          {displayValue}
        </div>
      </div>
    </div>
  );
};
