import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type TagTone = 'neutral' | 'accent' | 'medium' | 'high';

export interface TagProps {
  tone?: TagTone;
  children: ReactNode;
  className?: string;
}

const TONE_STYLES: Record<TagTone, string> = {
  neutral: 'border-line bg-transparent text-ink-muted',
  accent: 'border-accent/30 bg-accent/10 text-accent',
  medium: 'border-risk-medium/30 bg-risk-medium/10 text-risk-medium',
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
