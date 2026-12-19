import type { ReactNode } from 'react';

export interface SectionHeaderProps {
  title: string;
  eyebrow?: string;
  description?: string;
  action?: ReactNode;
}

export function SectionHeader({ title, eyebrow, description, action }: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-mono text-xs uppercase tracking-widest text-cyan">{eyebrow}</p>
        )}
        <h2 className="mt-1 font-heading text-2xl font-semibold text-ink md:text-3xl">{title}</h2>
        {description && <p className="mt-2 max-w-2xl text-sm text-ink-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
