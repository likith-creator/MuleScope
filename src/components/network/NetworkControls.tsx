import type { ReactElement } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { cn } from '../../lib/cn';
import { MAX_VISIBLE_NODES, type FlagFilter, type NetworkFilters } from './graphModel';
import type { RiskCluster } from '../../types/detection';

export interface NetworkControlsProps {
  filters: NetworkFilters;
  onChange: (next: NetworkFilters) => void;
  banks: { id: string; name: string }[];
  clusters: RiskCluster[];
  visibleNodes: number;
  visibleEdges: number;
  capped: boolean;
  matchingCount: number;
  onReset: () => void;
}

const LEVEL_OPTIONS: { level: FlagFilter; label: string }[] = [
  { level: 'all', label: 'All' },
  { level: 'flagged', label: 'Flagged (Med+High)' },
  { level: 'high', label: 'High only' },
];

const SELECT_CLASS =
  'h-9 rounded-xl border border-white/[0.1] bg-[#0b1320]/90 px-3 text-xs text-ink font-body backdrop-blur-md transition-colors hover:border-white/[0.2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4f135]/60';

interface ToggleProps {
  label: string;
  checked: boolean;
  onToggle: () => void;
}

function Toggle({ label, checked, onToggle }: ToggleProps): ReactElement {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="group inline-flex h-8 items-center gap-2.5 rounded-xl px-1.5 text-xs font-body text-ink-muted transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4f135]/60"
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex h-4 w-8 shrink-0 items-center rounded-full border transition-all duration-200',
          checked
            ? 'border-[#c4f135]/70 bg-[#c4f135] shadow-[0_0_12px_rgba(196,241,53,0.45)]'
            : 'border-white/[0.14] bg-white/[0.06]',
        )}
      >
        <span
          className={cn(
            'absolute h-3 w-3 rounded-full transition-all duration-200',
            checked ? 'left-[17px] bg-[#070b11]' : 'left-0.5 bg-slate-400',
          )}
        />
      </span>
      <span className={checked ? 'text-white' : 'text-ink-muted group-hover:text-ink'}>
        {label}
      </span>
    </button>
  );
}

export function NetworkControls({
  filters,
  onChange,
  banks,
  clusters,
  visibleNodes,
  visibleEdges,
  capped,
  matchingCount,
  onReset,
}: NetworkControlsProps): ReactElement {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#09121e]/85 p-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.4)] backdrop-blur-xl">
      {/* Row 1: Search, Risk Pills, Dropdowns, Show hubs */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            aria-label="Search by account ID"
            placeholder="Search ACC-…"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            className="h-9 w-44 rounded-xl border border-white/[0.1] bg-[#070b11]/80 pl-8 pr-3 font-mono text-xs text-white placeholder:text-ink-muted focus-visible:border-[#c4f135]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4f135]/40"
          />
        </div>

        <div
          role="radiogroup"
          aria-label="Risk level"
          className="flex flex-wrap items-center gap-1 rounded-full border border-white/[0.08] bg-[#070b11]/60 p-1"
        >
          {LEVEL_OPTIONS.map((opt) => {
            const active = filters.level === opt.level;
            return (
              <button
                key={opt.level}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange({ ...filters, level: opt.level })}
                className={cn(
                  'h-7 rounded-full px-3 text-xs font-body transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4f135]/60',
                  active
                    ? 'bg-[#c4f135] font-semibold text-[#070b11] shadow-[0_0_16px_rgba(196,241,53,0.45)]'
                    : 'text-ink-muted hover:text-white',
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <select
          aria-label="Filter by bank"
          value={filters.bankId}
          onChange={(e) => onChange({ ...filters, bankId: e.target.value })}
          className={SELECT_CLASS}
        >
          <option value="all">All banks</option>
          {banks.map((bank) => (
            <option key={bank.id} value={bank.id}>
              {bank.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Select ring"
          value={filters.clusterId}
          onChange={(e) => onChange({ ...filters, clusterId: e.target.value })}
          className={SELECT_CLASS}
        >
          <option value="all">All rings</option>
          {clusters.map((cluster) => (
            <option key={cluster.id} value={cluster.id}>
              {`${cluster.id} · ${cluster.size} accounts`}
            </option>
          ))}
        </select>

        <div className="ml-auto flex items-center">
          <Toggle
            label="Show hubs"
            checked={filters.showHubs}
            onToggle={() => onChange({ ...filters, showHubs: !filters.showHubs })}
          />
        </div>
      </div>

      {/* Row 2: Flow toggles, Reset view, Live cap warning */}
      <div className="flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-2.5">
        <Toggle
          label="Cross-bank edges only"
          checked={filters.crossBankOnly}
          onToggle={() => onChange({ ...filters, crossBankOnly: !filters.crossBankOnly })}
        />
        <Toggle
          label="Expand all"
          checked={filters.expandAll}
          onToggle={() => onChange({ ...filters, expandAll: !filters.expandAll })}
        />

        {capped ? (
          <span className="font-mono text-[11px] text-amber-300/90">
            {`showing ${MAX_VISIBLE_NODES} of ${matchingCount} matching; narrow filters to see more`}
          </span>
        ) : (
          <span className="hidden font-mono text-[11px] text-ink-muted sm:inline">
            {`${visibleNodes} nodes · ${visibleEdges} edges`}
          </span>
        )}

        <button
          type="button"
          onClick={onReset}
          className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 text-xs font-medium text-ink transition-colors hover:border-[#c4f135]/40 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4f135]/60"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset view
        </button>
      </div>
    </div>
  );
}