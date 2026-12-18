import React, { useState, useMemo } from 'react';
import { RotateCcw, Plus } from 'lucide-react';

interface BurstEvent {
  id: number;
  atMinute: number; // relative to t=0
  pct: number;      // percentage of 5h window
  label: string;
}

const INITIAL_BURSTS: BurstEvent[] = [
  { id: 1, atMinute: 0, pct: 22, label: 'Refactor auth' },
  { id: 2, atMinute: 45, pct: 18, label: 'Write tests' },
  { id: 3, atMinute: 110, pct: 15, label: 'Debug API' },
];

export const RollingWindowDial: React.FC = () => {
  const [bursts, setBursts] = useState<BurstEvent[]>(INITIAL_BURSTS);
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(120); // default +2h00m

  const windowMinutes = 300; // 5 hours

  const activeBursts = useMemo(() => {
    return bursts.filter((b) => {
      const age = elapsedMinutes - b.atMinute;
      return age >= 0 && age < windowMinutes;
    });
  }, [bursts, elapsedMinutes]);

  const usedPct = useMemo(() => {
    const sum = activeBursts.reduce((acc, b) => acc + b.pct, 0);
    return Math.min(100, sum);
  }, [activeBursts]);

  const remainingPct = Math.max(0, 100 - usedPct);

  const nextReplenishMinutes = useMemo(() => {
    if (activeBursts.length === 0) return null;
    const oldest = activeBursts.reduce((min, b) => (b.atMinute < min.atMinute ? b : min), activeBursts[0]);
    return Math.max(0, oldest.atMinute + windowMinutes - elapsedMinutes);
  }, [activeBursts, elapsedMinutes]);

  const handleAddBurst = () => {
    if (usedPct >= 95) return;
    const labels = ['Build UI', 'Fix types', 'Code review', 'Add endpoint', 'Run suite'];
    setBursts((prev) => [
      ...prev,
      {
        id: Date.now(),
        atMinute: elapsedMinutes,
        pct: 15,
        label: labels[prev.length % labels.length],
      },
    ]);
  };

  const handleReset = () => {
    setBursts(INITIAL_BURSTS);
    setElapsedMinutes(120);
  };

  // SVG Ring Geometry
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (usedPct / 100) * circumference;

  const formatTime = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `+${h}h ${String(m).padStart(2, '0')}m`;
  };

  return (
    <div className="rounded-2xl border-2 border-[#18181B] bg-white shadow-[4px_4px_0_0_#18181B] overflow-hidden">
      <div className="px-5 sm:px-6 py-4 bg-[#FAF9F7] border-b-2 border-[#18181B] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-[#18181B]">
            5-Hour Rolling Window Simulator
          </h3>
          <p className="text-xs text-[#52525B]">
            Scrub forward in time or send a coding burst to see how rolling capacity replenishes automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-300 bg-white hover:bg-[#F3F2EF] text-xs font-semibold text-[#18181B] cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Left: Circular Hardware Dial */}
        <div className="md:col-span-5 flex flex-col items-center justify-center space-y-3">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-44 h-44 -rotate-90" viewBox="0 0 160 160">
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#F3F2EF"
                strokeWidth="14"
              />
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={usedPct >= 85 ? '#E11D48' : '#6D28D9'}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#52525B]">Available</span>
              <span className="font-display text-3xl font-extrabold text-[#18181B] tabular-nums">
                {remainingPct}%
              </span>
              <span className="font-mono text-[11px] text-[#6D28D9] font-semibold">
                {usedPct}% used
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddBurst}
            disabled={usedPct >= 95}
            className="ax-pill-accent px-4 py-2 text-xs disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Send Coding Burst (+15%)</span>
          </button>
        </div>

        {/* Right: Time Scrubber & Active Window Ledger */}
        <div className="md:col-span-7 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#18181B]">Elapsed Time</span>
              <span className="font-mono font-bold text-[#6D28D9] bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-0.5 rounded-full">
                {formatTime(elapsedMinutes)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={480}
              step={15}
              value={elapsedMinutes}
              onChange={(e) => setElapsedMinutes(Number(e.target.value))}
              className="w-full accent-[#6D28D9] cursor-pointer"
              aria-label="Scrub elapsed time in minutes"
            />
            <div className="flex justify-between text-[10px] font-mono text-[#52525B]">
              <span>0h (Start)</span>
              <span>+2h</span>
              <span>+5h (First burst expires)</span>
              <span>+8h</span>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-[#FAF9F7] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#52525B]">
              <span>ACTIVE BURSTS IN 5H WINDOW ({activeBursts.length})</span>
              <span>
                {nextReplenishMinutes !== null
                  ? `Next unlock in ${Math.floor(nextReplenishMinutes / 60)}h ${nextReplenishMinutes % 60}m`
                  : 'Window 100% clear'}
              </span>
            </div>
            {activeBursts.length === 0 ? (
              <p className="text-xs text-emerald-700 font-medium py-1">
                All earlier bursts are older than 5 hours — 100% capacity is available again.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {activeBursts.map((b) => {
                  const expiresIn = b.atMinute + windowMinutes - elapsedMinutes;
                  return (
                    <span
                      key={b.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-zinc-300 text-[11px] font-mono text-[#18181B]"
                    >
                      <span className="font-bold text-[#6D28D9]">{b.pct}%</span>
                      <span>{b.label}</span>
                      <span className="text-zinc-400">({Math.floor(expiresIn / 60)}h{expiresIn % 60}m)</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RollingWindowDial;
