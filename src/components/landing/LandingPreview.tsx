import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, FlaskConical, FolderSearch, LayoutDashboard, Network } from 'lucide-react';
import { memoizedOverview, type OverviewData } from '../../lib/overview';
import { formatCount } from '../../lib/format';
import { useDatasetStore } from '../../store/datasetStore';
import { useDetectionStore } from '../../store/detectionStore';

/**
 * A framed, read-only picture of the real Overview dashboard for the landing page.
 * Every number comes from the same synthetic dataset and detection run the app uses; nothing is hardcoded.
 */

const SIDEBAR: ReadonlyArray<{ label: string; icon: typeof Network; active?: boolean }> = [
  { label: 'Overview', icon: LayoutDashboard, active: true },
  { label: 'Network Explorer', icon: Network },
  { label: 'Investigations', icon: FolderSearch },
  { label: 'Evaluation Lab', icon: FlaskConical },
  { label: 'Methodology', icon: BookOpen },
];

const BAR_TONE: Record<'low' | 'medium' | 'high', string> = {
  low: 'from-white/70 to-white/5',
  medium: 'from-risk-medium to-risk-medium/10',
  high: 'from-risk-high to-risk-high/10',
};

function levelOfBucket(b: OverviewData['scoreBuckets'][number]): 'low' | 'medium' | 'high' {
  if (b.byLevel.high > 0) return 'high';
  if (b.byLevel.medium > 0) return 'medium';
  return 'low';
}

function PreviewSkeleton() {
  return (
    <div className="grid gap-4 p-6 md:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-card border border-line bg-surface-raised" />
      ))}
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone?: 'risk' | 'accent' }) {
  return (
    <div className="rounded-xl border border-line bg-base/60 p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">{label}</p>
      <p
        className={`mt-3 font-mono text-3xl leading-none ${
          tone === 'risk' ? 'text-risk-high' : tone === 'accent' ? 'text-accent' : 'text-ink'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function PreviewBody({ data }: { data: OverviewData }) {
  const reduce = useReducedMotion();
  // Square-root scale keeps the tiny flagged tail visible next to the huge "benign" bar.
  const maxCount = Math.max(1, ...data.scoreBuckets.map((b) => Math.sqrt(b.count)));
  const rings = data.topClusters.slice(0, 3);
  const rows = data.topAccounts.slice(0, 4);
  const volume = `₹${data.ringFlowValue.toFixed(data.ringFlowUnit === 'L' ? 1 : 2)}${data.ringFlowUnit}`;

  return (
    <div className="flex">
      <aside className="hidden w-48 shrink-0 border-r border-line p-3 lg:block">
        <div className="mb-4 flex items-center gap-2 px-2 pt-1">
          <span className="h-3.5 w-3.5 rounded-[3px] bg-accent" aria-hidden="true" />
          <span className="font-display text-base text-ink">MuleScope</span>
        </div>
        <ul className="space-y-1">
          {SIDEBAR.map(({ label, icon: Icon, active }) => (
            <li
              key={label}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs ${
                active ? 'bg-white/[0.06] text-ink' : 'text-ink-muted'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </aside>

      <div className="min-w-0 flex-1 space-y-4 p-4 md:p-6">
        <p className="font-heading text-lg text-ink">Overview</p>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi label="Accounts monitored" value={formatCount(data.accountCount)} />
          <Kpi label="Accounts flagged" value={formatCount(data.flaggedCount)} tone="accent" />
          <Kpi label="Rings detected" value={formatCount(data.ringCount)} tone="risk" />
          <Kpi label="Volume in rings" value={volume} />
        </div>

        <div className="grid gap-3 md:grid-cols-[1.35fr_1fr]">
          <div className="rounded-xl border border-line bg-base/60 p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-sm text-ink">Risk score distribution</p>
              <p className="font-mono text-[10px] text-ink-muted">sqrt scale</p>
            </div>
            <div className="mt-4 flex h-36 items-end gap-1.5">
              {data.scoreBuckets.map((b, i) => {
                const h = Math.max(3, (Math.sqrt(b.count) / maxCount) * 100);
                return (
                  <div key={b.from} className="flex h-full flex-1 flex-col justify-end" title={`${b.from}–${b.to}: ${b.count}`}>
                    <motion.div
                      className={`w-full rounded-t-[3px] bg-gradient-to-b ${BAR_TONE[levelOfBucket(b)]}`}
                      style={{ height: `${h}%`, originY: 1 }}
                      initial={reduce ? false : { scaleY: 0 }}
                      whileInView={reduce ? undefined : { scaleY: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: 'easeOut' }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px] text-ink-muted">
              <span>0</span>
              <span>score</span>
              <span>100</span>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-base/60 p-4">
            <p className="text-sm text-ink">Detected rings</p>
            <ul className="mt-3 divide-y divide-line">
              {rings.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-mono text-ink">{c.id}</p>
                    <p className="truncate text-ink-muted">{c.inferredPattern}</p>
                  </div>
                  <span className="shrink-0 rounded-pill border border-risk-high/40 px-2 py-0.5 font-mono text-[10px] text-risk-high">
                    {c.size} accounts
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Table fades out at the bottom edge, like a dashboard that continues below the fold. */}
        <div
          className="rounded-xl border border-line bg-base/60 p-4"
          style={{ maskImage: 'linear-gradient(to bottom, #000 40%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, #000 40%, transparent 100%)' }}
        >
          <p className="text-sm text-ink">Top accounts by risk</p>
          <ul className="mt-3 divide-y divide-line font-mono text-xs">
            {rows.map((r) => (
              <li key={r.accountId} className="grid grid-cols-[1fr_1fr_auto] items-center gap-3 py-2.5 sm:grid-cols-[1.1fr_1fr_1.6fr_auto]">
                <span className="text-ink">{r.accountId}</span>
                <span className="truncate font-body text-ink-muted">{r.bankName}</span>
                <span className="hidden truncate font-body text-ink-muted sm:block">{r.topReasonLabel ?? '—'}</span>
                <span className="rounded-pill border border-risk-high/40 px-2 py-0.5 text-risk-high">{r.score}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function LandingPreview() {
  const dataset = useDatasetStore((s) => s.dataset);
  const output = useDetectionStore((s) => s.output);
  const data = useMemo(() => (dataset && output ? memoizedOverview(dataset, output) : null), [dataset, output]);

  return data ? <PreviewBody data={data} /> : <PreviewSkeleton />;
}
