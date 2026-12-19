import { useMemo } from 'react';
import { Button, SectionHeader, Skeleton, StatTile } from '../components/ui';
import { computeDatasetStats } from '../lib/data';
import { useDatasetStore } from '../store/datasetStore';

export default function OverviewPage() {
  const { dataset, loading, regenerate } = useDatasetStore();
  const stats = useMemo(() => (dataset ? computeDatasetStats(dataset) : null), [dataset]);

  return (
    <div className="flex flex-col gap-8">
      <SectionHeader eyebrow="Overview" title="Network posture" />
      {loading || stats === null ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} width="100%" height={96} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatTile label="Accounts" value={stats.accounts} />
          <StatTile label="Transactions" value={stats.transactions} />
          <StatTile
            label="Cross-bank share"
            value={stats.crossBankShare * 100}
            decimals={1}
            suffix="%"
          />
          <StatTile label="Banks" value={stats.banks} />
        </div>
      )}
      <div>
        <Button variant="ghost" size="sm" onClick={() => regenerate()}>
          Regenerate dataset
        </Button>
      </div>
    </div>
  );
}
