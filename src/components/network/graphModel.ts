/**
 * Pure graph model for the Network Graph Explorer.
 * Inputs are the Dataset (banks, accounts, transactions) and DetectionOutput only.
 * Ground-truth fields (groundTruth, hardNegatives, rings) are never read here.
 * Synthetic, fictional data only.
 */
import { buildAdjacency } from '../../lib/data';
import type { AccountKind, Bank, Dataset } from '../../types/data';
import type { DetectionOutput, RiskCluster, RiskLevel, RiskResult } from '../../types/detection';

export type FlagFilter = 'all' | 'flagged' | 'high';

export interface NetworkFilters {
  query: string;
  level: FlagFilter;
  /** 'all' means no bank filter. */
  bankId: string;
  /** 'all' means no cluster filter. */
  clusterId: string;
  showHubs: boolean;
  crossBankOnly: boolean;
  expandAll: boolean;
}

export const DEFAULT_FILTERS: NetworkFilters = {
  query: '',
  level: 'flagged',
  bankId: 'all',
  clusterId: 'all',
  showHubs: true,
  crossBankOnly: false,
  expandAll: false,
};

export const MAX_VISIBLE_NODES = 400;

export interface GraphNode {
  id: string;
  bankId: string;
  bankName: string;
  bankColor: string;
  kind: AccountKind;
  level: RiskLevel;
  score: number;
  clusterId: string | null;
  /** kind !== 'individual' */
  isHub: boolean;
  /** Result exists, level is 'low', and at least one protection applies. */
  isProtected: boolean;
  /** Number of distinct counterparties. */
  degree: number;
  x: number;
  y: number;
}

export interface GraphEdge {
  /** `${from}>${to}` */
  key: string;
  from: string;
  to: string;
  count: number;
  totalAmount: number;
  crossBank: boolean;
}

export interface NetworkModel {
  nodes: GraphNode[];
  nodeById: Map<string, GraphNode>;
  edges: GraphEdge[];
  /** Undirected adjacency over all accounts' edges. */
  neighbours: Map<string, Set<string>>;
  banks: { id: string; name: string }[];
  clusters: RiskCluster[];
}

export interface VisibleGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  adjacent: Map<string, Set<string>>;
  seedCount: number;
  matchingCount: number;
  capped: boolean;
}

const NO_BANK_COLOR = '#94a3b8';
const LAYOUT_SEED = 7;
const LAYOUT_ITERATIONS = 180;
const GROUP_RADIUS = 420;
const MEMBER_RADIUS = 90;
const REPULSION = 2200;
const MAX_REPULSION = 60;
const REST_LENGTH = 55;
const SPRING = 0.02;
const GRAVITY = 0.004;
const MAX_STEP = 25;
const COOL_END = 0.05;
const MIN_DIST = 1e-6;
const JITTER = 1e-3;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function compareIds(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function buildNetworkModel(dataset: Dataset, output: DetectionOutput): NetworkModel {
  const bankById = new Map<string, Bank>(dataset.banks.map((b): [string, Bank] => [b.id, b]));
  const resultById = new Map<string, RiskResult>(Object.entries(output.results));
  const adjacency = buildAdjacency(dataset);

  const accountBank = new Map<string, string>();
  for (const account of dataset.accounts) {
    accountBank.set(account.id, account.bankId);
  }

  const neighbours = new Map<string, Set<string>>();
  const link = (a: string, b: string): void => {
    let set = neighbours.get(a);
    if (set === undefined) {
      set = new Set<string>();
      neighbours.set(a, set);
    }
    set.add(b);
  };
  for (const e of adjacency.edges) {
    if (e.from === e.to) continue;
    link(e.from, e.to);
    link(e.to, e.from);
  }

  const nodes: GraphNode[] = [];
  const nodeById = new Map<string, GraphNode>();
  for (const account of dataset.accounts) {
    const bank = bankById.get(account.bankId);
    const result = resultById.get(account.id);
    const node: GraphNode = {
      id: account.id,
      bankId: account.bankId,
      bankName: bank?.name ?? account.bankId,
      bankColor: bank?.color ?? NO_BANK_COLOR,
      kind: account.kind,
      level: result?.level ?? 'low',
      score: result?.score ?? 0,
      clusterId: result?.clusterId ?? null,
      isHub: account.kind !== 'individual',
      isProtected: result !== undefined && result.level === 'low' && result.protections.length > 0,
      degree: neighbours.get(account.id)?.size ?? 0,
      x: 0,
      y: 0,
    };
    nodes.push(node);
    nodeById.set(node.id, node);
  }

  const edges: GraphEdge[] = adjacency.edges.map((e) => ({
    key: `${e.from}>${e.to}`,
    from: e.from,
    to: e.to,
    count: e.count,
    totalAmount: e.totalAmount,
    crossBank: accountBank.get(e.from) !== accountBank.get(e.to),
  }));

  return {
    nodes,
    nodeById,
    edges,
    neighbours,
    banks: dataset.banks.map((b) => ({ id: b.id, name: b.name })),
    clusters: output.clusters,
  };
}

/** Returns edges whose both ends are in nodeIds. */
export function edgesWithin(edges: GraphEdge[], nodeIds: Set<string>): GraphEdge[] {
  return edges.filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to));
}

