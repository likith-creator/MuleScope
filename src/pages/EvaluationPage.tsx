import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FlaskConical } from 'lucide-react';
import { RiskBadge, Skeleton } from '../components/ui';
import { EmptyState } from './EmptyState';
import { MetricsHeroRow } from '../components/evaluation/MetricsHeroRow';
import { ConfusionMatrix } from '../components/evaluation/ConfusionMatrix';
import { ThresholdSlider } from '../components/evaluation/ThresholdSlider';
import { useDatasetStore } from '../store/datasetStore';
import { useDetectionStore } from '../store/detectionStore';
import { formatCount } from '../lib/format';

type ReviewTab = 'fp' | 'fn';

export default function EvaluationPage(): ReactElement {
  const dataset = useDatasetStore((s) => s.dataset);
  const output = useDetectionStore((s) => s.output);
  const reduceMotion = useReducedMotion() ?? false;

  const [threshold, setThreshold] = useState(50);
  const [reviewTab, setReviewTab] = useState<ReviewTab>('fp');

  const bankMap = useMemo(() => {
    const map = new Map<string, string>();
    if (dataset !== null) {
      for (const b of dataset.banks) map.set(b.id, b.name);
    }
    return map;
  }, [dataset]);

  const evalData = useMemo(() => {
    if (dataset === null || output === null) return null;

    let tp = 0;
    let fp = 0;
    let fn = 0;
    let tn = 0;

    const falsePositives: {
      id: string;
      bankName: string;
      score: number;
      level: 'high' | 'medium' | 'low';
      topReason: string;
    }[] = [];

    const falseNegatives: {
      id: string;
      bankName: string;
      score: number;
      level: 'high' | 'medium' | 'low';
      topReason: string;
    }[] = [];

    for (const acc of dataset.accounts) {
      const res = output.results[acc.id];
      if (!res) continue;

      // Ground-truth check compatible with common synthetic dataset flags
      const raw = acc as unknown as Record<string, unknown>;
      const isActualMule =
        Boolean(raw.isMule) ||
        raw.label === 'mule' ||
        raw.role === 'mule' ||
        raw.groundTruth === 'mule';

      const isPredictedMule = res.score >= threshold;
      const entry = {
        id: acc.id,
        bankName: bankMap.get(acc.bankId) ?? acc.bankId,
        score: res.score,
        level: res.level,
        topReason: res.reasons[0]?.label ?? 'No triggered signal',
      };

      if (isActualMule && isPredictedMule) tp++;
      else if (!isActualMule && isPredictedMule) {
        fp++;
        falsePositives.push(entry);
      } else if (isActualMule && !isPredictedMule) {
        fn++;
        falseNegatives.push(entry);
      } else tn++;
    }

    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    const fpr = fp + tn > 0 ? fp / (fp + tn) : 0;

    falsePositives.sort((a, b) => b.score - a.score);
    falseNegatives.sort((a, b) => b.score - a.score);

    return {
      tp,
      fp,
      fn,
      tn,
      precision,
      recall,
      f1,
      fpr,
      flaggedCount: tp + fp,
      totalCount: tp + fp + fn + tn,
      falsePositives: falsePositives.slice(0, 12),
      falseNegatives: falseNegatives.slice(0, 12),
    };
  }, [dataset, output, threshold, bankMap]);

  if (dataset === null || output === null) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <Skeleton width="35%" height={36} />
        <Skeleton width="100%" height={420} />
      </div>
    );
  }

  if (evalData === null) {
    return (
      <div className="flex flex-col gap-8">
        <h1 className="font-display text-3xl text-white">Detector performance</h1>
        <EmptyState
          icon={FlaskConical}
          headline="No evaluation data"
          description="Generate a synthetic dataset and run detection to inspect precision and recall."
        />
      </div>
    );
  }

  const activeRows = reviewTab === 'fp' ? evalData.falsePositives : evalData.falseNegatives;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-5"
    >
      {/* Header */}
      <header className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#c4f135]">
            // EVALUATION LAB
          </div>
          <h1 className="font-display text-3xl tracking-tight text-white md:text-4xl">
            Detector performance
          </h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Measure precision, recall, F1, and false-positive trade-offs live against synthetic
            ground truth.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0b121c]/80 px-3.5 py-1.5 font-mono text-xs text-ink-muted">
          <span className="h-2 w-2 rounded-full bg-[#c4f135] shadow-[0_0_8px_#c4f135]" />
          <span>{`Threshold: ${threshold}`}</span>
        </div>
      </header>

      {/* 4 Glowing Metric Cards */}
      <MetricsHeroRow
        precision={evalData.precision}
        recall={evalData.recall}
        f1={evalData.f1}
        fpr={evalData.fpr}
      />

      {/* 2-Column Command Layout: 3D Confusion Matrix left | Threshold + Error Analysis right */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-6">
          <ConfusionMatrix tp={evalData.tp} fp={evalData.fp} fn={evalData.fn} tn={evalData.tn} />
        </div>

        <div className="flex flex-col gap-5 lg:col-span-6">
          <ThresholdSlider
            threshold={threshold}
            onChange={setThreshold}
            flaggedCount={evalData.flaggedCount}
            totalCount={evalData.totalCount}
          />

          {/* Error Review Table */}
          <div className="flex-1 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#08121f]/85 p-5 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-3">
              <div>
                <h3 className="font-display text-lg text-white">Error analysis</h3>
                <p className="text-xs text-ink-muted">
                  Inspect the top false alarms or missed mule accounts at this cutoff
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#070b11]/70 p-1">
                <button
                  type="button"
                  onClick={() => setReviewTab('fp')}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] transition-all ${
                    reviewTab === 'fp'
                      ? 'bg-amber-400 font-semibold text-[#070b11]'
                      : 'text-ink-muted hover:text-white'
                  }`}
                >
                  {`False alarms (${evalData.fp})`}
                </button>
                <button
                  type="button"
                  onClick={() => setReviewTab('fn')}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] transition-all ${
                    reviewTab === 'fn'
                      ? 'bg-rose-400 font-semibold text-[#070b11]'
                      : 'text-ink-muted hover:text-white'
                  }`}
                >
                  {`Missed mules (${evalData.fn})`}
                </button>
              </div>
            </div>

            {activeRows.length === 0 ? (
              <p className="py-10 text-center text-xs text-ink-muted">
                Zero accounts in this category at threshold {threshold}.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[460px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-white/[0.06] font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      <th className="py-2 pr-3">Account ID</th>
                      <th className="py-2 pr-3">Bank</th>
                      <th className="py-2 pr-3">Score</th>
                      <th className="py-2 pr-3">Level</th>
                      <th className="py-2">Primary signal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04] text-xs">
                    {activeRows.slice(0, 8).map((row) => (
                      <tr key={row.id} className="transition-colors hover:bg-white/[0.03]">
                        <td className="py-2 pr-3 font-mono font-medium text-white">{row.id}</td>
                        <td className="py-2 pr-3 text-ink-muted">{row.bankName}</td>
                        <td className="py-2 pr-3 font-mono text-white tabular-nums">
                          {formatCount(row.score, { maximumFractionDigits: 1 })}
                        </td>
                        <td className="py-2 pr-3">
                          <RiskBadge level={row.level} />
                        </td>
                        <td className="py-2 text-ink-muted">{row.topReason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}