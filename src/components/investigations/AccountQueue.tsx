import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, ShieldAlert } from 'lucide-react';
import { RiskBadge } from '../ui';
import { formatCount } from '../../lib/format';
import { cn } from '../../lib/cn';
import type { RiskResult } from '../../types/detection';

export interface QueueItem {
  id: string;
  bankName: string;
  bankColor: string;
  score: number;
  level: RiskResult['level'];
  clusterId: string | null;
  reasonCount: number;
  isProtected: boolean;
}

export interface AccountQueueProps {
  items: QueueItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

type QueueFilter = 'all' | 'high' | 'medium';

export function AccountQueue({ items, selectedId, onSelect }: AccountQueueProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<QueueFilter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'all' && item.level !== filter) return false;
      if (q.length > 0) {
        const matchId = item.id.toLowerCase().includes(q);
        const matchBank = item.bankName.toLowerCase().includes(q);
        const matchCluster = (item.clusterId ?? '').toLowerCase().includes(q);
        if (!matchId && !matchBank && !matchCluster) return false;
      }
      return true;
    });
  }, [items, query, filter]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09121e]/85 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
      {/* Header + Search + Filter pills */}
      <div className="space-y-3 border-b border-white/[0.07] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
            Flagged Queue
          </span>
          <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-ink">
            {`${filtered.length} / ${items.length}`}
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            aria-label="Filter flagged accounts"
            placeholder="Search ID, bank, ring…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 w-full rounded-xl border border-white/[0.1] bg-[#070b11]/80 pl-8 pr-3 font-mono text-xs text-white placeholder:text-ink-muted focus-visible:border-[#c4f135]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4f135]/35"
          />
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#070b11]/60 p-1">
          {(['all', 'high', 'medium'] as QueueFilter[]).map((opt) => {
            const active = filter === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={cn(
                  'h-7 flex-1 rounded-full text-[11px] font-medium capitalize transition-all duration-200',
                  active
                    ? 'bg-[#c4f135] text-[#070b11] shadow-[0_0_14px_rgba(196,241,53,0.4)]'
                    : 'text-ink-muted hover:text-white',
                )}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable account list */}
      <div className="max-h-[600px] flex-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <ShieldAlert className="h-5 w-5 text-ink-muted" />
            <p className="text-xs text-ink-muted">No accounts match this filter.</p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {filtered.map((item, idx) => {
              const isSelected = item.id === selectedId;
              return (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(idx * 0.02, 0.25), duration: 0.25 }}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className={cn(
                      'w-full rounded-xl border p-3 text-left transition-all duration-200',
                      isSelected
                        ? 'border-[#c4f135]/55 bg-[#c4f135]/[0.07] shadow-[0_0_20px_rgba(196,241,53,0.12)]'
                        : 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.15] hover:bg-white/[0.05]',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-semibold text-white">
                        {item.id}
                      </span>
                      <RiskBadge level={item.level} />
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <span className="flex items-center gap-1.5 truncate">
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.bankColor }}
                        />
                        <span className="truncate">{item.bankName}</span>
                      </span>
                      <span className="font-mono text-white tabular-nums">
                        {formatCount(item.score, { maximumFractionDigits: 1 })}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-ink-muted">
                      <span>{item.clusterId ?? 'Standalone'}</span>
                      <span>{`${item.reasonCount} signals`}</span>
                    </div>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}