import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { RiskBadge, SectionHeader, Tag } from '../ui';
import { formatInr } from '../../lib/format';
import type { OverviewData } from '../../lib/overview';

interface TopAccountsTableProps {
  rows: OverviewData['topAccounts'];
  tiebreakCaption?: string | null;
}

type Row = OverviewData['topAccounts'][number];

function barClass(level: Row['level']): string {
  if (level === 'high') return 'bg-gradient-to-r from-rose-500/80 to-risk-high';
  if (level === 'medium') return 'bg-gradient-to-r from-amber/70 to-risk-medium';
  return 'bg-ink-muted/40';
}

export function TopAccountsTable({ rows, tiebreakCaption }: TopAccountsTableProps) {
  const reduceMotion = useReducedMotion();

  return (
    <section className="space-y-4">
      <SectionHeader title="Top 10 riskiest accounts" />
      {tiebreakCaption ? (
        <p className="font-mono text-xs text-ink-muted">{tiebreakCaption}</p>
      ) : null}

      <div className="overflow-x-auto rounded-card border border-line bg-surface/90 backdrop-blur-sm">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <caption className="sr-only">Top 10 riskiest accounts</caption>
          <thead>
            <tr className="border-b border-line bg-white/[0.02] font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
              <th scope="col" className="w-12 px-4 py-3 font-medium">
                Rank
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                Account
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                Bank
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                Level
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                Score
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Top reason
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                Ring
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                Reasons
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                Ring volume
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-ink-muted">
                  No accounts scored yet.
                </td>
              </tr>
            ) : (
              rows.map((row, i) => {
                const rowContent = (
                  <>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                      {String(i + 1).padStart(2, '0')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Link
                        to={`/app/investigations?account=${row.accountId}`}
                        className="font-mono text-xs font-medium text-ink underline-offset-4 transition-colors hover:text-accent hover:underline"
                      >
                        {row.accountId}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-muted">
                      {row.bankName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="inline-flex whitespace-nowrap">
                        <RiskBadge level={row.level} />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 font-mono text-xs font-semibold tabular-nums text-ink">
                          {row.score}
                        </span>
                        <div
                          className="h-1.5 w-16 overflow-hidden rounded-full bg-white/[0.06]"
                          aria-hidden="true"
                        >
                          <div
                            className={`h-full rounded-full ${barClass(row.level)}`}
                            style={{ width: `${Math.max(0, Math.min(100, row.score))}%` }}
                          />
                        </div>
                        {row.rawScore !== null && row.rawScore > row.score ? (
                          <span className="font-mono text-[10px] tabular-nums text-ink-muted/80">
                            raw {row.rawScore.toFixed(1)}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">
                      {row.topReasonLabel ?? 'No reason flagged'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {row.clusterId ? (
                        <span className="inline-flex whitespace-nowrap">
                          <Tag tone="neutral">{row.clusterId}</Tag>
                        </span>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-ink-muted">
                      {row.reasonCount}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-medium tabular-nums text-ink">
                      {row.clusterTotalFlow === null ? '—' : formatInr(row.clusterTotalFlow)}
                    </td>
                  </>
                );

                if (reduceMotion) {
                  return (
                    <tr
                      key={row.accountId}
                      className="transition-colors hover:bg-white/[0.03]"
                    >
                      {rowContent}
                    </tr>
                  );
                }

                return (
                  <motion.tr
                    key={row.accountId}
                    initial={{ opacity: 0, y: 6 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.03, duration: 0.25, ease: 'easeOut' }}
                    className="transition-colors hover:bg-white/[0.03]"
                  >
                    {rowContent}
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}