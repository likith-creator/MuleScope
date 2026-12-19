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
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05, duration: 0.3, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

interface GrowBarProps {
  ratio: number;
  index: number;
  tone?: 'risk' | 'accent';
}

function GrowBar({ ratio, index, tone = 'risk' }: GrowBarProps) {
  const reduceMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, ratio));
  const fillClass =
    tone === 'accent'
      ? 'bg-gradient-to-r from-emerald-400/80 to-accent'
      : 'bg-gradient-to-r from-rose-500/80 to-risk-high';

  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
      <div className="h-full overflow-hidden rounded-full" style={{ width: `${clamped * 100}%` }}>
        {reduceMotion ? (
          <div className={`h-full w-full rounded-full ${fillClass}`} />
        ) : (
          <motion.div
            className={`h-full w-full origin-left rounded-full ${fillClass}`}
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.06, duration: 0.45, ease: 'easeOut' }}
          />
        )}
      </div>
    </div>
  );
}

export function ContrastPanel({ legit, mule }: ContrastPanelProps) {
  const maxWeight = mule ? Math.max(1, ...mule.reasons.map((r) => r.weight)) : 1;
  const maxDampening = legit
    ? Math.max(1, ...legit.protections.map((p) => Math.abs(p.dampening)))
    : 1;
  const totalDampened = legit
    ? legit.protections.reduce((sum, p) => sum + Math.abs(p.dampening), 0)
    : 0;

  return (
    <section className="space-y-4">
      <SectionHeader title="Busy is not the same as suspicious" />

      <div className="relative grid grid-cols-1 items-stretch gap-4 md:grid-cols-[1fr_auto_1fr] md:gap-5">
        {/* LEGITIMATE HUB */}
        <GlassCard className="flex flex-col justify-between gap-5 border-white/[0.08] p-5 md:p-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                  Cleared · Legitimate hub
                </span>
                <h3 className="mt-1 font-sans text-lg font-semibold text-ink">
                  A legitimate hub that is NOT flagged
                </h3>
              </div>
              {legit !== null && (
                <div className="shrink-0 rounded-lg border border-accent/25 bg-accent/10 px-3 py-1.5 text-center">
                  <p className="font-mono text-xl font-semibold leading-none tabular-nums text-accent">
                    {legit.score}
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-accent/80">
                    score
                  </p>
                </div>
              )}
            </div>

            {legit === null ? (
              <p className="text-sm text-ink-muted">No eligible hub in this run.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
                  <div>
                    <p className="whitespace-nowrap font-mono text-sm font-medium text-ink">
                      {legit.accountId}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {legit.kind} · {legit.bankName}
                    </p>
                  </div>
                  <div className="flex items-center gap-5">
                    <div className="text-right">
                      <p className="font-mono text-base font-medium tabular-nums text-ink">
                        {formatCount(legit.inDegree)}
                      </p>
                      <p className="text-[11px] text-ink-muted">payers</p>
                    </div>
                    <div className="h-6 w-px bg-white/[0.08]" aria-hidden="true" />
                    <div className="text-right">
                      <p className="font-mono text-base font-medium tabular-nums text-ink">
                        {formatInr(legit.inVolume)}
                      </p>
                      <p className="text-[11px] text-ink-muted">inflow</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                    Protective dampening signals
                  </p>
                  {legit.protections.map((p, i) => (
                    <Reveal
                      key={p.code}
                      index={i}
                      className="space-y-1.5 rounded-lg border border-white/[0.05] bg-white/[0.02] p-3 transition-colors hover:border-accent/25 hover:bg-white/[0.03]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-ink">{p.label}</span>
                        <Tag tone="accent">-{p.dampening} pts</Tag>
                      </div>
                      <GrowBar
                        ratio={Math.abs(p.dampening) / maxDampening}
                        index={i}
                        tone="accent"
                      />
                      <p className="text-xs leading-relaxed text-ink-muted">{p.evidence}</p>
                    </Reveal>
                  ))}
                </div>
              </>
            )}
          </div>

          {legit !== null && (
            <div className="rounded-lg border border-accent/20 bg-accent/[0.05] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wide text-accent">
                  Total dampening
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-accent">
                  -{totalDampened} pts removed
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{legit.footerLine}</p>
            </div>
          )}
        </GlassCard>

        {/* CENTER VS ANCHOR */}
        <div className="flex items-center justify-center gap-3 md:flex-col">
          <span className="h-px flex-1 bg-white/[0.08] md:h-auto md:w-px" aria-hidden="true" />
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-base font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
            vs
          </span>
          <span className="h-px flex-1 bg-white/[0.08] md:h-auto md:w-px" aria-hidden="true" />
        </div>

        {/* MULE COLLECTOR */}
        <GlassCard className="flex flex-col justify-between gap-5 border-white/[0.08] p-5 md:p-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-risk-high">
                  Flagged · Mule collector
                </span>
                <h3 className="mt-1 font-sans text-lg font-semibold text-ink">
                  A mule collector that IS flagged
                </h3>
              </div>
              {mule !== null && (
                <div className="shrink-0 rounded-lg border border-risk-high/30 bg-risk-high/10 px-3 py-1.5 text-center">
                  <p className="font-mono text-xl font-semibold leading-none tabular-nums text-risk-high">
                    {mule.score}
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-risk-high/80">
                    score
                  </p>
                </div>
              )}
            </div>

            {mule === null ? (
              <p className="text-sm text-ink-muted">No account is at high risk in this run.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
                  <div>
                    <p className="whitespace-nowrap font-mono text-sm font-medium text-ink">
                      {mule.accountId}
                    </p>
                    <p className="text-xs text-ink-muted">{mule.bankName}</p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {mule.reasons.length} triggered signals
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                    Triggered risk signals
                  </p>
                  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {mule.reasons.map((r, i) => (
                      <Reveal
                        key={r.code}
                        index={i}
                        className="flex flex-col gap-1.5 rounded-lg border border-white/[0.05] bg-white/[0.02] p-2.5 transition-colors hover:border-risk-high/30 hover:bg-white/[0.03]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-medium leading-snug text-ink">
                            {r.label}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums text-risk-high">
                            +{r.weight}
                          </span>
                        </div>
                        <GrowBar ratio={r.weight / maxWeight} index={i} tone="risk" />
                        <p className="text-[11px] leading-snug text-ink-muted">{r.evidence}</p>
                      </Reveal>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>

          {mule !== null && (
            <div className="rounded-lg border border-risk-high/20 bg-risk-high/[0.05] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wide text-risk-high">
                  Raw weight sum
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-risk-high">
                  {mule.weightSum} (capped at 100)
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{mule.footerLine}</p>
            </div>
          )}
        </GlassCard>
      </div>

      <p className="text-sm text-ink-muted">
        Simple volume rules flag the left account and miss the right one. MuleScope scores
        behaviour, not size.
      </p>
    </section>
  );
}