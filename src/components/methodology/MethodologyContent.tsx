import { Link } from 'react-router-dom';
import { GlassCard } from '../ui';
import { Reveal } from '../overview/Reveal';
import { MAX_DAMPENING, MAX_NEIGHBOR_CONTRIBUTION, defaultConfig } from '../../lib/detection/config';
import type { ProtectionCode, ReasonCode } from '../../types/detection';

const { weights, dampening, thresholds } = defaultConfig;

interface SignalRow<C extends string> {
  code: C;
  label: string;
  text: string;
}

const REASON_ROWS: SignalRow<ReasonCode>[] = [
  { code: 'DORMANT_BURST', label: 'Burst of activity', text: 'Most of the volume lands in one short window, often on an account that was quiet before.' },
  { code: 'RAPID_PASS_THROUGH', label: 'Rapid pass-through', text: 'Money that comes in leaves again within minutes or hours, with almost nothing kept.' },
  {
    code: 'CIRCULAR_FLOW',
    label: 'Circular flow',
    text: `Funds return to where they started through a loop of up to ${defaultConfig.cycleMaxLength} accounts inside ${defaultConfig.cycleMaxWindowHours} hours, with amounts that still match after small fees.`,
  },
  { code: 'FAN_IN_THEN_OUT', label: 'Fan-in, then out', text: 'Many different senders fund the account, then it pays out to only a few recipients.' },
  {
    code: 'STRUCTURING',
    label: 'Structuring',
    text: `Repeated transfers just below the ₹${defaultConfig.structuringThreshold.toLocaleString('en-IN')} reporting line, at ${Math.round(defaultConfig.structuringBand[0] * 100)}–99.9% of it.`,
  },
  { code: 'NEW_ACCOUNT_HIGH_VOLUME', label: 'New account, high volume', text: 'A young account that already moves a large amount of money.' },
  { code: 'CROSS_BANK_HOPPING', label: 'Cross-bank hopping', text: 'Funds hop through several banks in short steps. No single bank sees the whole path.' },
  { code: 'SHARED_DEVICE', label: 'Shared device', text: 'Uses a device that other accounts use too, especially accounts that are already flagged.' },
  { code: 'CASH_OUT_PROXIMITY', label: 'Cash-out proximity', text: 'Sits one step away from accounts that look like cash-out points.' },
  { code: 'LOW_RETENTION', label: 'Low retention', text: 'Keeps almost none of what it receives.' },
  {
    code: 'RISKY_NEIGHBORHOOD',
    label: 'Risky neighbourhood',
    text: `Counterparties are themselves flagged. This adds at most ${MAX_NEIGHBOR_CONTRIBUTION} points and can never create a high score on its own.`,
  },
];

const PROTECTION_ROWS: SignalRow<ProtectionCode>[] = [
  { code: 'DIVERSE_STABLE_COUNTERPARTIES', label: 'Diverse, stable counterparties', text: 'Many distinct counterparties with volume spread evenly across them, the way a merchant or utility looks.' },
  { code: 'REGULAR_SETTLEMENT', label: 'Regular settlement', text: 'Money moves on a steady, periodic rhythm rather than in bursts.' },
  { code: 'SCHEDULED_PAYOUT_PATTERN', label: 'Scheduled payouts', text: 'Outflows follow a predictable payout schedule, like payroll or supplier runs.' },
  { code: 'BALANCE_RETENTION', label: 'Balance retention', text: 'Keeps a real balance instead of forwarding everything.' },
  { code: 'ESTABLISHED_ACCOUNT', label: 'Established account', text: 'A long-lived account with no recent burst.' },
  { code: 'DECLARED_BUSINESS_PROFILE', label: 'Declared business profile', text: 'Registered as a merchant, utility or similar business.' },
];

const STEPS: { title: string; text: string }[] = [
  { title: 'Read the ledger', text: 'Every transfer across every bank becomes one edge in a single graph. Accounts are nodes.' },
  { title: 'Measure behaviour', text: 'For each account we compute pass-through speed, retention, counterparty diversity, bursts, loops, hops and shared devices.' },
  { title: 'Score the signals', text: 'Each signal that fires adds points to a 0–100 review score. Every point carries a plain-English reason.' },
  { title: 'Apply protections', text: 'Signs of an ordinary business take points away, so busy and legitimate does not become flagged.' },
  { title: 'Group into rings', text: 'Flagged accounts that are linked by transfers or shared devices are grouped into a ring and described in one sentence.' },
];

function PointsBar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-white/5" aria-hidden="true">
      <div className="h-full rounded-full bg-current" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}

export interface MethodologyContentProps {
  /** Inside the dashboard the closing "launch demo" banner is redundant, so it is hidden. */
  embedded?: boolean;
}

