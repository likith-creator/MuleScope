import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, RefreshCw, ShieldCheck } from 'lucide-react';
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
    const reasons = result.reasons
      .map((r) => `- ${r.label} (+${r.weight}): ${r.evidence}`)
      .join('\n');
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
      className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#08121f]/85 p-5 backdrop-blur-xl shadow-[0_12px_48px_rgba(0,0,0,0.5)]"
    >
      {/* Subtle teal-to-navy header glow */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(circle at 85% 20%, rgba(45,212,191,0.28), transparent 55%), radial-gradient(circle at 12% 10%, rgba(56,189,248,0.18), transparent 50%)',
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
          <h2 className="break-all font-mono text-2xl font-semibold tracking-tight text-white md:text-3xl">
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
          className="inline-flex items-center gap-2 rounded-xl bg-[#c4f135] px-4 py-2 text-xs font-semibold text-[#070b11] shadow-[0_0_24px_rgba(196,241,53,0.38)] transition-all hover:bg-[#d2f855] hover:shadow-[0_0_30px_rgba(196,241,53,0.55)] active:scale-[0.98]"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied brief' : 'Copy case brief'}
        </button>
      </div>

      {/* 4 Glowing KPI tiles matching mockup */}
      <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Risk Score (Coral alert glow) */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-400/40 bg-gradient-to-br from-rose-500/[0.18] to-transparent px-3.5 py-3 shadow-[0_0_22px_rgba(244,63,94,0.16)]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-rose-400/50 bg-rose-500/20 text-rose-300 font-bold text-sm">
              !
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-rose-200/80">
                RISK SCORE
              </div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums">
                {formatCount(result.score, { maximumFractionDigits: 0 })}
              </div>
            </div>
          </div>
          <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0">
            <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,77,77,0.22)" strokeWidth="3" />
            <circle
              cx="18"
              cy="18"
              r="14"
              fill="none"
              stroke="#ff4d4d"
              strokeWidth="3"
              strokeDasharray={`${(scorePct / 100) * 88} 88`}
              strokeLinecap="round"
              transform="rotate(-90 18 18)"
            />
          </svg>
        </div>

        {/* 2. In / Out Degree */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-400/25 bg-[#0b1626]/75 px-3.5 py-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
              IN / OUT DEGREE
            </div>
            <div className="mt-0.5 font-mono text-xl font-semibold text-white tabular-nums">
              {`${result.features.inDegree} / ${result.features.outDegree}`}
            </div>
          </div>
          <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0 text-cyan-300" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="10" cy="10" r="3" />
            <circle cx="26" cy="10" r="3" />
            <circle cx="10" cy="26" r="3" />
            <circle cx="26" cy="26" r="3" />
            <line x1="12" y1="12" x2="24" y2="24" strokeOpacity="0.7" />
            <line x1="24" y1="12" x2="12" y2="24" strokeOpacity="0.7" />
          </svg>
        </div>

        {/* 3. Total Inflow */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/25 bg-[#0b1626]/75 px-3.5 py-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
              TOTAL INFLOW
            </div>
            <div className="mt-0.5 font-mono text-xl font-semibold text-white tabular-nums">
              {formatInrCompact(totalInflow)}
            </div>
          </div>
          <svg viewBox="0 0 48 28" className="h-7 w-12 shrink-0" fill="none">
            <path
              d="M2 22 C12 20 18 10 28 14 C36 17 40 8 46 6"
              stroke="#34d399"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path d="M40 5 L46 6 L44 12" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>

        {/* 4. Total Outflow */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-400/25 bg-[#0b1626]/75 px-3.5 py-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
              TOTAL OUTFLOW
            </div>
            <div className="mt-0.5 font-mono text-xl font-semibold text-white tabular-nums">
              {formatInrCompact(totalOutflow)}
            </div>
          </div>
          <svg viewBox="0 0 48 28" className="h-7 w-12 shrink-0" fill="none">
            <path
              d="M2 8 C12 10 18 18 28 15 C36 12 40 20 46 22"
              stroke="#fb7185"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path d="M40 23 L46 22 L44 16" stroke="#fb7185" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Pattern banner strip */}
      {clusterInferredPattern !== null && (
        <div className="relative mt-4 flex items-center gap-2.5 rounded-xl border border-cyan-400/20 bg-cyan-500/[0.06] px-3.5 py-2 text-xs text-cyan-100">
          <RefreshCw className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
          <span>
            <span className="font-semibold text-cyan-300">Pattern: </span>
            {clusterInferredPattern}
          </span>
        </div>
      )}

      {/* Glowing thin progress beam */}
      <div className="relative mt-4 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${scorePct}%` }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full"
          style={{
            background: 'linear-gradient(90deg, #06b6d4 0%, #2dd4bf 75%, #c4f135 100%)',
            boxShadow: '0 0 12px rgba(45,212,191,0.75)',
          }}
        />
      </div>

      {/* Optional hub protection note */}
      {result.protections.length > 0 && (
        <div className="relative mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] px-3.5 py-2 text-xs text-emerald-200">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
          <span>
            {`Hub protection active: −${result.protections.reduce((a, b) => a + b.dampening, 0)} pts dampening applied`}
          </span>
        </div>
      )}
    </motion.div>
  );
}