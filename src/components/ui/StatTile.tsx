import { useEffect, useState, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { formatCount } from '../../lib/format';
import type { StatDelta } from '../../types';
import { GlassCard } from './GlassCard';

export interface StatTileProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  delta?: { value: string; direction: StatDelta };
  sparkline?: ReactNode;
  icon?: ReactNode;
  /** Static muted line shown inside the tile, below the number. */
  caption?: string;
  className?: string;
}

const COUNT_UP_MS = 1200;

const DELTA_STYLES: Record<StatDelta, string> = {
  up: 'text-accent',
  down: 'text-risk-high',
  neutral: 'text-ink-muted',
};

const DELTA_ICONS: Record<StatDelta, LucideIcon> = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  neutral: Minus,
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function StatTile({
  label,
  value,
  prefix,
  suffix,
  decimals = 0,
  delta,
  sparkline,
  icon,
  caption,
  className,
}: StatTileProps) {
  const [reduced] = useState(prefersReducedMotion);
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    if (reduced) return;

    let frame = 0;
    let start: number | null = null;

    const step = (timestamp: number) => {
      if (start === null) start = timestamp;
      const progress = Math.min(1, (timestamp - start) / COUNT_UP_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimated(progress >= 1 ? value : value * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  const current = reduced ? value : animated;
  const formatted = formatCount(current, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const DeltaIcon = delta ? DELTA_ICONS[delta.direction] : null;

  return (
    <GlassCard hover className={cn('relative flex h-full min-h-[150px] flex-col overflow-hidden bg-surface', className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">{label}</p>
          <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-ink">
            {prefix}
            {formatted}
            {suffix}
          </p>
        </div>
        {icon && (
          <div className="shrink-0 text-ink-muted" aria-hidden="true">
            {icon}
          </div>
        )}
      </div>
      {(delta && DeltaIcon) || caption ? (
        <div className="mt-auto pt-3">
          {delta && DeltaIcon && (
            <div
              className={cn(
                'flex items-center gap-1 text-xs font-medium leading-4',
                DELTA_STYLES[delta.direction],
              )}
            >
              <DeltaIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{delta.value}</span>
            </div>
          )}
          {caption ? <p className="text-xs leading-4 text-ink-muted">{caption}</p> : null}
        </div>
      ) : null}
      {sparkline && <div className="mt-4 h-12">{sparkline}</div>}
    </GlassCard>
  );
}
