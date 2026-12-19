import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FolderSearch } from 'lucide-react';
import { Skeleton } from '../components/ui';
import { EmptyState } from './EmptyState';
import { AccountQueue, type QueueItem } from '../components/investigations/AccountQueue';
import { CaseSummaryCard } from '../components/investigations/CaseSummaryCard';
import { FundFlowTrace, type FlowEntry } from '../components/investigations/FundFlowTrace';
import { useDatasetStore } from '../store/datasetStore';
import { useDetectionStore } from '../store/detectionStore';
import { RingVortexChart } from '../components/investigations/RingVortexChart';
const MAX_FLOW_ENTRIES = 16;

export default function InvestigationsPage(): ReactElement {
  const dataset = useDatasetStore((s) => s.dataset);
  const output = useDetectionStore((s) => s.output);
  const reduceMotion = useReducedMotion() ?? false;

  const bankMap = useMemo(() => {
    const map = new Map<string, { name: string; color: string }>();
    if (dataset !== null) {
      for (const b of dataset.banks) {
        map.set(b.id, { name: b.name, color: b.color });
      }
    }
    return map;
  }, [dataset]);

  const queueItems: QueueItem[] = useMemo(() => {
    if (dataset === null || output === null) return [];
    const items: QueueItem[] = [];
    for (const acc of dataset.accounts) {
      const res = output.results[acc.id];
      if (!res || res.level === 'low') continue;
      const bank = bankMap.get(acc.bankId);
      items.push({
        id: acc.id,
        bankName: bank?.name ?? acc.bankId,
        bankColor: bank?.color ?? '#38bdf8',
        score: res.score,
        level: res.level,
        clusterId: res.clusterId ?? null,
        reasonCount: res.reasons.length,
        isProtected: res.protections.length > 0,
      });
    }
    return items.sort((a, b) => b.score - a.score);
  }, [dataset, output, bankMap]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeId =
    selectedId !== null && queueItems.some((q) => q.id === selectedId)
      ? selectedId
      : (queueItems[0]?.id ?? null);

  const accountMap = useMemo(() => {
    const map = new Map<string, string>();
    if (dataset !== null) {
      for (const acc of dataset.accounts) {
        map.set(acc.id, acc.bankId);
      }
    }
    return map;
  }, [dataset]);

  const { flowEntries, totalInflow, totalOutflow } = useMemo(() => {
    if (dataset === null || activeId === null) {
      return { flowEntries: [] as FlowEntry[], totalInflow: 0, totalOutflow: 0 };
    }
    const activeBank = accountMap.get(activeId);
    const matching: FlowEntry[] = [];
    let inflow = 0;
    let outflow = 0;

    for (const tx of dataset.transactions) {
      if (tx.from === activeId) {
        outflow += tx.amount;
        const cpBankId = accountMap.get(tx.to) ?? '';
        matching.push({
          id: tx.id,
          direction: 'out',
          counterpartyId: tx.to,
          counterpartyBank: bankMap.get(cpBankId)?.name ?? cpBankId,
          amount: tx.amount,
          timestamp: String(tx.timestamp).slice(0, 16).replace('T', ' '),
          crossBank: cpBankId !== activeBank,
        });
      } else if (tx.to === activeId) {
        inflow += tx.amount;
        const cpBankId = accountMap.get(tx.from) ?? '';
        matching.push({
          id: tx.id,
          direction: 'in',
          counterpartyId: tx.from,
          counterpartyBank: bankMap.get(cpBankId)?.name ?? cpBankId,
          amount: tx.amount,
          timestamp: String(tx.timestamp).slice(0, 16).replace('T', ' '),
          crossBank: cpBankId !== activeBank,
        });
      }
    }

    matching.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
    return {
      flowEntries: matching.slice(0, MAX_FLOW_ENTRIES),
      totalInflow: inflow,
      totalOutflow: outflow,
    };
  }, [dataset, activeId, accountMap, bankMap]);

  if (dataset === null || output === null) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <Skeleton width="35%" height={36} />
        <Skeleton width="100%" height={420} />
      </div>
    );
  }

  if (queueItems.length === 0 || activeId === null) {
    return (
      <div className="flex flex-col gap-8">
        <h1 className="font-display text-3xl text-white">Case queue</h1>
        <EmptyState
          icon={FolderSearch}
          headline="No flagged accounts"
          description="Run detection or lower the risk threshold to populate the investigation queue."
        />
      </div>
    );
  }

  const activeItem = queueItems.find((q) => q.id === activeId) ?? queueItems[0]!;
  const activeResult = output.results[activeItem.id]!;
  const cluster =
    activeItem.clusterId !== null
      ? output.clusters.find((c) => c.id === activeItem.clusterId)
      : undefined;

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
            // INVESTIGATIONS
          </div>
          <h1 className="font-display text-3xl tracking-tight text-white md:text-4xl">
            Case queue
          </h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Inspect flagged accounts, verify triggered reason codes, trace cross-bank hops, and copy
            executive case briefs.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0b121c]/80 px-3.5 py-1.5 font-mono text-xs text-ink-muted">
          <span className="h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_8px_#fb7185]" />
          <span>{`${queueItems.length} flagged cases`}</span>
        </div>
      </header>

      {/* Master-Detail Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-4 xl:col-span-3">
          <AccountQueue items={queueItems} selectedId={activeItem.id} onSelect={setSelectedId} />
        </div>

<div className="flex flex-col gap-5 lg:col-span-8 xl:col-span-9">
          <CaseSummaryCard
            accountId={activeItem.id}
            bankName={activeItem.bankName}
            bankColor={activeItem.bankColor}
            result={activeResult}
            clusterId={activeItem.clusterId}
            clusterSize={cluster?.accountIds.length ?? null}
            clusterInferredPattern={cluster?.inferredPattern ?? null}
            totalInflow={totalInflow}
            totalOutflow={totalOutflow}
          />

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <RingVortexChart
              centerAccountId={activeItem.id}
              bankName={activeItem.bankName}
              entries={flowEntries}
            />
            <FundFlowTrace entries={flowEntries} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}