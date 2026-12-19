/**
 * Detection must never read ground truth (ringId, role, pattern, difficulty). Ground truth is used only by src/lib/detection/evaluate.ts.
 *
 * Clustering uses only: account.bankId, account.deviceId, transactions, and the RiskResults produced by scoreAccounts.
 */
import type { Account } from '../../types/data';
import type { DetectionInput, ReasonCode, RiskCluster, RiskResult } from '../../types/detection';

const DAY_MS = 86400000;
const MIN_CLUSTER_SIZE = 3;
const UNCLASSIFIED_PATTERN = 'Unclassified mule-like network';

/** Pattern name for each dominant reason. The first reason in dominance order that has a mapping wins. */
const PATTERN_BY_CODE: Partial<Record<ReasonCode, string>> = {
  CIRCULAR_FLOW: 'Circular layering ring',
  RAPID_PASS_THROUGH: 'Rapid cross-bank pass-through chain',
  CROSS_BANK_HOPPING: 'Rapid cross-bank pass-through chain',
  FAN_IN_THEN_OUT: 'Fan-in / fan-out collection ring',
  STRUCTURING: 'Structuring network',
  DORMANT_BURST: 'Dormant account takeover burst',
};

/** Structural reasons, most specific first. A reason must appear on this share of members to name a ring. */
const STRUCTURAL_PRIORITY: readonly ReasonCode[] = ['CIRCULAR_FLOW', 'FAN_IN_THEN_OUT', 'STRUCTURING', 'CROSS_BANK_HOPPING'];
const STRUCTURAL_MEMBER_SHARE = 0.4;

function isFlagged(result: RiskResult): boolean {
  return result.level === 'medium' || result.level === 'high';
}

