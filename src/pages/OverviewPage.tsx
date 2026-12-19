import { useMemo } from 'react';
import { Button, RiskBadge, SectionHeader, Skeleton, StatTile } from '../components/ui';
import { computeDatasetStats } from '../lib/data';
import { useDatasetStore } from '../store/datasetStore';
import { useDetectionStore } from '../store/detectionStore';

export default function OverviewPage() {
  const { dataset, loading, regenerate } = useDatasetStore();
  const stats = useMemo(() => (dataset ? computeDatasetStats(dataset) : null), [dataset]);
  const output = useDetectionStore((state) => state.output);

  // Account id -> bank name, resolved through dataset.banks by bankId.
  const bankNameByAccount = useMemo(() => {
    const bankNames = new Map<string, string>((dataset?.banks ?? []).map((bank) => [bank.id, bank.name] as const));
    return new Map<string, string>(
      (dataset?.accounts ?? []).map((account) => [account.id, bankNames.get(account.bankId) ?? account.bankId] as const),
    );
  }, [dataset]);

  const topRisk = useMemo(() => {
    if (output === null) return [];
    return Object.values(output.results)
      .sort((a, b) => b.score - a.score || a.accountId.localeCompare(b.accountId))
      .slice(0, 10);
  }, [output]);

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
      {output === null ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} width="100%" height={96} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatTile label="Accounts flagged" value={output.stats.flaggedHigh + output.stats.flaggedMedium} />
          <StatTile label="Rings detected" value={output.stats.clustersFound} />
        </div>
      )}
      <section className="flex flex-col gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
          Top 10 riskiest accounts
        </p>
        {output === null ? (
          <Skeleton width="100%" height={240} />
        ) : (
          <ol className="flex flex-col divide-y divide-line">
            {topRisk.map((result) => (
              <li
                key={result.accountId}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-left text-sm"
              >
                <span className="font-mono text-ink">{result.accountId}</span>
                <span className="text-ink-muted">{bankNameByAccount.get(result.accountId) ?? ''}</span>
                <RiskBadge level={result.level} />
                <span className="font-mono tabular-nums text-ink">{result.score}</span>
                <span className="text-ink-muted">{result.reasons[0]?.label ?? 'No reason flagged'}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      <div>
        <Button variant="ghost" size="sm" onClick={() => regenerate()}>
          Regenerate dataset
        </Button>
      </div>
    </div>
  );
}

