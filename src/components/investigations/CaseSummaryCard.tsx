import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { RiskBadge, Tag } from '../ui';
import { formatCount } from '../../lib/format';
import type { RiskResult } from '../../types/detection';

export interface CaseSummaryCardProps {
  accountId: string;
  bankName: string;
  bankColor: string;
  result: RiskResult;
  clusterId: string | null;
  clusterSize: number | null;
  clusterInferredPattern: string | null;
  totalInflow: number;
  totalOutflow: number;
}

function formatInrCompact(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)}L`;
  return `₹${formatCount(Math.round(amount))}`;
}

export function CaseSummaryCard({
  accountId,
  bankName,
  bankColor,
  result,
  clusterId,
  clusterSize,
  clusterInferredPattern,
  totalInflow,
  totalOutflow,
}: CaseSummaryCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyBrief = async () => {
    const reasons = result.reasons.map((r) => `- ${r.label} (+${r.weight}): ${r.evidence}`).join('\n');
    const text = [
      `MuleScope Case Brief — ${accountId}`,
      `Bank: ${bankName}`,
      `Risk Score: ${result.score.toFixed(1)} (${result.level.toUpperCase()})`,
      `Cluster: ${clusterId ?? 'Standalone'}${clusterSize ? ` (${clusterSize} accounts)` : ''}`,
      `Inflow: ${formatInrCompact(totalInflow)} | Outflow: ${formatInrCompact(totalOutflow)}`,
      '',
      'Reason Codes:',
      reasons || '- None recorded',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const scorePct = Math.min(100, Math.max(0, result.score));

  return (
    <motion.div
      key={accountId}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#09121e]/90 p-5 backdrop-blur-xl shadow-[0_12px_48px_rgba(0,0,0,0.5)]"
    >
      {/* Subtle corner glow */}
      <div
        className="pointer-events-none absolute right-0 top-0 h-40 w-40 opacity-30"
        style={{
          background:
            result.level === 'high'
              ? 'radial-gradient(circle, rgba(255,77,77,0.55) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(245,166,35,0.5) 0%, transparent 70%)',
        }}
      />

      {/* Header row */}
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
              CASE FILE
            </span>
            <RiskBadge level={result.level} />
            {clusterId !== null && <Tag tone="neutral">{clusterId}</Tag>}
          </div>
          <h2 className="break-all font-mono text-2xl font-semibold tracking-tight text-white">
            {accountId}
          </h2>
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: bankColor, boxShadow: `0 0 8px ${bankColor}` }}
            />
            <span>{bankName}</span>
            {clusterSize !== null && (
              <>
                <span>·</span>
                <span className="font-mono">{`${clusterSize} accounts in ring`}</span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyBrief}
          className="inline-flex items-center gap-2 rounded-xl bg-[#c4f135] px-3.5 py-2 text-xs font-semibold text-[#070b11] shadow-[0_0_20px_rgba(196,241,53,0.3)] transition-all hover:bg-[#d2f855] hover:shadow-[0_0_26px_rgba(196,241,53,0.48)] active:scale-[0.98]"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied brief' : 'Copy case brief'}
        </button>
      </div>

      {/* Score bar + quick KPI row */}
      <div className="relative mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Risk Score', value: formatCount(result.score, { maximumFractionDigits: 1 }) },
          { label: 'In / Out Degree', value: `${result.features.inDegree} / ${result.features.outDegree}` },
          { label: 'Total Inflow', value: formatInrCompact(totalInflow) },
          { label: 'Total Outflow', value: formatInrCompact(totalOutflow) },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5"
          >
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
              {stat.label}
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-white tabular-nums">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      <div className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${scorePct}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full"
          style={{
            background:
              result.level === 'high'
                ? 'linear-gradient(90deg, #f5a623 0%, #ff4d4d 100%)'
                : 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)',
            boxShadow:
              result.level === 'high'
                ? '0 0 12px rgba(255,77,77,0.75)'
                : '0 0 10px rgba(245,166,35,0.6)',
          }}
        />
      </div>

      {clusterInferredPattern !== null && (
        <p className="relative mt-3 text-xs text-ink-muted">
          <span className="font-medium text-cyan-300">Pattern: </span>
          {clusterInferredPattern}
        </p>
      )}

      {/* Reason Codes */}
      <div className="relative mt-5 border-t border-white/[0.07] pt-4">
        <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
          Triggered reason codes
        </h3>
        {result.reasons.length === 0 ? (
          <p className="mt-2 text-xs text-ink-muted">No risk reasons recorded.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {result.reasons.map((reason) => (
              <li
                key={reason.code}
                className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs font-semibold text-white">{reason.label}</span>
                  <span className="font-mono text-xs font-semibold text-rose-300">
                    {`+${reason.weight}`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-muted">{reason.evidence}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Protections */}
      {result.protections.length > 0 && (
        <div className="relative mt-4 border-t border-white/[0.07] pt-4">
          <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Hub protection dampening
          </h3>
          <ul className="mt-2.5 space-y-2">
            {result.protections.map((p) => (
              <li
                key={p.code}
                className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.05] p-3"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs font-semibold text-white">{p.label}</span>
                  <span className="font-mono text-xs font-semibold text-emerald-300">
                    {`-${p.dampening} pts`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-muted">{p.evidence}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </motion.div>
  );
}