import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { formatCount } from '../../lib/format';
import type { RiskResult } from '../../types/detection';
import { RiskBadge } from '../ui';
import type { GraphNode } from './graphModel';

export interface NodePreviewPanelProps {
  node: GraphNode | null;
  result: RiskResult | null;
  clusterSize: number | null;
  clusterInferredPattern: string | null;
  onHighlightCluster: () => void;
  onClose: () => void;
}

export function NodePreviewPanel({
  node,
  result,
  clusterSize,
  clusterInferredPattern,
  onHighlightCluster,
  onClose,
}: NodePreviewPanelProps) {
  const reduceMotion = useReducedMotion() ?? false;
  if (node === null) return null;

  const scorePct = result !== null ? Math.min(100, Math.max(0, result.score)) : 0;

  return (
    <motion.aside
      key={node.id}
      aria-label="Account inspector"
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0b1320]/92 p-4 text-ink shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl"
    >
      {/* Top glow tint */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-20 opacity-35"
        style={{
          background:
            node.level === 'high'
              ? 'radial-gradient(circle at 80% 0%, rgba(255,77,77,0.45), transparent 70%)'
              : node.level === 'medium'
              ? 'radial-gradient(circle at 80% 0%, rgba(245,166,35,0.45), transparent 70%)'
              : 'radial-gradient(circle at 80% 0%, rgba(56,189,248,0.35), transparent 70%)',
        }}
      />

      {/* Eyebrow + Badge + Close */}
      <div className="relative flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
          SELECTED ACCOUNT
        </span>
        <div className="flex items-center gap-2">
          <RiskBadge level={node.level} />
          <button
            type="button"
            aria-label="Close inspector"
            onClick={onClose}
            className="rounded-md p-1 text-ink-muted transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Account ID & Bank */}
      <div className="relative mt-2">
        <p className="break-all font-mono text-lg font-semibold tracking-tight text-white">
          {node.id}
        </p>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: node.bankColor, boxShadow: `0 0 8px ${node.bankColor}` }}
          />
          <span>{node.bankName}</span>
        </div>
      </div>

      {/* Glowing Risk Score Bar */}
      <div className="relative mt-4">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${scorePct}%` }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full"
            style={{
              background:
                node.level === 'high'
                  ? 'linear-gradient(90deg, #f5a623 0%, #ff4d4d 100%)'
                  : node.level === 'medium'
                  ? 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)'
                  : 'linear-gradient(90deg, #38bdf8 0%, #818cf8 100%)',
              boxShadow:
                node.level === 'high'
                  ? '0 0 12px rgba(255,77,77,0.75)'
                  : '0 0 10px rgba(245,166,35,0.65)',
            }}
          />
        </div>
      </div>

      {/* Key-value rows */}
      <dl className="relative mt-4 space-y-2 border-t border-white/[0.07] pt-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-ink-muted">Risk score</dt>
          <dd className="font-mono font-semibold text-white tabular-nums">
            {result !== null ? formatCount(result.score, { maximumFractionDigits: 1 }) : '—'}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-ink-muted">Ring</dt>
          <dd className="font-mono text-cyan-300">
            {node.clusterId !== null
              ? `${node.clusterId}${clusterSize !== null ? ` (${clusterSize})` : ''}`
              : 'None'}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-ink-muted">Counterparties</dt>
          <dd className="font-mono text-white tabular-nums">{formatCount(node.degree)}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-ink-muted">In / Out degree</dt>
          <dd className="font-mono text-white tabular-nums">
            {result !== null
              ? `${formatCount(result.features.inDegree)} / ${formatCount(result.features.outDegree)}`
              : '—'}
          </dd>
        </div>
      </dl>

      {clusterInferredPattern !== null && (
        <p className="relative mt-2.5 text-[11px] leading-snug text-ink-muted">
          {clusterInferredPattern}
        </p>
      )}

      {/* Primary Electric Lime CTA */}
      <div className="relative mt-4 flex flex-col gap-2">
        {node.clusterId !== null && (
          <button
            type="button"
            onClick={onHighlightCluster}
            className="w-full rounded-xl bg-[#c4f135] px-3 py-2 text-xs font-semibold text-[#0a0f16] shadow-[0_0_20px_rgba(196,241,53,0.3)] transition-all hover:bg-[#d2f855] hover:shadow-[0_0_26px_rgba(196,241,53,0.48)] active:scale-[0.98]"
          >
            Highlight ring
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-white/[0.2] hover:text-white"
        >
          Clear selection
        </button>
      </div>
    </motion.aside>
  );
}