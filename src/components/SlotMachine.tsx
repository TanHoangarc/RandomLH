import React, { useEffect, useRef, useState } from 'react';
import { motion, useAnimation } from 'motion/react';
import { Group, Item } from '../types';

interface SlotMachineProps {
  isSpinning: boolean;
  result: Item | null;
  items: Item[];
  groups: Group[];
  onSpinComplete: () => void;
}

const ITEM_HEIGHT = 120; // Height of each number in pixels
const DECOY_COUNT = 30; // Number of items to scroll through before stopping

export const SlotMachine: React.FC<SlotMachineProps> = ({
  isSpinning,
  result,
  items,
  groups,
  onSpinComplete,
}) => {
  const [displayItems, setDisplayItems] = useState<Item[]>([]);
  const controls = useAnimation();
  const containerRef = useRef<HTMLDivElement>(null);

  // Generate the strip of numbers when spinning starts or result changes
  useEffect(() => {
    if (isSpinning && result) {
      // Create a long list of random items, ending with the result
      const decoys = [];
      for (let i = 0; i < DECOY_COUNT; i++) {
        const randomItem = items[Math.floor(Math.random() * items.length)];
        decoys.push(randomItem);
      }
      setDisplayItems([...decoys, result]);
      
      // Start animation
      startAnimation();
    }
  }, [isSpinning, result]);

  const startAnimation = async () => {
    // Reset position instantly
    await controls.set({ y: 0 });

    // Calculate target Y position
    // We want the Center of the Last Item to be at the Center of the Container.
    // Container Height = 360px (3 * ITEM_HEIGHT)
    // Last Item Index = DECOY_COUNT
    // Last Item Top = DECOY_COUNT * ITEM_HEIGHT
    // Last Item Center = Last Item Top + ITEM_HEIGHT / 2
    // Container Center = 360 / 2 = 180
    // Scroll Y = Last Item Center - Container Center
    
    const CONTAINER_HEIGHT = 360;
    const lastItemTop = DECOY_COUNT * ITEM_HEIGHT;
    const lastItemCenter = lastItemTop + (ITEM_HEIGHT / 2);
    const containerCenter = CONTAINER_HEIGHT / 2;
    
    const scrollDistance = lastItemCenter - containerCenter;

    await controls.start({
      y: -scrollDistance,
      transition: {
        duration: 4,
        ease: [0.1, 0.8, 0.2, 1], // Custom bezier for "spin up then slow down" feel
      },
    });

    onSpinComplete();
  };

  const getGroupColor = (groupId: string) => {
    return groups.find(g => g.id === groupId)?.color || 'text-white';
  };

  return (
    <div className="relative w-full max-w-md mx-auto h-[360px] overflow-hidden bg-black/20 backdrop-blur-md rounded-[2rem] border border-white/10 shadow-2xl">
      {/* Gradient Overlays for depth */}
      <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-[#0f0f13] to-transparent z-10 pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0f0f13] to-transparent z-10 pointer-events-none" />
      
      {/* Center Highlight Line */}
      <div className="absolute top-1/2 left-4 right-4 h-[120px] -mt-[60px] rounded-xl border border-white/10 bg-white/5 z-0 pointer-events-none backdrop-blur-[2px] shadow-[0_0_30px_rgba(255,255,255,0.05)]" />

      {/* The Reel */}
      <motion.div
        animate={controls}
        className="flex flex-col items-center"
      >
        {/* If not spinning and no result yet, show a placeholder or the first few items */}
        {!isSpinning && displayItems.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full pt-[120px]">
             <div className="h-[120px] flex items-center justify-center text-6xl font-black text-white/10">
               00
             </div>
          </div>
        )}

        {displayItems.map((item, index) => {
          const isLast = index === displayItems.length - 1;
          return (
            <div
              key={`${item.id}-${index}`}
              className={`h-[120px] w-full flex items-center justify-center ${isLast ? 'relative' : ''}`}
            >
              <span
                className={`text-6xl md:text-7xl font-black tracking-tighter ${getGroupColor(item.groupId)} ${
                  isSpinning ? 'blur-[1px] opacity-50' : 'opacity-100'
                }`}
                style={{
                  textShadow: isLast && !isSpinning ? '0 0 40px currentColor' : 'none',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {item.value}
              </span>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
};
