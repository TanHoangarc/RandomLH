import React, { useState, useRef } from 'react';
import { Group, Range, Item } from '../types';
import { Plus, Trash2, Settings2, X, RefreshCw, Download, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ConfigPanelProps {
  groups: Group[];
  setGroups: React.Dispatch<React.SetStateAction<Group[]>>;
  isOpen: boolean;
  onClose: () => void;
  onResetCounts: () => void;
  onClearHistory: () => void;
  items: Item[]; // Pass items to calculate remaining numbers
  onExport: () => void;
  onImport: (file: File) => void;
}

export const ConfigPanel: React.FC<ConfigPanelProps> = ({
  groups,
  setGroups,
  isOpen,
  onClose,
  onResetCounts,
  onClearHistory,
  items,
  onExport,
  onImport,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newGroup, setNewGroup] = useState<{
    name: string;
    ranges: { start: number; end: number; quota: number }[];
    color: string;
    priority: number;
  }>({
    name: '',
    ranges: [{ start: 1, end: 100, quota: 1 }],
    color: 'text-cyan-400',
    priority: 1
  });

  const [autoGroupName, setAutoGroupName] = useState('Consolation Prize');

  const colors = [
    'text-cyan-400', 'text-purple-400', 'text-green-400', 
    'text-yellow-400', 'text-red-400', 'text-pink-400'
  ];

  const handleAddGroup = () => {
    if (!newGroup.name) return;
    
    const id = Date.now().toString();
    const group: Group = {
      id,
      name: newGroup.name,
      ranges: newGroup.ranges.map((r, i) => ({ 
        id: `${id}-r${i}`, 
        start: r.start, 
        end: r.end,
        quota: r.quota,
        remaining: r.quota 
      })),
      color: newGroup.color || 'text-cyan-400',
      priority: newGroup.priority || 1
    };

    setGroups(prev => [...prev, group]);
    setNewGroup({
      name: '',
      ranges: [{ start: 1, end: 100, quota: 1 }],
      color: colors[Math.floor(Math.random() * colors.length)],
      priority: (groups.length > 0 ? Math.max(...groups.map(g => g.priority || 0)) : 0) + 1
    });
  };

  const handleGenerateRemainingGroup = () => {
    // 1. Find all configured ranges across all groups
    const allConfiguredRanges: { start: number; end: number }[] = [];
    groups.forEach(g => {
      g.ranges.forEach(r => {
        allConfiguredRanges.push({ start: r.start, end: r.end });
      });
    });

    // 2. Find the global min and max to define the "universe" of numbers
    if (allConfiguredRanges.length === 0) {
      alert("No ranges configured to base the remaining numbers on.");
      return;
    }
    const minStart = Math.min(...allConfiguredRanges.map(r => r.start));
    const maxEnd = Math.max(...allConfiguredRanges.map(r => r.end));

    // 3. Collect all numbers that have been used (generated) OR are covered by existing quotas?
    // The user request says "remaining numbers except those that have appeared".
    // Usually this means: Universe - (Already Generated Items).
    // But wait, if a number is in a group's range but hasn't been picked, it's technically "available" for that group.
    // However, the request implies creating a NEW group for *everything else*.
    // Let's assume "numbers that have appeared" means `items` history.
    // And "remaining" means numbers in the universe (minStart to maxEnd) that are NOT in `items`.
    
    // Actually, usually "Consolation Prize" is for numbers that haven't won anything yet.
    // So we want to create a group that covers all numbers from minStart to maxEnd, 
    // excluding those that are already in `items`.
    
    // Since we can't list every single number as a range (too many ranges), 
    // we should just add a group with the full range (minStart to maxEnd).
    // The logic in `App.tsx` already checks `existingValues` (items) to ensure uniqueness.
    // So if we add a group covering minStart-maxEnd, it will naturally pick only unpicked numbers.
    
    // BUT, if the user wants to explicitly target "remaining" numbers, maybe they want to ensure
    // this group has a quota equal to the number of unpicked items?
    
    const existingValues = new Set(items.map(i => parseInt(i.value)));
    let unpickedCount = 0;
    for (let i = minStart; i <= maxEnd; i++) {
        if (!existingValues.has(i)) {
            unpickedCount++;
        }
    }

    if (unpickedCount === 0) {
        alert("All numbers in the current ranges have already been picked!");
        return;
    }

    const id = Date.now().toString();
    const group: Group = {
      id,
      name: autoGroupName,
      ranges: [{ 
        id: `${id}-r0`, 
        start: minStart, 
        end: maxEnd, 
        quota: unpickedCount, 
        remaining: unpickedCount 
      }],
      color: 'text-gray-400',
      priority: (groups.length > 0 ? Math.max(...groups.map(g => g.priority || 0)) : 0) + 1
    };

    setGroups(prev => [...prev, group]);
    alert(`Created group "${autoGroupName}" with ${unpickedCount} remaining numbers.`);
  };

  const handleDeleteGroup = (id: string) => {
    setGroups(prev => prev.filter(g => g.id !== id));
  };

  const handleUpdateGroup = (id: string, field: keyof Group, value: any) => {
    setGroups(prev => prev.map(g => {
      if (g.id !== id) return g;
      return { ...g, [field]: value };
    }));
  };

  const handleAddRangeToGroup = (groupId: string) => {
    setGroups(prev => prev.map(g => {
      if (g.id !== groupId) return g;
      return {
        ...g,
        ranges: [...g.ranges, { id: Date.now().toString(), start: 1, end: 100, quota: 1, remaining: 1 }]
      };
    }));
  };

  const handleAddSingleToGroup = (groupId: string) => {
    setGroups(prev => prev.map(g => {
      if (g.id !== groupId) return g;
      return {
        ...g,
        ranges: [...g.ranges, { id: Date.now().toString(), start: 1, end: 1, quota: 1, remaining: 1, single: true }]
      };
    }));
  };

  const handleUpdateRange = (groupId: string, rangeId: string, field: 'start' | 'end' | 'quota' | 'single', value: any) => {
    setGroups(prev => prev.map(g => {
      if (g.id !== groupId) return g;
      return {
        ...g,
        ranges: g.ranges.map(r => {
          if (r.id !== rangeId) return r;
          
          if (field === 'single') {
             // Toggle single mode
             const isSingle = value as boolean;
             return { 
                 ...r, 
                 single: isSingle, 
                 end: isSingle ? r.start : r.end // Sync end to start if switching to single
             };
          }

          const updates: any = { [field]: value };
          
          // Sync remaining with quota if quota changes
          if (field === 'quota') {
            updates.remaining = value;
          }
          
          // If in single mode, sync start/end
          if (r.single && (field === 'start' || field === 'end')) {
              updates.start = value;
              updates.end = value;
          }
          
          return { ...r, ...updates };
        })
      };
    }));
  };

  const handleDeleteRange = (groupId: string, rangeId: string) => {
    setGroups(prev => prev.map(g => {
      if (g.id !== groupId) return g;
      if (g.ranges.length <= 1) return g; // Prevent deleting last range
      return {
        ...g,
        ranges: g.ranges.filter(r => r.id !== rangeId)
      };
    }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          />
          
          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-lg bg-[#001845] border-l border-cyan-500/30 shadow-2xl z-50 overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b border-cyan-500/30 flex justify-between items-center bg-[#000814]">
              <h2 className="text-xl font-bold text-cyan-400 flex items-center gap-2 uppercase tracking-wider">
                <Settings2 className="w-5 h-5" />
                Configuration
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={onExport}
                  className="p-2 hover:bg-cyan-900/30 rounded-full text-cyan-600 hover:text-cyan-400 transition-colors"
                  title="Export Configuration"
                >
                  <Download className="w-5 h-5" />
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 hover:bg-cyan-900/30 rounded-full text-cyan-600 hover:text-cyan-400 transition-colors"
                  title="Import Configuration"
                >
                  <Upload className="w-5 h-5" />
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept=".json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImport(file);
                      e.target.value = ''; // Reset input
                    }
                  }}
                />
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-cyan-900/30 rounded-full text-cyan-600 hover:text-cyan-400 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              
              {/* Add New Group */}
              <div className="space-y-4 bg-cyan-900/10 p-4 rounded-xl border border-cyan-500/20">
                <h3 className="text-white font-bold uppercase text-sm tracking-wider">Add New Group</h3>
                {/* ... existing inputs ... */}
                <div className="grid grid-cols-1 gap-4">
                  <input
                    type="text"
                    placeholder="Group Name (e.g. Prize A)"
                    value={newGroup.name}
                    onChange={e => setNewGroup(prev => ({ ...prev, name: e.target.value }))}
                    className="bg-[#000814] border border-cyan-500/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 outline-none"
                  />
                  
                  {/* Initial Range Input for New Group */}
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-cyan-400/70 block mb-1">Start</label>
                      <input
                        type="number"
                        value={newGroup.ranges[0].start}
                        onChange={e => {
                          const val = parseInt(e.target.value) || 0;
                          setNewGroup(prev => ({
                            ...prev,
                            ranges: [{ ...prev.ranges[0], start: val }]
                          }));
                        }}
                        className="w-full bg-[#000814] border border-cyan-500/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-cyan-400/70 block mb-1">End</label>
                      <input
                        type="number"
                        value={newGroup.ranges[0].end}
                        onChange={e => {
                          const val = parseInt(e.target.value) || 0;
                          setNewGroup(prev => ({
                            ...prev,
                            ranges: [{ ...prev.ranges[0], end: val }]
                          }));
                        }}
                        className="w-full bg-[#000814] border border-cyan-500/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-cyan-400/70 block mb-1">Count</label>
                      <input
                        type="number"
                        min="1"
                        value={newGroup.ranges[0].quota}
                        onChange={e => {
                          const val = parseInt(e.target.value) || 1;
                          setNewGroup(prev => ({
                            ...prev,
                            ranges: [{ ...prev.ranges[0], quota: val }]
                          }));
                        }}
                        className="w-full bg-[#000814] border border-cyan-500/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {colors.map(c => (
                      <button
                        key={c}
                        onClick={() => setNewGroup(prev => ({ ...prev, color: c }))}
                        className={`w-6 h-6 rounded-full ${c.replace('text-', 'bg-')} ${newGroup.color === c ? 'ring-2 ring-white' : 'opacity-50'}`}
                      />
                    ))}
                  </div>
                  
                  <div>
                    <label className="text-xs text-cyan-400/70 block mb-1">Priority (Lower = First)</label>
                    <input
                      type="number"
                      min="1"
                      value={newGroup.priority}
                      onChange={e => setNewGroup(prev => ({ ...prev, priority: parseInt(e.target.value) || 1 }))}
                      className="w-full bg-[#000814] border border-cyan-500/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 outline-none"
                    />
                  </div>

                  <button
                    onClick={handleAddGroup}
                    className="w-full bg-cyan-600 hover:bg-cyan-500 text-white p-3 rounded-lg transition-colors font-bold uppercase tracking-widest text-sm"
                  >
                    Add Group
                  </button>
                </div>
              </div>

              {/* Auto Generate Remaining Group */}
              <div className="space-y-4 bg-cyan-900/10 p-4 rounded-xl border border-cyan-500/20">
                <h3 className="text-white font-bold uppercase text-sm tracking-wider">Auto-Generate Remaining</h3>
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={autoGroupName}
                        onChange={e => setAutoGroupName(e.target.value)}
                        placeholder="Group Name (e.g. Consolation)"
                        className="flex-1 bg-[#000814] border border-cyan-500/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 outline-none"
                    />
                    <button
                        onClick={handleGenerateRemainingGroup}
                        className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg transition-colors font-bold uppercase tracking-widest text-xs"
                    >
                        Create
                    </button>
                </div>
                <p className="text-[10px] text-cyan-500/50">
                    Creates a new group covering the full range of existing groups, with a quota equal to all unpicked numbers.
                </p>
              </div>

              {/* Group List */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-white font-bold uppercase text-sm tracking-wider">Active Groups</h3>
                  <div className="flex gap-3">
                    <button 
                      onClick={onResetCounts}
                      className="text-xs flex items-center gap-1 text-cyan-400 hover:text-white transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" /> Reset Counts
                    </button>
                  </div>
                </div>
                
                {groups.length === 0 && (
                  <div className="text-center text-cyan-500/50 py-8 italic">No groups configured.</div>
                )}

                {groups.map(group => (
                  <div key={group.id} className="bg-[#000814] p-4 rounded-xl border border-cyan-500/20 relative group-hover:border-cyan-500/50 transition-colors">
                    {/* ... existing group content ... */}
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`w-2 h-2 rounded-full ${(group.color || 'text-cyan-400').replace('text-', 'bg-')}`} />
                          <input
                            type="text"
                            value={group.name || ''}
                            onChange={e => handleUpdateGroup(group.id, 'name', e.target.value)}
                            className="bg-transparent border-none p-0 text-white font-bold focus:ring-0 w-full"
                          />
                          <div className="flex items-center gap-1 bg-cyan-900/20 rounded px-2 py-1 ml-2">
                            <span className="text-[10px] text-cyan-500/70 uppercase">Pri</span>
                            <input
                              type="number"
                              min="1"
                              value={group.priority || 1}
                              onChange={e => handleUpdateGroup(group.id, 'priority', parseInt(e.target.value) || 1)}
                              className="w-8 bg-transparent text-xs text-white focus:outline-none text-right"
                            />
                          </div>
                        </div>
                        
                        {/* Ranges List */}
                        <div className="space-y-2 mb-3">
                          {group.ranges?.map((range, idx) => (
                            <div key={range.id} className="flex items-center gap-2">
                              <span className="text-xs text-cyan-500/50 w-4">{idx + 1}.</span>
                              
                              {range.single ? (
                                <input
                                  type="number"
                                  value={range.start ?? 0}
                                  onChange={e => handleUpdateRange(group.id, range.id, 'start', parseInt(e.target.value) || 0)}
                                  className="w-36 bg-cyan-900/20 border border-cyan-500/20 rounded px-2 py-1 text-xs text-white focus:border-cyan-400 outline-none text-center"
                                  placeholder="Number"
                                />
                              ) : (
                                <>
                                  <input
                                    type="number"
                                    value={range.start ?? 0}
                                    onChange={e => handleUpdateRange(group.id, range.id, 'start', parseInt(e.target.value) || 0)}
                                    className="w-16 bg-cyan-900/20 border border-cyan-500/20 rounded px-2 py-1 text-xs text-white focus:border-cyan-400 outline-none"
                                    placeholder="Start"
                                  />
                                  <span 
                                    className="text-cyan-500/50 cursor-pointer hover:text-cyan-400"
                                    onClick={() => handleUpdateRange(group.id, range.id, 'single', true)}
                                    title="Switch to Single Number"
                                  >
                                    -
                                  </span>
                                  <input
                                    type="number"
                                    value={range.end ?? 0}
                                    onChange={e => handleUpdateRange(group.id, range.id, 'end', parseInt(e.target.value) || 0)}
                                    className="w-16 bg-cyan-900/20 border border-cyan-500/20 rounded px-2 py-1 text-xs text-white focus:border-cyan-400 outline-none"
                                    placeholder="End"
                                  />
                                </>
                              )}

                              <div className="flex items-center gap-1 ml-2 bg-cyan-900/30 rounded px-2 py-1">
                                <span className="text-[10px] text-cyan-500/70 uppercase">Qty</span>
                                <input
                                  type="number"
                                  value={range.quota ?? 1}
                                  onChange={e => handleUpdateRange(group.id, range.id, 'quota', parseInt(e.target.value) || 1)}
                                  className="w-10 bg-transparent text-xs text-white focus:outline-none text-right"
                                />
                              </div>
                              <div className="text-[10px] text-cyan-400/60 font-mono w-12 text-right">
                                {range.remaining} left
                              </div>
                              
                              <div className="flex items-center">
                                <button
                                    onClick={() => handleUpdateRange(group.id, range.id, 'single', !range.single)}
                                    className={`p-1 text-[10px] uppercase font-bold ${range.single ? 'text-cyan-400' : 'text-cyan-500/30 hover:text-cyan-400'}`}
                                    title={range.single ? "Switch to Range" : "Switch to Single"}
                                >
                                    {range.single ? "[1]" : "[..]"}
                                </button>
                                {group.ranges.length > 1 && (
                                    <button
                                    onClick={() => handleDeleteRange(group.id, range.id)}
                                    className="text-red-400/50 hover:text-red-400 p-1 ml-1"
                                    >
                                    <X className="w-3 h-3" />
                                    </button>
                                )}
                              </div>
                            </div>
                          ))}
                          <div className="flex gap-2 mt-1">
                            <button
                                onClick={() => handleAddRangeToGroup(group.id)}
                                className="text-xs text-cyan-400 hover:text-white flex items-center gap-1"
                            >
                                <Plus className="w-3 h-3" /> Range
                            </button>
                            <button
                                onClick={() => handleAddSingleToGroup(group.id)}
                                className="text-xs text-cyan-400 hover:text-white flex items-center gap-1"
                            >
                                <Plus className="w-3 h-3" /> Single
                            </button>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteGroup(group.id)}
                        className="text-cyan-900 hover:text-red-400 transition-colors p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Group Summary */}
                    <div className="flex justify-between items-center bg-cyan-900/10 p-3 rounded-lg">
                      <div className="text-xs text-cyan-500/70 uppercase font-bold">Total Remaining</div>
                      <div className="text-white font-mono text-sm font-bold">
                        {group.ranges.reduce((acc, r) => acc + r.remaining, 0)} <span className="text-cyan-500/40">/ {group.ranges.reduce((acc, r) => acc + r.quota, 0)}</span>
                      </div>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="mt-3 h-1 w-full bg-cyan-900/30 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${(group.color || 'text-cyan-400').replace('text-', 'bg-')}`} 
                        style={{ width: `${(group.ranges.reduce((acc, r) => acc + r.remaining, 0) / Math.max(1, group.ranges.reduce((acc, r) => acc + r.quota, 0))) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* History Section */}
              <div className="space-y-4 bg-cyan-900/10 p-4 rounded-xl border border-cyan-500/20 mt-8">
                <div className="flex justify-between items-center">
                    <h3 className="text-white font-bold uppercase text-sm tracking-wider">History ({items.length})</h3>
                    <button 
                      onClick={onClearHistory}
                      className="text-xs flex items-center gap-1 text-red-400 hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" /> Clear History
                    </button>
                </div>
                
                <div className="max-h-60 overflow-y-auto pr-2 grid grid-cols-4 gap-2">
                    {items.slice().reverse().map((item) => {
                        const group = groups.find(g => g.id === item.groupId);
                        return (
                            <div key={item.id} className="bg-[#000814] border border-cyan-500/20 rounded p-2 text-center">
                                <div className={`text-lg font-bold ${group?.color || 'text-white'}`}>{item.value}</div>
                                <div className="text-[10px] text-cyan-500/50 truncate">{group?.name || 'Unknown'}</div>
                            </div>
                        );
                    })}
                    {items.length === 0 && (
                        <div className="col-span-4 text-center text-cyan-500/30 text-xs py-4">No numbers generated yet</div>
                    )}
                </div>
              </div>

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
