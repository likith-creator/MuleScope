import { Link } from 'react-router-dom';
import { RiskBadge, SectionHeader, Tag } from '../ui';
import { formatInr } from '../../lib/format';
import { defaultConfig } from '../../lib/detection/config';
import type { RiskCluster, RiskLevel } from '../../types/detection';

interface DetectedRingsProps {
  clusters: RiskCluster[];
  bankNameById: Record<string, string>;
  bankColorById: Record<string, string>;
}

const MAX_ROWS = 6;

function levelFromScore(score: number): RiskLevel {
  if (score >= defaultConfig.thresholds.high) return 'high';
  if (score >= defaultConfig.thresholds.medium) return 'medium';
  return 'low';
}

export function DetectedRings({ clusters, bankNameById, bankColorById }: DetectedRingsProps) {
  const visible = clusters.slice(0, MAX_ROWS);

  return (
    <section className="space-y-4">
      <SectionHeader title="Detected rings" />

      {clusters.length === 0 ? (
        <p className="text-sm text-ink-muted">
          No rings cleared the cluster threshold in this run.
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((cluster) => (
            <li key={cluster.id}>
              <Link
                to={`/app/investigations?cluster=${cluster.id}`}
                className="block rounded-card border border-line bg-surface p-4 transition-colors hover:border-white/20"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm text-ink">{cluster.id}</span>
                  <Tag tone="accent">{cluster.inferredPattern}</Tag>
                  <span className="font-mono text-xs text-ink-muted">
                    {cluster.size} accounts
                  </span>
                  <span className="flex items-center gap-1 text-xs text-ink-muted">
                    <span className="font-mono">{cluster.bankIds.length} banks</span>
                    {cluster.bankIds.map((bankId) => (
                      <span
                        key={bankId}
                        title={bankNameById[bankId] ?? bankId}
                        className="inline-block h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: bankColorById[bankId] ?? '#9A9CA3' }}
                      />
                    ))}
                  </span>
                  <span className="font-mono text-xs text-ink-muted">
                    {formatInr(cluster.totalFlow)}
                  </span>
                  <span className="ml-auto flex items-center gap-2">
                    <RiskBadge level={levelFromScore(cluster.maxScore)} />
                    <span className="font-mono text-xs text-ink-muted">
                      avg {cluster.avgScore} · max {cluster.maxScore}
                    </span>
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-muted">{cluster.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div>
        <Link
          to="/app/network"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-transparent px-5 text-sm text-ink transition duration-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-base"
        >
          View all rings
        </Link>
      </div>
    </section>
  );
}
