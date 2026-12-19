import { useState } from "react";
import { motion } from "framer-motion";
import { thresholdPositions } from "../../lib/overview";
import type { OverviewData } from "../../lib/overview";

export interface ScoreDistributionProps {
  data: OverviewData;
}

interface BarColorSet {
  front: string;
  top: string;
  side: string;
  border: string;
  glow: string;
  text: string;
}

function getBarPalette(from: number, high: number, medium: number): BarColorSet {
  if (from >= high) {
    return {
      front: "linear-gradient(180deg, rgba(255,95,85,0.88) 0%, rgba(190,38,48,0.68) 100%)",
      top: "rgba(255,155,135,0.92)",
      side: "linear-gradient(180deg, rgba(165,30,42,0.85) 0%, rgba(95,18,28,0.72) 100%)",
      border: "rgba(255,130,120,0.6)",
      glow: "0 0 22px rgba(255,77,77,0.45)",
      text: "#ff8c82",
    };
  }
  if (from >= medium) {
    return {
      front: "linear-gradient(180deg, rgba(129,140,248,0.72) 0%, rgba(79,70,229,0.52) 100%)",
      top: "rgba(165,180,252,0.8)",
      side: "linear-gradient(180deg, rgba(67,56,202,0.75) 0%, rgba(49,46,129,0.6) 100%)",
      border: "rgba(165,180,252,0.48)",
      glow: "0 0 16px rgba(129,140,248,0.28)",
      text: "#c7d2fe",
    };
  }
  return {
    front: "linear-gradient(180deg, rgba(56,189,248,0.78) 0%, rgba(14,116,144,0.45) 100%)",
    top: "rgba(125,211,252,0.88)",
    side: "linear-gradient(180deg, rgba(14,116,144,0.72) 0%, rgba(8,51,68,0.6) 100%)",
    border: "rgba(125,211,252,0.52)",
    glow: "0 0 18px rgba(56,189,248,0.32)",
    text: "#bae6fd",
  };
}

