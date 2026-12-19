import { motion } from 'framer-motion';
import { ArrowDownLeft, ArrowUpRight, Repeat } from 'lucide-react';
import { formatCount } from '../../lib/format';

export interface FlowEntry {
  id: string;
  direction: 'in' | 'out';
  counterpartyId: string;
  counterpartyBank: string;
  amount: number;
  timestamp: string;
  crossBank: boolean;
}

export interface FundFlowTraceProps {
  entries: FlowEntry[];
}

function formatAmount(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  }
  return `₹${formatCount(Math.round(amount))}`;
}

export function FundFlowTrace({ entries }: FundFlowTraceProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09121e]/85 p-5 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
        <div>
          <h3 className="font-display text-lg text-white">Fund-flow trace</h3>
          <p className="text-xs text-ink-muted">
            Most recent inbound and outbound ledger hops for this account
          </p>
        </div>
        <span className="rounded-full border border-emerald-400/25 bg-emerald-500/[0.08] px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
          {`${entries.length} hops`}
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="py-8 text-center text-xs text-ink-muted">
          No ledger transactions found for this account in the current window.
        </p>
      ) : (
        <div className="relative mt-4 space-y-2.5">
          {/* Vertical timeline rail */}
          <div className="pointer-events-none absolute bottom-3 left-[17px] top-3 w-px bg-gradient-to-b from-cyan-400/40 via-white/10 to-transparent" />

          {entries.map((tx, idx) => {
            const isOut = tx.direction === 'out';
            return (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.035, 0.35), duration: 0.3 }}
                className="relative flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition-colors hover:border-white/[0.14] hover:bg-white/[0.04]"
              >
                {/* Node icon */}
                <div
                  className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                    isOut
                      ? 'border-rose-400/40 bg-rose-500/10 text-rose-300'
                      : 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {isOut ? (
                    <ArrowUpRight className="h-4 w-4" />
                  ) : (
                    <ArrowDownLeft className="h-4 w-4" />
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-white">
                      {isOut ? `To ${tx.counterpartyId}` : `From ${tx.counterpartyId}`}
                    </span>
                    {tx.crossBank && (
                      <span className="inline-flex items-center gap-1 rounded border border-cyan-400/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                        <Repeat className="h-2.5 w-2.5" />
                        cross-bank
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                    <span>{tx.counterpartyBank}</span>
                    <span>·</span>
                    <span className="font-mono">{tx.timestamp}</span>
                  </div>
                </div>

                {/* Amount */}
                <div
                  className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${
                    isOut ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  {`${isOut ? '−' : '+'}${formatAmount(tx.amount)}`}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}