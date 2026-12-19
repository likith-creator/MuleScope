import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import type { OverviewData } from "../../lib/overview";

export interface OverviewHeaderProps {
  data: OverviewData;
  onRegenerate: () => void;
}

export function OverviewHeader({ data, onRegenerate }: OverviewHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
    >
      <div className="flex items-center gap-3.5">
        {/* Glowing hex-network emblem */}
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/10 shadow-[0_0_24px_rgba(34,211,238,0.18)]">
          <svg
            viewBox="0 0 36 36"
            className="h-7 w-7 text-cyan-300"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <motion.polygon
              points="18,4 30,11 30,25 18,32 6,25 6,11"
              stroke="rgba(34,211,238,0.55)"
              animate={{ rotate: 360 }}
              transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
              style={{ originX: "18px", originY: "18px" }}
            />
            <line x1="18" y1="4" x2="18" y2="32" stroke="rgba(167,139,250,0.45)" />
            <line x1="6" y1="11" x2="30" y2="25" stroke="rgba(34,211,238,0.45)" />
            <line x1="30" y1="11" x2="6" y2="25" stroke="rgba(34,211,238,0.45)" />
            {[
              [18, 4],
              [30, 11],
              [30, 25],
              [18, 32],
              [6, 25],
              [6, 11],
              [18, 18],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={i === 6 ? 2.4 : 1.7}
                fill={i === 6 ? "#67e8f9" : "#a78bfa"}
                stroke="none"
              />
            ))}
          </svg>
        </div>

        <div>
          <h1 className="font-display text-2xl tracking-tight text-ink md:text-3xl">
            Network posture
          </h1>
          <p className="mt-0.5 text-xs text-ink-muted md:text-sm">
            {`Cross-bank monitoring across ${data.bankCount} banks, last ${data.windowDays} days (synthetic)`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Live runtime pill */}
        <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/[0.06] px-3.5 py-1.5 shadow-[0_0_16px_rgba(16,185,129,0.08)]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="font-mono text-xs text-ink-muted">
            {`detection ran in ${Math.round(data.detectionRuntimeMs)} ms`}
          </span>
        </div>

        {/* Glass regenerate button */}
        <motion.button
          type="button"
          onClick={onRegenerate}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          className="group inline-flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-[#0d1826]/80 px-4 py-1.5 text-xs font-medium text-cyan-200 backdrop-blur-md transition-colors hover:border-cyan-300/60 hover:bg-cyan-500/15 hover:text-white hover:shadow-[0_0_20px_rgba(34,211,238,0.22)]"
        >
          <RefreshCw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-180" />
          Regenerate
        </motion.button>
      </div>
    </motion.div>
  );
}