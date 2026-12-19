import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Button, RiskBadge, Skeleton } from '../components/ui';
import { NetworkCanvas } from '../components/network/NetworkCanvas';
import { NetworkControls } from '../components/network/NetworkControls';
import { NodePreviewPanel } from '../components/network/NodePreviewPanel';
import {
  DEFAULT_FILTERS,
  buildNetworkModel,
  selectVisible,
  type GraphNode,
  type NetworkFilters,
} from '../components/network/graphModel';
import { formatCount } from '../lib/format';
import { useDatasetStore } from '../store/datasetStore';
import { useDetectionStore } from '../store/detectionStore';

interface HoverState {
  node: GraphNode;
  x: number;
  y: number;
}

export default function NetworkPage(): ReactElement {
  const dataset = useDatasetStore((s) => s.dataset);
  const output = useDetectionStore((s) => s.output);
  const reduceMotion = useReducedMotion() ?? false;

  const model = useMemo(
    () => (dataset !== null && output !== null ? buildNetworkModel(dataset, output) : null),
    [dataset, output],
  );

  const [filters, setFilters] = useState<NetworkFilters>(DEFAULT_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightOn, setHighlightOn] = useState(false);
  const [hover, setHover] = useState<HoverState | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const graph = useMemo(
    () => (model !== null ? selectVisible(model, filters) : null),
    [model, filters],
  );

  if (output === null || model === null || graph === null) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <Skeleton width="40%" height={36} />
        <Skeleton width="100%" height={56} />
        <Skeleton width="100%" height={520} />
      </div>
    );
  }

  const selectedNode: GraphNode | null =
    selectedId !== null ? (model.nodeById.get(selectedId) ?? null) : null;
  const result = selectedNode !== null ? (output.results[selectedNode.id] ?? null) : null;
  const highlightClusterId =
    highlightOn && selectedNode !== null ? selectedNode.clusterId : null;

  const cluster =
    selectedNode !== null && selectedNode.clusterId !== null
      ? model.clusters.find((c) => c.id === selectedNode.clusterId)
      : undefined;
  const clusterSize = cluster?.accountIds.length ?? null;
  const clusterInferredPattern = cluster?.inferredPattern ?? null;

  const handleReset = (): void => {
    setFilters(DEFAULT_FILTERS);
    setSelectedId(null);
    setHighlightOn(false);
    setResetKey((k) => k + 1);
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-5"
    >
      {/* Header */}
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#c4f135]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#c4f135] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#c4f135]" />
            </span>
            // LIVE GRAPH
          </div>
          <h1 className="font-display text-3xl tracking-tight text-white md:text-4xl">
            Network Explorer
          </h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Flagged accounts and their direct counterparties. Drag to pan, scroll to zoom, select an
            account to inspect it.
          </p>
        </div>

        {/* Inline live metrics strip */}
        <div className="flex flex-wrap items-center gap-2.5">
          {[
            { label: 'NODES', value: String(graph.nodes.length) },
            { label: 'EDGES', value: String(graph.edges.length) },
            { label: 'RUNTIME', value: `${Math.round(output.runtimeMs)} ms` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex min-w-[78px] flex-col rounded-xl border border-white/[0.08] bg-[#0b121c]/80 px-3.5 py-2 backdrop-blur-md"
            >
              <span className="font-mono text-base font-semibold text-white tabular-nums">
                {stat.value}
              </span>
              <span className="font-mono text-[10px] tracking-[0.14em] text-ink-muted">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </header>

      {/* Controls Bar */}
      <NetworkControls
        filters={filters}
        onChange={setFilters}
        banks={model.banks}
        clusters={model.clusters}
        visibleNodes={graph.nodes.length}
        visibleEdges={graph.edges.length}
        capped={graph.capped}
        matchingCount={graph.matchingCount}
        onReset={handleReset}
      />

      {/* Graph Stage */}
      <div className="relative min-h-[540px] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070b11]/90 shadow-[0_16px_60px_rgba(0,0,0,0.55)]">
        {/* Top-left live pill badge */}
        <div className="pointer-events-none absolute left-4 top-4 z-20 flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#0b1320]/85 px-3 py-1 font-mono text-[11px] text-ink backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-[#c4f135] shadow-[0_0_8px_#c4f135]" />
          <span>{`${graph.nodes.length} NODES · ${graph.edges.length} EDGES`}</span>
        </div>

        {/* Bottom-left legend pill */}
        <div className="pointer-events-none absolute bottom-4 left-4 z-20 hidden items-center gap-4 rounded-full border border-white/[0.08] bg-[#0b1320]/85 px-3.5 py-1.5 font-mono text-[11px] text-ink-muted backdrop-blur-md sm:flex">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#ff4d4d] shadow-[0_0_8px_#ff4d4d]" />
            High risk
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#f5a623] shadow-[0_0_8px_#f5a623]" />
            Medium risk
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-[2px] w-4 border-t border-dashed border-emerald-400" />
            Cross-bank flow
          </span>
        </div>

        {graph.nodes.length === 0 ? (
          <div className="flex min-h-[540px] flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="text-sm text-ink-muted">No accounts match these filters.</p>
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Reset filters
            </Button>
          </div>
        ) : (
          <div className="relative h-full w-full">
            <NetworkCanvas
              graph={graph}
              selectedId={selectedId}
              highlightClusterId={highlightClusterId}
              onSelect={(id) => {
                setSelectedId(id);
                setHighlightOn(false);
              }}
              onHover={(node, x, y) => setHover(node ? { node, x, y } : null)}
              resetKey={resetKey}
            />

            {/* Hover Tooltip */}
            {hover !== null && (
              <div
                className="pointer-events-none absolute z-30 space-y-1 rounded-xl border border-white/[0.12] bg-[#0b1320]/95 px-3 py-2 text-xs text-ink shadow-2xl backdrop-blur-md"
                style={{ left: hover.x + 14, top: hover.y + 14 }}
              >
                <p className="break-all font-mono font-medium text-white">{hover.node.id}</p>
                <p className="text-ink-muted">{hover.node.bankName}</p>
                <p className="font-mono text-ink-muted">
                  {`score ${formatCount(hover.node.score, { maximumFractionDigits: 1 })}`}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <RiskBadge level={hover.node.level} />
                  {hover.node.clusterId !== null && (
                    <span className="font-mono text-[10px] text-cyan-300">
                      {hover.node.clusterId}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Floating Selected Account Drawer */}
        <AnimatePresence>
          {selectedNode !== null && (
            <motion.div
              key={selectedNode.id}
              initial={reduceMotion ? false : { opacity: 0, x: 20, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: 20, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-4 top-4 z-30 w-[calc(100%-2rem)] max-w-[300px]"
            >
              <NodePreviewPanel
                node={selectedNode}
                result={result}
                clusterSize={clusterSize}
                clusterInferredPattern={clusterInferredPattern}
                onHighlightCluster={() => setHighlightOn(true)}
                onClose={() => {
                  setSelectedId(null);
                  setHighlightOn(false);
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}