/**
 * Deterministic, synchronous force-directed layout for a visible subgraph.
 * Returns positions keyed by node id. Does not mutate the input nodes.
 */
export function layoutSubgraph(
  nodes: GraphNode[],
  edges: GraphEdge[],
): Map<string, { x: number; y: number }> {
  const result = new Map<string, { x: number; y: number }>();
  const n = nodes.length;
  if (n === 0) return result;

  const rand = mulberry32(LAYOUT_SEED);

  const index = new Map<string, number>();
  nodes.forEach((node, i) => index.set(node.id, i));

  // Group members by cluster; null clusters form their own group.
  const groups = new Map<string, number[]>();
  nodes.forEach((node, i) => {
    const key = node.clusterId === null ? '\u0000none' : `c:${node.clusterId}`;
    const list = groups.get(key);
    if (list === undefined) {
      groups.set(key, [i]);
    } else {
      list.push(i);
    }
  });
  const groupKeys = Array.from(groups.keys()).sort(compareIds);
  const groupCount = groupKeys.length;

  const xs = new Float64Array(n);
  const ys = new Float64Array(n);

  // Initial positions: group centres on a circle, members scattered near their centre.
  groupKeys.forEach((key, g) => {
    const angle = (2 * Math.PI * g) / groupCount;
    const cx = GROUP_RADIUS * Math.cos(angle);
    const cy = GROUP_RADIUS * Math.sin(angle);
    const members = groups.get(key) ?? [];
    for (const i of members) {
      const r = MEMBER_RADIUS * Math.sqrt(rand());
      const t = 2 * Math.PI * rand();
      xs[i] = cx + r * Math.cos(t);
      ys[i] = cy + r * Math.sin(t);
    }
  });

  const pairs: [number, number][] = [];
  for (const e of edges) {
    const a = index.get(e.from);
    const b = index.get(e.to);
    if (a === undefined || b === undefined || a === b) continue;
    pairs.push([a, b]);
  }

  const dxs = new Float64Array(n);
  const dys = new Float64Array(n);

  for (let iter = 0; iter < LAYOUT_ITERATIONS; iter++) {
    const cool = 1 - (1 - COOL_END) * (iter / (LAYOUT_ITERATIONS - 1));
    dxs.fill(0);
    dys.fill(0);

    // Pairwise repulsion.
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let ddx = xs[i] - xs[j];
        let ddy = ys[i] - ys[j];
        let dist = Math.sqrt(ddx * ddx + ddy * ddy);
        if (dist < MIN_DIST) {
          // Identical positions: deterministic jitter direction.
          ddx = JITTER;
          ddy = 0;
          dist = JITTER;
        }
        const f = Math.min(REPULSION / (1 + dist), MAX_REPULSION);
        const ux = ddx / dist;
        const uy = ddy / dist;
        dxs[i] += ux * f;
        dys[i] += uy * f;
        dxs[j] -= ux * f;
        dys[j] -= uy * f;
      }
    }

    // Spring attraction along edges.
    for (const [a, b] of pairs) {
      let ux = xs[b] - xs[a];
      let uy = ys[b] - ys[a];
      let d = Math.sqrt(ux * ux + uy * uy);
      if (d < MIN_DIST) {
        ux = JITTER;
        uy = 0;
        d = JITTER;
      }
      const f = SPRING * (d - REST_LENGTH);
      dxs[a] += (ux / d) * f;
      dys[a] += (uy / d) * f;
      dxs[b] -= (ux / d) * f;
      dys[b] -= (uy / d) * f;
    }

    // Gravity towards origin, then cooled, clamped displacement.
    const limit = MAX_STEP * cool;
    for (let i = 0; i < n; i++) {
      const mx = dxs[i] - GRAVITY * xs[i];
      const my = dys[i] - GRAVITY * ys[i];
      const mag = Math.sqrt(mx * mx + my * my);
      const s = mag > limit ? limit / mag : 1;
      xs[i] += mx * s;
      ys[i] += my * s;
    }
  }

  nodes.forEach((node, i) => {
    result.set(node.id, {
      x: Number.isFinite(xs[i]) ? xs[i] : 0,
      y: Number.isFinite(ys[i]) ? ys[i] : 0,
    });
  });
  return result;
}

