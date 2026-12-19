import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  /** Brightens the hairline border on hover. No lift, no glow. */
  hover?: boolean;
  padded?: boolean;
}

export function GlassCard({
  hover = false,
  padded = true,
  className,
  children,
  ...rest
}: GlassCardProps) {
  return (
    <div
      className={cn(
        'rounded-card border border-line bg-surface',
        hover && 'transition-colors duration-200 hover:border-white/15',
        padded && 'p-6',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