export function ScoreDistribution({ data }: ScoreDistributionProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const buckets = data.scoreBuckets;
  const maxSqrt = Math.max(1, ...buckets.map((b) => Math.sqrt(b.count)));
  const mediumPos = thresholdPositions.medium;
  const highPos = thresholdPositions.high;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070f1a]/85 p-5 backdrop-blur-xl shadow-[0_12px_48px_rgba(0,0,0,0.45)]"
    >
      {/* Ambient grid + cyan/coral floor glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "radial-gradient(circle at 22% 72%, rgba(34,211,238,0.16), transparent 45%), radial-gradient(circle at 82% 65%, rgba(255,77,77,0.16), transparent 42%)",
        }}
      />

      <div className="relative flex items-center justify-between">
        <h2 className="font-display text-xl text-ink">Risk score distribution</h2>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span className="rounded border border-cyan-400/35 bg-cyan-500/10 px-2 py-0.5 text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.2)]">
            {`medium ${mediumPos}`}
          </span>
          <span className="rounded border border-rose-400/35 bg-rose-500/10 px-2 py-0.5 text-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.2)]">
            {`high ${highPos}`}
          </span>
        </div>
      </div>

      {/* 3D isometric bar stage */}
      <div className="relative mt-6 h-64 w-full select-none">
        {/* Perspective grid floor */}
        <div
          className="pointer-events-none absolute bottom-6 left-0 right-0 h-20 opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.22) 1px, transparent 1px)",
            backgroundSize: "38px 18px",
            transform: "perspective(360px) rotateX(62deg)",
            transformOrigin: "bottom center",
          }}
        />

        {/* Glowing threshold beams */}
        {[
          { label: "medium", value: mediumPos, color: "rgba(34,211,238,0.65)", glow: "0 0 14px rgba(34,211,238,0.85)" },
          { label: "high", value: highPos, color: "rgba(255,77,77,0.7)", glow: "0 0 14px rgba(255,77,77,0.85)" },
        ].map((line) => (
          <div
            key={line.label}
            className="pointer-events-none absolute bottom-9 top-2 z-10"
            style={{ left: `${line.value}%` }}
          >
            <div
              className="h-full w-[1.5px]"
              style={{ background: line.color, boxShadow: line.glow }}
            />
          </div>
        ))}

        {/* Bars */}
        <div className="relative z-20 flex h-full items-end justify-between gap-2 px-1 pb-9 pt-6 sm:gap-3 sm:px-3">
          {buckets.map((bucket, idx) => {
            const sqrtVal = Math.sqrt(bucket.count);
            const heightPct = bucket.count === 0 ? 2 : Math.max(8, (sqrtVal / maxSqrt) * 100);
            const palette = getBarPalette(bucket.from, highPos, mediumPos);
            const isHovered = hoveredIndex === idx;

            return (
              <div
                key={`${bucket.from}-${bucket.to}`}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="group relative flex h-full flex-1 flex-col items-center justify-end"
              >
                {/* Hover tooltip */}
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="pointer-events-none absolute -top-3 z-30 whitespace-nowrap rounded-lg border border-white/10 bg-[#0d1624]/95 px-2.5 py-1.5 font-mono text-[11px] text-ink shadow-xl backdrop-blur-md"
                  >
                    <div className="font-semibold text-white">{`${bucket.from}-${bucket.to}`}</div>
                    <div className="text-ink-muted">
                      {`low ${bucket.byLevel.low} · med ${bucket.byLevel.medium} · high ${bucket.byLevel.high}`}
                    </div>
                  </motion.div>
                )}

                {/* Count label above bar */}
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.35 + idx * 0.04 }}
                  className="mb-1.5 font-mono text-[11px] font-medium tabular-nums"
                  style={{ color: palette.text }}
                >
                  {bucket.count}
                </motion.span>

                {/* 3D Isometric Glass Prism */}
                <motion.div
                  initial={{ height: "0%" }}
                  animate={{ height: `${heightPct * 0.78}%` }}
                  transition={{
                    duration: 0.75,
                    delay: 0.1 + idx * 0.055,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative w-full max-w-[42px] cursor-pointer transition-transform duration-200 group-hover:-translate-y-1"
                  style={{ boxShadow: palette.glow }}
                >
                  {/* Top face */}
                  <div
                    className="absolute -top-[7px] left-[3px] right-[-3px] h-[7px] origin-bottom"
                    style={{
                      background: palette.top,
                      transform: "skewX(-38deg)",
                      borderTop: `1px solid ${palette.border}`,
                      borderLeft: `1px solid ${palette.border}`,
                    }}
                  />
                  {/* Front face */}
                  <div
                    className="relative h-full w-full overflow-hidden rounded-b-[2px]"
                    style={{
                      background: palette.front,
                      border: `1px solid ${palette.border}`,
                      backdropFilter: "blur(6px)",
                    }}
                  >
                    <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/25 to-transparent" />
                  </div>
                  {/* Right side face */}
                  <div
                    className="absolute -right-[6px] bottom-[3px] top-[-3px] w-[6px] origin-left"
                    style={{
                      background: palette.side,
                      transform: "skewY(-52deg)",
                      borderRight: `1px solid ${palette.border}`,
                    }}
                  />
                </motion.div>

                {/* X-axis label */}
                <span className="absolute -bottom-7 font-mono text-[10px] text-ink-muted">
                  {`${bucket.from}-${bucket.to}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom caption + animated waveform */}
      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-3">
        <div>
          <p className="text-sm text-ink">Most accounts are benign; the flagged tail is small.</p>
          <p className="font-mono text-[11px] text-ink-muted">square-root scale</p>
        </div>

        <svg viewBox="0 0 180 28" className="h-7 w-40 opacity-80" fill="none">
          {[10, 22, 34, 46, 58, 70, 82, 94, 106, 118, 130, 142, 154, 166].map((x, i) => {
            const amp = i % 3 === 0 ? 11 : i % 2 === 0 ? 6 : 8;
            return (
              <motion.line
                key={x}
                x1={x}
                x2={x}
                y1={14 - amp}
                y2={14 + amp}
                stroke="#38bdf8"
                strokeWidth="2"
                strokeLinecap="round"
                animate={{ y1: [14 - amp, 14 - 3, 14 - amp], y2: [14 + amp, 14 + 3, 14 + amp] }}
                transition={{
                  duration: 1.8,
                  delay: i * 0.08,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            );
          })}
        </svg>
      </div>
    </motion.div>
  );
}