/** Selects and lays out the visible subgraph for the given filters. */
export function selectVisible(model: NetworkModel, filters: NetworkFilters): VisibleGraph {
  const query = filters.query.trim();
  const queryLower = query.toLowerCase();
  const hasQuery = query !== '';

  // 1. Seeds.
  let seeds: GraphNode[];
  if (hasQuery) {
    seeds = model.nodes.filter((n) => n.id.toLowerCase().includes(queryLower));
  } else if (filters.clusterId !== 'all') {
    seeds = model.nodes.filter((n) => n.clusterId === filters.clusterId);
  } else if (filters.expandAll) {
    seeds = model.nodes.slice();
  } else {
    seeds = model.nodes.filter((n) => n.level === 'medium' || n.level === 'high');
  }
  const seedCount = seeds.length;
  const seedIds = new Set<string>(seeds.map((n) => n.id));

  // 2. Neighbour expansion.
  const members = new Set<string>(seedIds);
  if (hasQuery || (filters.clusterId === 'all' && !filters.expandAll)) {
    for (const seed of seeds) {
      const near = model.neighbours.get(seed.id);
      if (near === undefined) continue;
      for (const id of near) {
        if (model.nodeById.has(id)) members.add(id);
      }
    }
  }

  const isExactMatch = (n: GraphNode): boolean => hasQuery && n.id === query;

  // 3-5. Level, bank and hub filters.
  const keepLevel = (n: GraphNode): boolean => {
    if (isExactMatch(n)) return true;
    if (filters.level === 'all') return true;
    if (filters.level === 'high') return n.level === 'high';
    return n.level === 'medium' || n.level === 'high';
  };

  let candidates: GraphNode[] = [];
  for (const id of members) {
    const n = model.nodeById.get(id);
    if (n === undefined) continue;
    if (!keepLevel(n)) continue;
    if (filters.bankId !== 'all' && n.bankId !== filters.bankId) continue;
    if (!filters.showHubs && n.isHub) continue;
    candidates.push(n);
  }

  // 6. Edges among remaining nodes; optional cross-bank restriction.
  let candidateIds = new Set<string>(candidates.map((n) => n.id));
  let edgeSet = edgesWithin(model.edges, candidateIds);
  if (filters.crossBankOnly) {
    edgeSet = edgeSet.filter((e) => e.crossBank);
    const connected = new Set<string>();
    for (const e of edgeSet) {
      connected.add(e.from);
      connected.add(e.to);
    }
    candidates = candidates.filter((n) => connected.has(n.id) || isExactMatch(n));
    candidateIds = new Set<string>(candidates.map((n) => n.id));
  }

  // 7. Cap.
  const matchingCount = candidates.length;
  const capped = matchingCount > MAX_VISIBLE_NODES;
  let kept: GraphNode[] = candidates;
  if (capped) {
    const weight = new Map<string, number>();
    for (const e of edgeSet) {
      weight.set(e.from, (weight.get(e.from) ?? 0) + e.totalAmount);
      weight.set(e.to, (weight.get(e.to) ?? 0) + e.totalAmount);
    }
    const seedFirst = candidates
      .filter((n) => seedIds.has(n.id))
      .sort((a, b) => compareIds(a.id, b.id));
    const rest = candidates
      .filter((n) => !seedIds.has(n.id))
      .sort((a, b) => {
        const diff = (weight.get(b.id) ?? 0) - (weight.get(a.id) ?? 0);
        if (diff !== 0) return diff;
        return compareIds(a.id, b.id);
      });
    kept = seedFirst.concat(rest).slice(0, MAX_VISIBLE_NODES);
    candidateIds = new Set<string>(kept.map((n) => n.id));
    edgeSet = edgesWithin(edgeSet, candidateIds);
  }

  // 8. Layout on copies of the nodes.
  const positions = layoutSubgraph(kept, edgeSet);
  const nodes: GraphNode[] = kept
    .map((n) => {
      const p = positions.get(n.id);
      return { ...n, x: p?.x ?? 0, y: p?.y ?? 0 };
    })
    .sort((a, b) => compareIds(a.id, b.id));

  const visibleIds = new Set<string>(nodes.map((n) => n.id));
  const adjacent = new Map<string, Set<string>>();
  for (const n of nodes) {
    const adj = new Set<string>();
    const near = model.neighbours.get(n.id);
    if (near !== undefined) {
      for (const id of near) {
        if (visibleIds.has(id)) adj.add(id);
      }
    }
    adjacent.set(n.id, adj);
  }

  return { nodes, edges: edgeSet, adjacent, seedCount, matchingCount, capped };
}
