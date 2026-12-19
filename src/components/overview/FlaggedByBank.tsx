import { GlassCard } from "../ui";
import type { OverviewData } from "../../lib/overview";

export interface FlaggedByBankProps {
  data: OverviewData;
}

const HIGH_FILL = "#FF4D4D";
const MEDIUM_FILL = "#FFB020";

export function FlaggedByBank({ data }: FlaggedByBankProps) {
  const totals = data.bankFlags.map((bank) => bank.high + bank.medium);
  const maxTotal = Math.max(1, ...totals);

  return (
    <GlassCard>
      <h2 className="font-display text-xl text-ink">Flagged accounts by bank</h2>
      <ul className="mt-4 flex flex-col gap-4">
        {data.bankFlags.map((bank, index) => {
          const total = totals[index] ?? 0;
          const trackPercent = (total / maxTotal) * 100;
          const highShare = total > 0 ? (bank.high / total) * 100 : 0;
          const mediumShare = total > 0 ? (bank.medium / total) * 100 : 0;
          const label = total === 0 ? "0 flagged" : `${bank.high} high · ${bank.medium} medium`;

          return (
            <li key={bank.bankId} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: bank.bankColor }}
                />
                <span className="text-sm text-ink">{bank.bankName}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-line">
                <div
                  className="flex h-2 overflow-hidden rounded-full"
                  style={{ width: `${trackPercent}%` }}
                >
                  {total > 0 && (
                    <>
                      <div style={{ width: `${highShare}%`, background: HIGH_FILL }} />
                      <div style={{ width: `${mediumShare}%`, background: MEDIUM_FILL }} />
                    </>
                  )}
                </div>
              </div>
              <span className="font-mono text-xs text-ink-muted">{label}</span>
            </li>
          );
        })}
      </ul>
    </GlassCard>
  );
}