export function MethodologyContent({ embedded = false }: MethodologyContentProps = {}) {
  const maxWeight = Math.max(...Object.values(weights));
  const maxDamp = Math.max(...Object.values(dampening));

  return (
    <div className="flex flex-col gap-16">
      <Reveal>
        <section className="max-w-3xl space-y-4">
          <p className="font-display text-3xl leading-snug text-ink md:text-4xl">
            MuleScope scores behaviour, not size.
          </p>
          <p className="text-ink-muted">
            A large merchant and a money mule can both move a lot of money. What differs is how the money moves: how fast it
            leaves, who it comes from, whether anything stays behind. The scoring below looks at that, and shows its work for every
            account. Scores are review priorities for an analyst, not findings of wrongdoing.
          </p>
        </section>
      </Reveal>

      <Reveal>
        <section className="space-y-6">
          <h2 className="font-display text-2xl text-ink md:text-3xl">How a score is made</h2>
          <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <GlassCard className="h-full space-y-2 p-5">
                  <span className="font-mono text-xs text-accent">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="text-base font-medium text-ink">{step.title}</h3>
                  <p className="text-sm text-ink-muted">{step.text}</p>
                </GlassCard>
              </li>
            ))}
          </ol>
        </section>
      </Reveal>

      <Reveal>
        <section className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl text-ink md:text-3xl">Signals that add risk</h2>
            <p className="text-sm text-ink-muted">
              Points are the most a signal can add. How many it adds depends on how strong the evidence is for that account.
            </p>
          </div>
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {REASON_ROWS.map((row) => (
              <li key={row.code} className="grid gap-3 px-5 py-4 md:grid-cols-[220px_1fr_140px] md:items-center">
                <span className="text-sm font-medium text-ink">{row.label}</span>
                <p className="text-sm text-ink-muted">{row.text}</p>
                <div className="space-y-1 text-risk-high">
                  <span className="font-mono text-xs text-ink-muted">up to {weights[row.code]} pts</span>
                  <PointsBar value={weights[row.code]} max={maxWeight} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      <Reveal>
        <section className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl text-ink md:text-3xl">Signs of a legitimate business</h2>
            <p className="text-sm text-ink-muted">
              These remove points. Together they can take off at most {MAX_DAMPENING} points, so a mule cannot hide behind one of them.
            </p>
          </div>
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {PROTECTION_ROWS.map((row) => (
              <li key={row.code} className="grid gap-3 px-5 py-4 md:grid-cols-[220px_1fr_140px] md:items-center">
                <span className="text-sm font-medium text-ink">{row.label}</span>
                <p className="text-sm text-ink-muted">{row.text}</p>
                <div className="space-y-1 text-accent">
                  <span className="font-mono text-xs text-ink-muted">up to −{dampening[row.code]} pts</span>
                  <PointsBar value={dampening[row.code]} max={maxDamp} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      <Reveal>
        <section className="grid gap-4 md:grid-cols-3">
          <GlassCard className="space-y-2 p-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">Low</p>
            <p className="font-mono text-2xl text-ink">0–{thresholds.medium - 1}</p>
            <p className="text-sm text-ink-muted">Not flagged. Most accounts sit here.</p>
          </GlassCard>
          <GlassCard className="space-y-2 p-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-risk-medium">Medium</p>
            <p className="font-mono text-2xl text-ink">{thresholds.medium}–{thresholds.high - 1}</p>
            <p className="text-sm text-ink-muted">Worth a look. Raise the threshold to trade recall for fewer false alarms.</p>
          </GlassCard>
          <GlassCard className="space-y-2 p-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-risk-high">High</p>
            <p className="font-mono text-2xl text-ink">{thresholds.high}–100</p>
            <p className="text-sm text-ink-muted">Several independent signals agree. Review first.</p>
          </GlassCard>
        </section>
      </Reveal>

      <Reveal>
        <section className="max-w-3xl space-y-4">
          <h2 className="font-display text-2xl text-ink md:text-3xl">What it cannot see</h2>
          <ul className="space-y-3 text-sm text-ink-muted">
            <li>
              <span className="text-ink">Quiet recruits.</span> Accounts that only receive a few transfers give the detector little to
              score, so some fan-in/fan-out members are missed.
            </li>
            <li>
              <span className="text-ink">Look-alike businesses.</span> A group-buy organiser that collects from a few people and pays one
              supplier can resemble a mule collector. The Evaluation Lab lists these false positives openly.
            </li>
            <li>
              <span className="text-ink">Synthetic data.</span> Every account and transaction here is generated. Real data would need
              tuning, and the thresholds above are starting points.
            </li>
          </ul>
        </section>
      </Reveal>

      {!embedded && (
        <Reveal>
          <section className="flex flex-col gap-4 rounded-card border border-line bg-surface p-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-display text-2xl text-ink">See it on the demo network</h2>
              <p className="mt-1 text-sm text-ink-muted">Every flagged account in the demo shows these same reasons and protections.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/app"
                className="inline-flex items-center rounded-lg bg-accent px-5 py-3 text-sm font-medium text-accent-fg transition-opacity hover:opacity-90"
              >
                Launch demo
              </Link>
              <Link
                to="/app/evaluation"
                className="inline-flex items-center rounded-lg border border-line px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-white/20"
              >
                Evaluation Lab
              </Link>
            </div>
          </section>
        </Reveal>
      )}
    </div>
  );
}
