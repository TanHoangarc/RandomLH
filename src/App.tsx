import { useState, useEffect } from 'react';
import { Settings2, Play, RefreshCw, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ConfigPanel } from './components/ConfigPanel';
import { NumberScramble } from './components/NumberScramble';
import FallingNumbers from './components/FallingNumbers';
import TechBackground from './components/TechBackground';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DEFAULT_GROUPS, DEFAULT_ITEMS, Group, Item } from './types';
import Confetti from 'react-dom-confetti';

const confettiConfig = {
  angle: 90,
  spread: 360,
  startVelocity: 60,
  elementCount: 200,
  dragFriction: 0.1,
  duration: 5000,
  stagger: 3,
  width: "10px",
  height: "10px",
  perspective: "500px",
  colors: ["#ffffff", "#64ffda", "#00bfff", "#ffffff", "#64ffda"]
};

function App() {
  const [groups, setGroups] = useState<Group[]>(() => {
    try {
      const saved = localStorage.getItem('rng-groups');
      if (!saved) return DEFAULT_GROUPS;
      
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return DEFAULT_GROUPS;

      // Migrate old data if needed
      return parsed.map((g: any) => {
        // If it has ranges, it's likely new format (or close to it)
        if (g.ranges && Array.isArray(g.ranges)) {
          return {
            ...g,
            priority: g.priority || 1, // Ensure priority exists
            ranges: g.ranges.map((r: any) => ({
              ...r,
              quota: r.quota || 1,
              remaining: r.remaining !== undefined ? r.remaining : (r.quota || 1)
            }))
          };
        }
        
        // Old format migration
        if (g.rangeStart !== undefined && g.rangeEnd !== undefined) {
          return {
            id: g.id,
            name: g.name,
            color: g.color,
            priority: 1,
            ranges: [{
              id: `${g.id}-r1`,
              start: g.rangeStart,
              end: g.rangeEnd,
              quota: g.quota || 1,
              remaining: g.remaining !== undefined ? g.remaining : (g.quota || 1)
            }]
          };
        }
        
        return g;
      }).filter((g: Group) => g.ranges && Array.isArray(g.ranges)); // Filter out invalid groups
    } catch (e) {
      return DEFAULT_GROUPS;
    }
  });
  
  // items is now the history of generated numbers
  const [items, setItems] = useState<Item[]>(() => {
    try {
      const saved = localStorage.getItem('rng-items');
      return saved ? JSON.parse(saved) : DEFAULT_ITEMS;
    } catch (e) {
      return DEFAULT_ITEMS;
    }
  });

  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState<Item | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  
  // Dialog State
  const [dialogConfig, setDialogConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type?: 'danger' | 'info';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'danger'
  });

  // Persist state
  useEffect(() => {
    localStorage.setItem('rng-groups', JSON.stringify(groups));
  }, [groups]);

  useEffect(() => {
    localStorage.setItem('rng-items', JSON.stringify(items));
  }, [items]);

  const handleResetCounts = () => {
    setDialogConfig({
      isOpen: true,
      title: 'Reset Counts',
      message: 'Are you sure you want to reset all group counts? History will be preserved.',
      type: 'info',
      onConfirm: () => {
        setGroups(prev => prev.map(g => ({
          ...g,
          ranges: g.ranges.map(r => ({ ...r, remaining: r.quota }))
        })));
        setDialogConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleClearHistory = () => {
    setDialogConfig({
      isOpen: true,
      title: 'Clear History',
      message: 'Are you sure you want to clear all history? This will allow numbers to be picked again.',
      type: 'danger',
      onConfirm: () => {
        setItems([]);
        setDialogConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleExportConfig = () => {
    const config = {
      groups,
      items,
      timestamp: Date.now(),
      version: '1.0'
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rng-config-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportConfig = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const config = JSON.parse(content);
        
        // Basic validation
        if (Array.isArray(config.groups)) {
          setGroups(config.groups);
        }
        if (Array.isArray(config.items)) {
          setItems(config.items);
        }
        alert('Configuration loaded successfully!');
      } catch (err) {
        alert('Failed to load configuration: Invalid file format');
      }
    };
    reader.readAsText(file);
  };

  const handleSpin = () => {
    const existingValues = new Set(items.map(i => parseInt(i.value)));
    
    // We'll use a local copy of groups to mark exhausted ranges during this selection process
    // without triggering state updates until we finish or find a valid one.
    let currentGroups = [...groups]; 
    let groupsModified = false;

    // Safety break to prevent infinite loops
    let loops = 0;
    const MAX_LOOPS = 100;

    while (loops < MAX_LOOPS) {
        loops++;

        // Filter groups that have remaining spins in ANY range
        const activeGroups = currentGroups.filter(g => g.ranges.some(r => r.remaining > 0));

        if (activeGroups.length === 0) {
            if (groupsModified) {
                // We marked some as exhausted, update state to reflect reality
                setGroups(currentGroups);
                alert('All configured ranges are exhausted based on current history.');
            } else {
                alert('All groups have finished their quota! Please reset counts in configuration.');
                setIsConfigOpen(true);
            }
            return;
        }

        // Priority logic
        const minPriority = Math.min(...activeGroups.map(g => g.priority || 999));
        const priorityGroups = activeGroups.filter(g => (g.priority || 999) === minPriority);

        // Weighted random selection: Build a pool of all available "tickets" (1 ticket per remaining count)
        const pool: { groupId: string, rangeId: string }[] = [];
        priorityGroups.forEach(g => {
            g.ranges.forEach(r => {
                if (r.remaining > 0) {
                    for (let i = 0; i < r.remaining; i++) {
                        pool.push({ groupId: g.id, rangeId: r.id });
                    }
                }
            });
        });

        if (pool.length === 0) break; 

        const selection = pool[Math.floor(Math.random() * pool.length)];
        const selectedGroup = currentGroups.find(g => g.id === selection.groupId)!;
        const selectedRange = selectedGroup.ranges.find(r => r.id === selection.rangeId)!;

        // Check availability
        const start = selectedRange.start;
        const end = selectedRange.end;
        const rangeSize = end - start + 1;
        
        let availableNumbers: number[] = [];
        let isExhausted = false;

        // Optimization: For huge ranges, assume valid unless proven otherwise
        if (rangeSize <= 10000) {
             for (let i = start; i <= end; i++) {
                if (!existingValues.has(i)) {
                    availableNumbers.push(i);
                }
            }
            if (availableNumbers.length === 0) {
                isExhausted = true;
            }
        }

        if (isExhausted) {
            // Mark as exhausted in local state and try again
            currentGroups = currentGroups.map(g => {
                if (g.id !== selectedGroup.id) return g;
                return {
                    ...g,
                    ranges: g.ranges.map(r => 
                        r.id === selectedRange.id ? { ...r, remaining: 0 } : r
                    )
                };
            });
            groupsModified = true;
            continue; // Retry loop
        }

        // Found a valid range candidate!
        
        // Generate number
        let randomValue = -1;
        if (availableNumbers.length > 0) {
            randomValue = availableNumbers[Math.floor(Math.random() * availableNumbers.length)];
        } else {
            // Large range logic
             let attempts = 0;
             while (attempts < 2000) {
                const val = Math.floor(Math.random() * rangeSize) + start;
                if (!existingValues.has(val)) {
                    randomValue = val;
                    break;
                }
                attempts++;
             }
             if (randomValue === -1) {
                 // Failed to find in large range -> treat as exhausted
                 isExhausted = true;
             }
        }

        if (isExhausted) {
             currentGroups = currentGroups.map(g => {
                if (g.id !== selectedGroup.id) return g;
                return {
                    ...g,
                    ranges: g.ranges.map(r => 
                        r.id === selectedRange.id ? { ...r, remaining: 0 } : r
                    )
                };
            });
            groupsModified = true;
            continue; // Retry loop
        }

        // Success!
        
        // If we modified groups (marked some exhausted), update state now
        if (groupsModified) {
            setGroups(currentGroups);
        }

        setShowConfetti(false);
        setIsSpinning(true);
        setResult(null);

        const newItem: Item = {
            id: Date.now().toString(),
            value: randomValue.toString(),
            groupId: selectedGroup.id,
            rangeId: selectedRange.id,
            timestamp: Date.now()
        };

        setResult(newItem);
        return;
    }
    
    alert("Could not find any valid numbers after multiple attempts.");
  };

  const handleSpinComplete = () => {
    if (!result) return;

    // Commit the result
    setItems(prev => [...prev, result]);
    setGroups(prev => prev.map(g => {
      if (g.id !== result.groupId) return g;
      return {
        ...g,
        ranges: g.ranges.map(r => 
          r.id === result.rangeId ? { ...r, remaining: r.remaining - 1 } : r
        )
      };
    }));

    setIsSpinning(false);
    setShowConfetti(true);
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans overflow-hidden relative selection:bg-cyan-500/30">
      {/* Background Layers */}
      <TechBackground />
      <FallingNumbers />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 p-6 flex justify-between items-center z-30">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-cyan-900/20 rounded-sm border border-cyan-500/50 backdrop-blur-md shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Sparkles className="w-5 h-5 text-cyan-400" />
          </div>
          <h1 className="text-xl font-bold tracking-widest text-cyan-100 uppercase" style={{ textShadow: '0 0 10px rgba(6,182,212,0.5)' }}>
            Data Visualization
          </h1>
        </div>
        <button
          onClick={() => setIsConfigOpen(true)}
          disabled={isSpinning}
          className="p-3 rounded-sm bg-cyan-900/20 hover:bg-cyan-800/40 border border-cyan-500/50 backdrop-blur-md text-cyan-200 hover:text-white transition-all hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] disabled:opacity-50 disabled:pointer-events-none"
        >
          <Settings2 className="w-5 h-5" />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex flex-col items-center justify-center min-h-screen p-4 relative z-10">
        
        {/* Title / Label */}
        <div className="mb-12 text-center">
            <h2 className="text-cyan-400 tracking-[0.5em] text-sm uppercase mb-2 opacity-80">2026 Annual Report</h2>
            <h1 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-cyan-200 uppercase tracking-wider" style={{ textShadow: '0 0 20px rgba(6,182,212,0.3)' }}>
                Lucky Draw
            </h1>
        </div>

        {/* Number Display Container */}
        <div className="w-full max-w-5xl relative flex flex-col items-center mb-12 min-h-[400px] justify-center">
          
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-0">
             <Confetti active={showConfetti} config={confettiConfig} />
          </div>

          <NumberScramble
            isSpinning={isSpinning}
            result={result}
            groups={groups}
            onSpinComplete={handleSpinComplete}
          />

          {/* Result Group Name Display */}
          <AnimatePresence>
            {!isSpinning && result && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mt-8"
              >
                <div className={`
                  px-12 py-3 text-xl font-bold uppercase tracking-[0.2em] border border-current bg-black/50 backdrop-blur-sm
                  ${groups.find(g => g.id === result.groupId)?.color || 'text-cyan-400'}
                `}
                style={{ boxShadow: '0 0 30px rgba(0,0,0,0.5)' }}
                >
                  {groups.find(g => g.id === result.groupId)?.name}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

        {/* Controls */}
        <div className="mt-8 flex justify-center relative z-20">
            <button
              onClick={handleSpin}
              disabled={isSpinning}
              className={`
                relative group overflow-hidden px-24 py-6
                bg-gradient-to-b from-cyan-600/20 to-blue-900/40
                border-x-2 border-cyan-400/50
                text-white font-bold text-2xl tracking-[0.2em] uppercase
                backdrop-blur-sm
                transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none
              `}
            >
              <div className="absolute inset-0 bg-cyan-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-50" />
              <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-50" />
              
              <span className="relative z-10 flex items-center gap-4" style={{ textShadow: '0 0 10px rgba(6,182,212,0.8)' }}>
                {isSpinning ? (
                  <span className="animate-pulse">Processing Data...</span>
                ) : (
                  <>
                    Initialize
                  </>
                )}
              </span>
            </button>
        </div>
      </main>

      {/* Configuration Panel */}
      <ConfigPanel
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        groups={groups}
        setGroups={setGroups}
        onResetCounts={handleResetCounts}
        onClearHistory={handleClearHistory}
        items={items}
        onExport={handleExportConfig}
        onImport={handleImportConfig}
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={dialogConfig.isOpen}
        title={dialogConfig.title}
        message={dialogConfig.message}
        onConfirm={dialogConfig.onConfirm}
        onCancel={() => setDialogConfig(prev => ({ ...prev, isOpen: false }))}
        type={dialogConfig.type}
      />
    </div>
  );
}

export default App;
