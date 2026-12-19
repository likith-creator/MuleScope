import type { LucideIcon } from 'lucide-react';

export interface EmptyStateProps {
  icon: LucideIcon;
  headline: string;
  description: string;
}

export function EmptyState({ icon: Icon, headline, description }: EmptyStateProps) {
  return (
    <section className="flex flex-col items-center justify-center gap-8 px-6 py-20 text-center">
      <div className="relative">
        <div
          className="absolute inset-0 rounded-full bg-cyan/20 blur-2xl"
          aria-hidden="true"
        />
        <div className="glass relative flex h-24 w-24 items-center justify-center rounded-full shadow-glow-cyan">
          <Icon className="h-10 w-10 text-cyan" strokeWidth={1.5} aria-hidden="true" />
        </div>
      </div>
      <div className="max-w-md space-y-3">
        <h3 className="font-heading text-xl font-semibold text-ink md:text-2xl">{headline}</h3>
        <p className="text-sm leading-relaxed text-ink-muted">{description}</p>
      </div>
    </section>
  );
}
