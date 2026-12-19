import { motion } from "framer-motion";
import type { OverviewData } from "../../lib/overview";

export interface KpiStripProps {
  data: OverviewData;
}

const cardVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.97 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: i * 0.07,
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
};

export function KpiStrip({ data }: KpiStripProps) {
  const volumeDecimals = data.ringFlowUnit === "L" ? 1 : 2;
  const formattedVolume = `₹${data.ringFlowValue.toFixed(volumeDecimals)}${data.ringFlowUnit}`;

  const cards = [
    {
      label: "ACCOUNTS MONITORED",
      value: data.accountCount.toLocaleString("en-IN"),
      caption: "accounts in the run",
      accent: "border-teal-400/30 shadow-[0_0_28px_rgba(45,212,191,0.10)] hover:border-teal-300/55",
      glow: "from-teal-400/15 via-transparent to-transparent",
      visual: (
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" fill="none">
          <defs>
            <linearGradient id="kpi-teal-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M2,28 C12,26 16,12 26,18 C36,24 44,6 62,8 L62,36 L2,36 Z"
            fill="url(#kpi-teal-grad)"
          />
          <motion.path
            d="M2,28 C12,26 16,12 26,18 C36,24 44,6 62,8"
            stroke="#5eead4"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          />
        </svg>
      ),
    },
    {
      label: "TRANSACTIONS",
      value: data.transactionCount.toLocaleString("en-IN"),
      caption: "ledger entries in the window",
      accent: "border-cyan-400/30 shadow-[0_0_28px_rgba(34,211,238,0.10)] hover:border-cyan-300/55",
      glow: "from-cyan-400/15 via-transparent to-transparent",
      visual: (
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" fill="none">
          <motion.path
            d="M2,18 L18,18 L24,8 L30,28 L36,4 L42,24 L47,18 L62,18"
            stroke="#67e8f9"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            style={{ filter: "drop-shadow(0 0 5px rgba(34,211,238,0.75))" }}
          />
        </svg>
      ),
    },
    {
      label: "ACCOUNTS FLAGGED",
      value: data.flaggedCount.toLocaleString("en-IN"),
      caption: `— ${data.flaggedSharePct.toFixed(1)}% of accounts`,
      accent: "border-rose-400/35 shadow-[0_0_28px_rgba(244,63,94,0.12)] hover:border-rose-300/60",
      glow: "from-rose-500/15 via-transparent to-transparent",
      visual: (
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
          <motion.span
            className="absolute inset-0 rounded-full border border-rose-400/35"
            animate={{ scale: [1, 1.18, 1], opacity: [0.45, 0.12, 0.45] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-rose-400/40 bg-rose-500/10">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-rose-400" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 3.5L21 19.5H3L12 3.5Z" strokeLinejoin="round" />
              <line x1="12" y1="9.5" x2="12" y2="14" strokeLinecap="round" />
              <circle cx="12" cy="17" r="0.6" fill="currentColor" />
            </svg>
          </div>
        </div>
      ),
    },
    {
      label: "RINGS DETECTED",
      value: data.ringCount.toLocaleString("en-IN"),
      caption: "clusters at medium or high",
      accent: "border-indigo-400/30 shadow-[0_0_28px_rgba(129,140,248,0.12)] hover:border-indigo-300/55",
      glow: "from-indigo-400/15 via-transparent to-transparent",
      visual: (
        <svg viewBox="0 0 44 44" className="h-11 w-11 shrink-0" fill="none">
          <motion.g
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
            style={{ originX: "22px", originY: "22px" }}
          >
            <ellipse cx="22" cy="22" rx="18" ry="8" stroke="#60a5fa" strokeWidth="1.3" strokeOpacity="0.8" />
            <ellipse
              cx="22"
              cy="22"
              rx="18"
              ry="8"
              transform="rotate(60 22 22)"
              stroke="#a78bfa"
              strokeWidth="1.3"
              strokeOpacity="0.7"
            />
            <ellipse
              cx="22"
              cy="22"
              rx="18"
              ry="8"
              transform="rotate(-60 22 22)"
              stroke="#38bdf8"
              strokeWidth="1.3"
              strokeOpacity="0.7"
            />
          </motion.g>
          <circle cx="22" cy="22" r="2.6" fill="#93c5fd" />
        </svg>
      ),
    },
    {
      label: "VOLUME IN RINGS",
      value: formattedVolume,
      caption: "internal flow across flagged rings",
      accent: "border-amber-400/35 shadow-[0_0_28px_rgba(251,191,36,0.12)] hover:border-amber-300/60",
      glow: "from-amber-400/15 via-transparent to-transparent",
      visual: (
        <svg viewBox="0 0 56 36" className="h-9 w-14 shrink-0" fill="none">
          <motion.path
            d="M4,28 C14,26 18,16 28,17 C36,18 42,10 50,8"
            stroke="#fbbf24"
            strokeWidth="2.2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
            style={{ filter: "drop-shadow(0 0 6px rgba(251,191,36,0.7))" }}
          />
          <motion.path
            d="M43,7 L51,8 L48,15"
            stroke="#fde047"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9, duration: 0.3 }}
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-2 items-stretch gap-4 xl:grid-cols-5">
      {cards.map((card, i) => (
        <motion.div
          key={card.label}
          custom={i}
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          whileHover={{ y: -3, transition: { duration: 0.2 } }}
          className={`relative overflow-hidden rounded-2xl border bg-[#0b1320]/75 p-4 backdrop-blur-xl transition-colors duration-300 ${card.accent} ${
            i === 0 ? "col-span-2 xl:col-span-1" : ""
          }`}
        >
          <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.glow} opacity-80`} />
          <div className="relative flex h-full flex-col justify-between gap-3">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted">
              {card.label}
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-2xl font-semibold tracking-tight text-white tabular-nums md:text-[26px]">
                {card.value}
              </span>
              {card.visual}
            </div>
            <span className="text-[11px] leading-snug text-ink-muted">{card.caption}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}