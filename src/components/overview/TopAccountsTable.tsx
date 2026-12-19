import { Link } from 'react-router-dom';
import { RiskBadge, SectionHeader, Tag } from '../ui';
import { formatInr } from '../../lib/format';
import type { OverviewData } from '../../lib/overview';

interface TopAccountsTableProps {
  rows: OverviewData['topAccounts'];
  tiebreakCaption?: string | null;
}

type Row = OverviewData['topAccounts'][number];

function barClass(level: Row['level']): string {
  if (level === 'high') return 'bg-risk-high';
  if (level === 'medium') return 'bg-risk-medium';
  return 'bg-ink-muted/40';
}

export function TopAccountsTable({ rows, tiebreakCaption }: TopAccountsTableProps) {
  return (
    <section className="space-y-4">
      <SectionHeader title="Top 10 riskiest accounts" />
      {tiebreakCaption ? (
        <p className="font-mono text-xs text-ink-muted">{tiebreakCaption}</p>
      ) : null}

      <div className="overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <caption className="sr-only">Top 10 riskiest accounts</caption>
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-muted">
              <th scope="col" className="px-4 py-3 font-medium">Rank</th>
              <th scope="col" className="px-4 py-3 font-medium">Account</th>
              <th scope="col" className="px-4 py-3 font-medium">Bank</th>
              <th scope="col" className="px-4 py-3 font-medium">Level</th>
              <th scope="col" className="px-4 py-3 font-medium">Score</th>
              <th scope="col" className="px-4 py-3 font-medium">Top reason</th>
              <th scope="col" className="px-4 py-3 font-medium">Ring</th>
              <th scope="col" className="px-4 py-3 font-medium">Reasons</th>
              <th scope="col" className="px-4 py-3 font-medium">Ring volume</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-ink-muted">
                  No accounts scored yet.
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr
                  key={row.accountId}
                  className="border-b border-line transition-colors last:border-b-0 hover:border-white/20"
                >
                  <td className="px-4 py-3 font-mono text-ink-muted">{i + 1}</td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/app/investigations?account=${row.accountId}`}
                      className="font-mono text-ink underline-offset-4 hover:underline"
                    >
                      {row.accountId}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{row.bankName}</td>
                  <td className="px-4 py-3">
                    <RiskBadge level={row.level} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-ink">{row.score}</span>
                      <div className="h-1 w-20 overflow-hidden rounded-full bg-white/5" aria-hidden="true">
                        <div
                          className={`h-full ${barClass(row.level)}`}
                          style={{ width: `${Math.max(0, Math.min(100, row.score))}%` }}
                        />
                      </div>
                    </div>
                    {row.rawScore !== null && row.rawScore > row.score ? (
                      <p className="mt-1 font-mono text-[11px] text-ink-muted">raw {row.rawScore.toFixed(1)}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
                    {row.topReasonLabel ?? 'No reason flagged'}
                  </td>
                  <td className="px-4 py-3">
                    {row.clusterId ? (
                      <Tag tone="neutral">{row.clusterId}</Tag>
                    ) : (
                      <span className="text-ink-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-ink-muted">{row.reasonCount}</td>
                  <td className="px-4 py-3 font-mono text-ink-muted">
                    {row.clusterTotalFlow === null ? '—' : formatInr(row.clusterTotalFlow)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
