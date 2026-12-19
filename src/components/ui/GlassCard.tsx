import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  /** Lifts the card and adds a cyan glow border on hover. */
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
      className={cn('glass rounded-card', hover && 'glass-hover', padded && 'p-6', className)}
      {...rest}
    >
      {children}
    </div>
  );
}
