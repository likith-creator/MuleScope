import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GlassCard, SectionHeader, Tag } from '../ui';
import { formatCount, formatInr } from '../../lib/format';
import type { OverviewData } from '../../lib/overview';

interface ContrastPanelProps {
  legit: OverviewData['contrastLegit'];
  mule: OverviewData['contrastMule'];
}

interface RevealProps {
  index: number;
  children: ReactNode;
  className?: string;
}

function Reveal({ index, children, className }: RevealProps) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.08 }}
    >
      {children}
    </motion.div>
  );
}

interface GrowBarProps {
  ratio: number;
  index: number;
}

function GrowBar({ ratio, index }: GrowBarProps) {
  const reduceMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <div className="h-1.5 rounded-full bg-white/5 text-risk-high" aria-hidden="true">
      <div className="h-full overflow-hidden rounded-full" style={{ width: `${clamped * 100}%` }}>
        {reduceMotion ? (
          <div className="h-full w-full bg-current" />
        ) : (
          <motion.div
            className="h-full w-full origin-left bg-current"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.08 }}
          />
        )}
      </div>
    </div>
  );
}

export function ContrastPanel({ legit, mule }: ContrastPanelProps) {
  const maxWeight = mule ? Math.max(1, ...mule.reasons.map((r) => r.weight)) : 1;

  return (
    <section className="space-y-4">
      <SectionHeader title="Busy is not the same as suspicious" />

      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        <GlassCard className="flex-1 space-y-4 p-5">
          <h3 className="font-display text-xl text-ink">A legitimate hub that is NOT flagged</h3>
          {legit === null ? (
            <p className="text-sm text-ink-muted">No eligible hub in this run.</p>
          ) : (
            <>
              <div>
                <p className="font-mono text-sm text-ink">{legit.accountId}</p>
                <p className="text-xs text-ink-muted">
                  {legit.kind} · {legit.bankName}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="font-mono text-2xl text-ink">{formatCount(legit.inDegree)}</p>
                  <p className="text-xs text-ink-muted">payers</p>
                </div>
                <div>
                  <p className="font-mono text-2xl text-ink">{formatInr(legit.inVolume)}</p>
                  <p className="text-xs text-ink-muted">inbound volume</p>
                </div>
                <div>
                  <p className="font-mono text-2xl text-accent">{legit.score}</p>
                  <p className="text-xs text-accent">final score</p>
                </div>
              </div>
              <div className="space-y-3">
                {legit.protections.map((p, i) => (
                  <Reveal key={p.code} index={i} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-ink">{p.label}</span>
                      <Tag tone="accent">-{p.dampening} pts</Tag>
                    </div>
                    <p className="text-sm text-ink-muted">{p.evidence}</p>
                  </Reveal>
                ))}
              </div>
            </>
          )}
          {legit !== null && <p className="text-xs text-ink-muted">{legit.footerLine}</p>}
        </GlassCard>

        <div className="flex items-center justify-center gap-3 md:flex-col md:px-2">
          <span className="hidden h-full w-px bg-accent md:block" aria-hidden="true" />
          <span className="font-mono text-xs uppercase tracking-widest text-accent">vs</span>
          <span className="hidden h-full w-px bg-accent md:block" aria-hidden="true" />
          <span className="h-px w-full bg-accent md:hidden" aria-hidden="true" />
        </div>

        <GlassCard className="flex-1 space-y-4 p-5">
          <h3 className="font-display text-xl text-ink">A mule collector that IS flagged</h3>
          {mule === null ? (
            <p className="text-sm text-ink-muted">No account is at high risk in this run.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-sm text-ink">{mule.accountId}</p>
                  <p className="text-xs text-ink-muted">{mule.bankName}</p>
                </div>
                <p className="font-mono text-2xl text-risk-high">{mule.score}</p>
              </div>
              <ul className="space-y-3">
                {mule.reasons.map((r, i) => (
                  <li key={r.code} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-ink">{r.label}</span>
                      <span className="font-mono text-xs text-ink-muted">{r.weight}</span>
                    </div>
                    <GrowBar ratio={r.weight / maxWeight} index={i} />
                    <p className="text-sm text-ink-muted">{r.evidence}</p>
                  </li>
                ))}
              </ul>
              <p className="font-mono text-xs text-ink-muted">
                {`Raw weights sum to ${mule.weightSum}; score is capped at 100`}
              </p>
            </>
          )}
          {mule !== null && <p className="text-xs text-ink-muted">{mule.footerLine}</p>}
        </GlassCard>
      </div>

      <p className="text-sm text-ink-muted">
        Simple volume rules flag the left account and miss the right one. MuleScope scores behaviour, not size.
      </p>
    </section>
  );
}
