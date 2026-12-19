import type { RiskLevel } from '../../types';
import { cn } from '../../lib/cn';

export interface RiskBadgeProps {
  level: RiskLevel;
  label?: string;
  className?: string;
}

const DEFAULT_LABELS: Record<RiskLevel, string> = {
  low: 'Low risk',
  medium: 'Medium risk',
  high: 'High risk',
};

const LEVEL_STYLES: Record<RiskLevel, { wrap: string; dot: string }> = {
  low: {
    wrap: 'border-cyan/30 bg-cyan/10 text-cyan',
    dot: 'bg-cyan shadow-glow-cyan',
  },
  medium: {
    wrap: 'border-amber/30 bg-amber/10 text-amber',
    dot: 'bg-amber shadow-glow-amber',
  },
  high: {
    wrap: 'border-risk-high/30 bg-risk-high/10 text-risk-high',
    dot: 'bg-risk-high shadow-glow-high',
  },
};

export function RiskBadge({ level, label, className }: RiskBadgeProps) {
  const styles = LEVEL_STYLES[level];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-pill border px-2.5 py-1 text-xs font-medium',
        styles.wrap,
        className,
      )}
    >
      <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', styles.dot)} />
      <span>{label ?? DEFAULT_LABELS[level]}</span>
    </span>
  );
}
