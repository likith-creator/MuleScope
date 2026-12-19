export interface ThresholdSliderProps {
  threshold: number;
  onChange: (value: number) => void;
  flaggedCount: number;
  totalCount: number;
}

export function ThresholdSlider({
  threshold,
  onChange,
  flaggedCount,
  totalCount,
}: ThresholdSliderProps) {
  const pct = ((threshold - 10) / (95 - 10)) * 100;

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#08121f]/85 p-5 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg text-white">Risk score threshold</h3>
          <p className="text-xs text-ink-muted">
            Drag to simulate precision/recall trade-offs without re-running the detector
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs text-ink-muted">
              {`${flaggedCount} / ${totalCount} flagged`}
            </span>
            <span className="rounded-xl border border-[#c4f135]/45 bg-[#c4f135]/10 px-3 py-1 font-mono text-lg font-bold text-[#c4f135] tabular-nums shadow-[0_0_16px_rgba(196,241,53,0.22)]">
              {threshold}
            </span>
          </div>

          {/* Mini decaying curve sparkline showing current cutoff */}
          <svg viewBox="0 0 110 26" className="h-6 w-28" fill="none">
            <path
              d="M2 22 C18 22, 34 20, 48 16 C64 11, 78 6, 108 3"
              stroke="rgba(148,163,184,0.35)"
              strokeWidth="1.5"
            />
            <path
              d="M2 22 C18 22, 34 20, 48 16 C64 11, 78 6, 108 3"
              stroke="#c4f135"
              strokeWidth="2"
              strokeDasharray={`${Math.max(8, pct)} 120`}
              strokeLinecap="round"
            />
            <line
              x1={Math.max(4, Math.min(106, (pct / 100) * 108))}
              y1={2}
              x2={Math.max(4, Math.min(106, (pct / 100) * 108))}
              y2={24}
              stroke="#c4f135"
              strokeWidth="1.2"
              strokeDasharray="2 2"
            />
          </svg>
        </div>
      </div>

      {/* Custom glowing range slider */}
      <div className="relative mt-4">
        <div className="relative h-2 w-full rounded-full bg-white/[0.1]">
          <div
            className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-[#06b6d4] via-[#2dd4bf] to-[#c4f135] shadow-[0_0_12px_rgba(196,241,53,0.5)]"
            style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
          />
          <input
            type="range"
            min={10}
            max={95}
            step={1}
            value={threshold}
            aria-label="Risk score threshold"
            onChange={(e) => onChange(Number(e.target.value))}
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent accent-[#c4f135]"
          />
        </div>

        <div className="mt-2.5 flex justify-between font-mono text-[10px] text-ink-muted">
          <span>10 (High recall)</span>
          <span className="text-[#c4f135]/90">50 (Balanced)</span>
          <span>95 (High precision)</span>
        </div>
      </div>

      {/* Preset pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        {[
          { label: 'Strict (75)', value: 75 },
          { label: 'Balanced (50)', value: 50 },
          { label: 'Sensitive (30)', value: 30 },
        ].map((preset) => (
          <button
            key={preset.value}
            type="button"
            onClick={() => onChange(preset.value)}
            className={`rounded-full border px-3.5 py-1 font-mono text-[11px] transition-all ${
              threshold === preset.value
                ? 'border-[#c4f135]/70 bg-[#c4f135] font-semibold text-[#070b11] shadow-[0_0_16px_rgba(196,241,53,0.4)]'
                : 'border-white/[0.1] bg-white/[0.03] text-ink-muted hover:border-white/[0.2] hover:text-white'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}