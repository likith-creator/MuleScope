import { motion } from 'framer-motion';

export interface MetricsHeroRowProps {
  precision: number;
  recall: number;
  f1: number;
  fpr: number;
}

function pct(val: number): string {
  return `${(val * 100).toFixed(1)}%`;
}

export function MetricsHeroRow({ precision, recall, f1, fpr }: MetricsHeroRowProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. PRECISION — Radar sweep reticle */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#08121f]/85 p-4 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
      >
        <div className="min-w-0">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
            PRECISION
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {pct(precision)}
          </div>
          <p className="mt-1 truncate text-[11px] text-ink-muted">
            Flagged accounts that are true mules
          </p>
        </div>

        <svg viewBox="0 0 56 56" className="h-12 w-12 shrink-0">
          <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(45,212,191,0.22)" strokeWidth="1.2" />
          <circle cx="28" cy="28" r="14" fill="none" stroke="rgba(45,212,191,0.18)" strokeWidth="1" />
          <line x1="28" y1="6" x2="28" y2="50" stroke="rgba(45,212,191,0.14)" strokeWidth="1" />
          <line x1="6" y1="28" x2="50" y2="28" stroke="rgba(45,212,191,0.14)" strokeWidth="1" />
          <motion.g
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            style={{ originX: '28px', originY: '28px' }}
          >
            <path d="M28 28 L28 6 A22 22 0 0 1 46 16 Z" fill="rgba(45,212,191,0.28)" />
            <line x1="28" y1="28" x2="28" y2="6" stroke="#2dd4bf" strokeWidth="1.6" />
          </motion.g>
        </svg>
      </motion.div>

      {/* 2. RECALL — Concentric target grid */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.3 }}
        className="relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#08121f]/85 p-4 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
      >
        <div className="min-w-0">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
            RECALL
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {pct(recall)}
          </div>
          <p className="mt-1 truncate text-[11px] text-ink-muted">
            True mules caught by the detector
          </p>
        </div>

        <svg viewBox="0 0 56 56" className="h-12 w-12 shrink-0">
          <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(148,163,184,0.25)" strokeWidth="1" />
          <circle cx="28" cy="28" r="15" fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="1" />
          <circle cx="28" cy="28" r="8" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
          <line x1="28" y1="4" x2="28" y2="52" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
          <line x1="4" y1="28" x2="52" y2="28" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
          <motion.circle
            cx="28"
            cy="28"
            r="3"
            fill="#38bdf8"
            animate={{ opacity: [0.4, 1, 0.4], scale: [0.85, 1.3, 0.85] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ originX: '28px', originY: '28px' }}
          />
        </svg>
      </motion.div>

      {/* 3. F1 SCORE — Concentric radial ring */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.3 }}
        className="relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#08121f]/85 p-4 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
      >
        <div className="min-w-0">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
            F1 SCORE
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {pct(f1)}
          </div>
          <p className="mt-1 truncate text-[11px] text-ink-muted">
            Harmonic mean of precision & recall
          </p>
        </div>

        <svg viewBox="0 0 56 56" className="h-12 w-12 shrink-0">
          <circle cx="28" cy="28" r="20" fill="none" stroke="rgba(52,211,153,0.16)" strokeWidth="6" />
          <circle cx="28" cy="28" r="14" fill="none" stroke="rgba(56,189,248,0.16)" strokeWidth="2" />
          <motion.circle
            cx="28"
            cy="28"
            r="20"
            fill="none"
            stroke="#34d399"
            strokeWidth="4"
            strokeLinecap="round"
            transform="rotate(-90 28 28)"
            initial={{ strokeDasharray: '0 126' }}
            animate={{ strokeDasharray: `${Math.max(6, f1 * 126)} 126` }}
            transition={{ duration: 0.6 }}
          />
        </svg>
      </motion.div>

      {/* 4. FALSE POSITIVE RATE — Glowing amber/coral alert card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.3 }}
        className="relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-amber-400/50 bg-gradient-to-br from-amber-500/[0.16] via-[#0c1218] to-[#08121f]/90 p-4 backdrop-blur-xl shadow-[0_0_28px_rgba(245,158,11,0.2)]"
      >
        <div className="min-w-0">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-amber-200/80">
            FALSE POSITIVE RATE
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-400 tabular-nums">
            {pct(fpr)}
          </div>
          <p className="mt-1 truncate text-[11px] text-ink-muted">
            Legitimate accounts incorrectly flagged
          </p>
        </div>

        <svg viewBox="0 0 56 56" className="h-12 w-12 shrink-0">
          <circle cx="28" cy="28" r="20" fill="none" stroke="rgba(245,158,11,0.2)" strokeWidth="5" />
          <motion.circle
            cx="28"
            cy="28"
            r="20"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="5"
            strokeLinecap="round"
            transform="rotate(-90 28 28)"
            initial={{ strokeDasharray: '0 126' }}
            animate={{ strokeDasharray: `${Math.max(10, fpr * 126 * 8)} 126` }}
            transition={{ duration: 0.6 }}
          />
        </svg>
      </motion.div>
    </div>
  );
}