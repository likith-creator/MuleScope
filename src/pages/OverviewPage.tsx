import { useMemo, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Skeleton } from '../components/ui';
import { OverviewHeader } from '../components/overview/OverviewHeader';
import { KpiStrip } from '../components/overview/KpiStrip';
import { ScoreDistribution } from '../components/overview/ScoreDistribution';
import { FlaggedByBank } from '../components/overview/FlaggedByBank';
import { DetectedRings } from '../components/overview/DetectedRings';
import { ContrastPanel } from '../components/overview/ContrastPanel';
import { TopAccountsTable } from '../components/overview/TopAccountsTable';
import { memoizedOverview } from '../lib/overview';
import { useDatasetStore } from '../store/datasetStore';
import { useDetectionStore } from '../store/detectionStore';

const STAGGER_STEP = 0.06;

interface RevealProps {
  index: number;
  children: ReactNode;
}

/** Staggered fade-up wrapper. Renders a plain div when the user prefers reduced motion. */
function Reveal({ index, children }: RevealProps) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) {
    return <div>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * STAGGER_STEP, duration: 0.4, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-12">
      <Skeleton width="100%" height={112} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} width="100%" height={96} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
        <Skeleton width="100%" height={320} />
        <Skeleton width="100%" height={320} />
      </div>
    </div>
  );
}

export default function OverviewPage() {
  const dataset = useDatasetStore((s) => s.dataset);
  const regenerate = useDatasetStore((s) => s.regenerate);
  const output = useDetectionStore((s) => s.output);

  // Bank id -> bank name, used by the ring cards.
  const bankNameById = useMemo(
    (): Record<string, string> =>
      Object.fromEntries((dataset?.banks ?? []).map((b) => [b.id, b.name] as const)),
    [dataset?.banks],
  );

  // Bank id -> bank colour, so ring dots match the bank list.
  const bankColorById = useMemo(
    (): Record<string, string> =>
      Object.fromEntries((dataset?.banks ?? []).map((b) => [b.id, b.color] as const)),
    [dataset?.banks],
  );

  if (dataset === null || output === null) {
    return (
      <div className="mx-auto w-full max-w-6xl">
        <OverviewSkeleton />
      </div>
    );
  }

  const data = memoizedOverview(dataset, output);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12">
      <Reveal index={0}>
        <OverviewHeader data={data} onRegenerate={regenerate} />
      </Reveal>

      <Reveal index={1}>
        <KpiStrip data={data} />
      </Reveal>

      <Reveal index={2}>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
          <ScoreDistribution data={data} />
          <FlaggedByBank data={data} />
        </div>
      </Reveal>

      <Reveal index={3}>
        <DetectedRings
          clusters={data.topClusters}
          bankNameById={bankNameById}
          bankColorById={bankColorById}
        />
      </Reveal>

      <Reveal index={4}>
        <ContrastPanel legit={data.contrastLegit} mule={data.contrastMule} />
      </Reveal>

      <Reveal index={5}>
        <TopAccountsTable rows={data.topAccounts} tiebreakCaption={data.tiebreakCaption} />
      </Reveal>
    </div>
  );
}
