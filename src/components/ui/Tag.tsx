import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type TagTone = 'neutral' | 'cyan' | 'violet' | 'amber' | 'high';

export interface TagProps {
  tone?: TagTone;
  children: ReactNode;
  className?: string;
}

const TONE_STYLES: Record<TagTone, string> = {
  neutral: 'border-white/10 bg-white/5 text-ink-muted',
  cyan: 'border-cyan/30 bg-cyan/10 text-cyan',
  violet: 'border-violet/30 bg-violet/10 text-violet',
  amber: 'border-amber/30 bg-amber/10 text-amber',
  high: 'border-risk-high/30 bg-risk-high/10 text-risk-high',
};

export function Tag({ tone = 'neutral', children, className }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-pill border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide',
        TONE_STYLES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
