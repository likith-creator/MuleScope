import { motion } from "framer-motion";
import type { OverviewData } from "../../lib/overview";

export interface FlaggedByBankProps {
  data: OverviewData;
}

export function FlaggedByBank({ data }: FlaggedByBankProps) {
  const totals = data.bankFlags.map((bank) => bank.high + bank.medium);
  const maxTotal = Math.max(1, ...totals);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09121e]/80 p-5 backdrop-blur-xl shadow-[0_12px_48px_rgba(0,0,0,0.45)]"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle at 80% 10%, rgba(251,146,60,0.18), transparent 45%)",
        }}
      />

      <h2 className="relative font-display text-xl text-ink">Flagged accounts by bank</h2>

      <ul className="relative mt-5 flex flex-col gap-4">
        {data.bankFlags.map((bank, index) => {
          const total = totals[index] ?? 0;
          const trackPercent = total === 0 ? 0 : Math.max(6, (total / maxTotal) * 100);
          const label = total === 0 ? "0 flagged" : `${bank.high} high · ${bank.medium} medium`;

          return (
            <motion.li
              key={bank.bankId}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + index * 0.06, duration: 0.4 }}
              className="flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: bank.bankColor,
                      boxShadow: `0 0 8px ${bank.bankColor}`,
                    }}
                  />
                  <span className="text-sm font-medium text-ink">{bank.bankName}</span>
                </div>
              </div>

              <div className="relative h-2 w-full rounded-full bg-white/[0.07]">
                {total > 0 && (
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: `${trackPercent}%` }}
                    transition={{
                      duration: 0.85,
                      delay: 0.25 + index * 0.07,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="relative h-2 rounded-full"
                    style={{
                      background:
                        "linear-gradient(90deg, #ff4d4d 0%, #fb923c 55%, #fbbf24 100%)",
                      boxShadow: "0 0 12px rgba(251,146,60,0.45)",
                    }}
                  >
                    {/* Glowing end orb */}
                    <span
                      className="absolute -right-1 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border border-amber-200 bg-amber-400"
                      style={{ boxShadow: "0 0 10px rgba(251,191,36,0.9)" }}
                    />
                  </motion.div>
                )}
              </div>

              <span className="font-mono text-[11px] text-ink-muted">{label}</span>
            </motion.li>
          );
        })}
      </ul>
    </motion.div>
  );
}