function money(n: number): string {
  const v = Number.isFinite(n) ? Math.max(0, n) : 0;
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(2)}Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(1)}L`;
  return `₹${Math.round(v).toLocaleString('en-IN')}`;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? null;
  const lo = sorted[mid - 1];
  const hi = sorted[mid];
  if (lo === undefined || hi === undefined) return null;
  return (lo + hi) / 2;
}

/** Cluster statistics before ids are assigned. */
type ClusterBody = Omit<RiskCluster, 'id'>;

function describeComponent(
  ids: string[],
  accountById: Map<string, Account>,
  results: Record<string, RiskResult>,
  input: DetectionInput,
): ClusterBody {
  const members = new Set(ids);

  // Banks and shared devices.
  const bankSet = new Set<string>();
  const deviceCount = new Map<string, number>();
  for (const id of ids) {
    const acc = accountById.get(id);
    if (!acc) continue;
    bankSet.add(acc.bankId);
    deviceCount.set(acc.deviceId, (deviceCount.get(acc.deviceId) ?? 0) + 1);
  }
  let sharedDeviceLinks = 0;
  for (const n of deviceCount.values()) sharedDeviceLinks += (n * (n - 1)) / 2;
  let sharedMembers = 0;
  for (const id of ids) {
    const acc = accountById.get(id);
    if (acc && (deviceCount.get(acc.deviceId) ?? 0) > 1) sharedMembers++;
  }

  // Scores.
  let scoreSum = 0;
  let scoreMax = 0;
  const dwellValues: number[] = [];
  const reasonWeight = new Map<ReasonCode, number>();
  const reasonMembers = new Map<ReasonCode, number>();
  for (const id of ids) {
    const r = results[id];
    if (!r) continue;
    scoreSum += r.score;
    scoreMax = Math.max(scoreMax, r.score);
    if (r.features.medianDwellMinutes !== null && Number.isFinite(r.features.medianDwellMinutes)) {
      dwellValues.push(r.features.medianDwellMinutes);
    }
    // Each reason counts once per member, weighted by that member's score.
    for (const reason of r.reasons) {
      reasonWeight.set(reason.code, (reasonWeight.get(reason.code) ?? 0) + r.score);
      reasonMembers.set(reason.code, (reasonMembers.get(reason.code) ?? 0) + 1);
    }
  }
  const avgScore = ids.length > 0 ? Math.round(scoreSum / ids.length) : 0;
  const maxScore = Math.round(scoreMax);

  // Ranked reasons: weight desc, then code name for stable ties.
  const ranked = [...reasonWeight.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([code]) => code);
  const topReasons = ranked.slice(0, 3);

  // Name the ring by its structure first. Per-account signals such as a dormant burst are common
  // among members of any ring, so they only name a ring when no structural reason is widespread.
  let inferredPattern = UNCLASSIFIED_PATTERN;
  const minShare = Math.max(2, Math.ceil(ids.length * STRUCTURAL_MEMBER_SHARE));
  const structural = STRUCTURAL_PRIORITY.find((code) => (reasonMembers.get(code) ?? 0) >= minShare);
  const structuralPattern = structural === undefined ? undefined : PATTERN_BY_CODE[structural];
  if (structuralPattern !== undefined) {
    inferredPattern = structuralPattern;
  } else {
    for (const code of ranked) {
      const mapped = PATTERN_BY_CODE[code];
      if (mapped !== undefined) {
        inferredPattern = mapped;
        break;
      }
    }
  }

  // Internal flow and time span: only transactions where both ends are members.
  let totalFlow = 0;
  let minMs = Number.POSITIVE_INFINITY;
  let maxMs = Number.NEGATIVE_INFINITY;
  for (const tx of input.transactions) {
    if (!members.has(tx.from) || !members.has(tx.to)) continue;
    totalFlow += Number.isFinite(tx.amount) ? Math.max(0, tx.amount) : 0;
    const ms = Date.parse(tx.timestamp);
    if (Number.isFinite(ms)) {
      minMs = Math.min(minMs, ms);
      maxMs = Math.max(maxMs, ms);
    }
  }
  const days = Number.isFinite(minMs) && Number.isFinite(maxMs)
    ? Math.max(1, Math.round((maxMs - minMs) / DAY_MS))
    : null;

  // Summary: exactly two sentences built from the numbers above.
  const bankIds = [...bankSet].sort();
  const dwell = median(dwellValues);
  const daysPart = days === null ? '' : ` in ${days} day${days === 1 ? '' : 's'}`;
  const sentenceOne = `${ids.length} accounts across ${bankIds.length} ${bankIds.length === 1 ? 'bank' : 'banks'} moved ${money(totalFlow)} internally${daysPart}.`;
  const pieces: string[] = [];
  if (dwell !== null) pieces.push(`Funds are forwarded within a median of ${Math.round(dwell)} minutes`);
  if (sharedMembers > 0) pieces.push(`${sharedMembers} account${sharedMembers === 1 ? '' : 's'} share devices`);
  const sentenceTwo = pieces.length > 0 ? `${pieces.join(' and ')}.` : `The dominant pattern is ${inferredPattern.toLowerCase()}.`;

  return {
    accountIds: [...ids],
    bankIds,
    size: ids.length,
    avgScore,
    maxScore,
    totalFlow: Math.round(totalFlow),
    inferredPattern,
    topReasons,
    sharedDeviceLinks,
    summary: `${sentenceOne} ${sentenceTwo}`,
  };
}

/**
 * Groups flagged accounts (medium or high) into clusters.
 * Two flagged accounts are linked when they transact directly (either direction) or share a deviceId.
 * Connected components of size >= 3 become clusters, ordered by maxScore desc, then size desc, then first account id.
 * Returns the clusters and a copy of results with clusterId set on each member.
 */
export function buildClusters(
  input: DetectionInput,
  results: Record<string, RiskResult>,
): { clusters: RiskCluster[]; results: Record<string, RiskResult> } {
  const accountById = new Map<string, Account>();
  for (const account of input.accounts) accountById.set(account.id, account);

  const flagged = new Set<string>();
  for (const [id, r] of Object.entries(results)) {
    if (isFlagged(r)) flagged.add(id);
  }

  // Adjacency over flagged accounts only.
  const adj = new Map<string, Set<string>>();
  for (const id of flagged) adj.set(id, new Set<string>());
  const link = (a: string, b: string): void => {
    if (a === b) return;
    adj.get(a)?.add(b);
    adj.get(b)?.add(a);
  };
  for (const tx of input.transactions) {
    if (flagged.has(tx.from) && flagged.has(tx.to)) link(tx.from, tx.to);
  }
  const byDevice = new Map<string, string[]>();
  for (const id of flagged) {
    const acc = accountById.get(id);
    if (!acc) continue;
    const group = byDevice.get(acc.deviceId);
    if (group) group.push(id);
    else byDevice.set(acc.deviceId, [id]);
  }
  for (const group of byDevice.values()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (a !== undefined && b !== undefined) link(a, b);
      }
    }
  }

  // Connected components (sorted start order for determinism).
  const seen = new Set<string>();
  const components: string[][] = [];
  for (const start of [...flagged].sort()) {
    if (seen.has(start)) continue;
    const component: string[] = [];
    const stack: string[] = [start];
    seen.add(start);
    for (let cur = stack.pop(); cur !== undefined; cur = stack.pop()) {
      component.push(cur);
      for (const next of adj.get(cur) ?? []) {
        if (!seen.has(next)) {
          seen.add(next);
          stack.push(next);
        }
      }
    }
    if (component.length >= MIN_CLUSTER_SIZE) components.push(component.sort());
  }

  const bodies = components.map((ids) => describeComponent(ids, accountById, results, input));
  bodies.sort((a, b) => {
    if (b.maxScore !== a.maxScore) return b.maxScore - a.maxScore;
    if (b.size !== a.size) return b.size - a.size;
    const firstA = a.accountIds[0] ?? '';
    const firstB = b.accountIds[0] ?? '';
    return firstA < firstB ? -1 : firstA > firstB ? 1 : 0;
  });

  const clusters: RiskCluster[] = bodies.map((body, index) => ({
    id: `CLU-${String(index + 1).padStart(2, '0')}`,
    ...body,
  }));

  const updated: Record<string, RiskResult> = { ...results };
  for (const cluster of clusters) {
    for (const id of cluster.accountIds) {
      const current = updated[id];
      if (current) updated[id] = { ...current, clusterId: cluster.id };
    }
  }

  return { clusters, results: updated };
}
