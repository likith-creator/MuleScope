/** Pure aggregation for the Overview dashboard. No React. Synthetic data only. */
import type { Account, Bank, Dataset } from '../types/data';
import type {
  DetectionOutput,
  Protection,
  Reason,
  RiskCluster,
  RiskLevel,
  RiskResult,
} from '../types/detection';
import { defaultConfig } from './detection/config';

const BUCKET_COUNT = 10;
const TOP_CLUSTER_LIMIT = 6;
const TOP_ACCOUNT_LIMIT = 10;
const CONTRAST_REASON_LIMIT = 4;
const RING_UNIT_THRESHOLD = 1e7;
const LAKH_DIVISOR = 1e5;
const CRORE_DIVISOR = 1e7;

/** Score-scale thresholds (0-100), read from defaultConfig rather than from any run's output. */
export const thresholdPositions: { medium: number; high: number } = {
  medium: defaultConfig.thresholds.medium,
  high: defaultConfig.thresholds.high,
};

export interface ScoreBucket {
  from: number;
  to: number;
  count: number;
  byLevel: { low: number; medium: number; high: number };
}

export interface OverviewData {
  accountCount: number;
  transactionCount: number;
  bankCount: number;
  windowDays: number;
  detectionRuntimeMs: number;
  flaggedCount: number;
  flaggedHigh: number;
  flaggedMedium: number;
  /** 0..100 */
  flaggedSharePct: number;
  ringCount: number;
  ringFlowTotal: number;
  /** ringFlowTotal in display units: lakh ('L') below 1 crore, crore ('Cr') otherwise. */
  ringFlowValue: number;
  ringFlowUnit: 'L' | 'Cr';
  scoreBuckets: ScoreBucket[];
  thresholds: { medium: number; high: number };
  bankFlags: { bankId: string; bankName: string; bankColor: string; high: number; medium: number }[];
  topClusters: RiskCluster[];
  contrastLegit: {
    accountId: string;
    kind: string;
    bankName: string;
    inDegree: number;
    inVolume: number;
    score: number;
    protections: Protection[];
    pointsRemoved: number;
    footerLine: string;
  } | null;
  contrastMule: {
    accountId: string;
    bankName: string;
    score: number;
    reasons: Reason[];
    /** Sum of all reasons' weights, rounded to 1 decimal place. */
    weightSum: number;
    footerLine: string;
  } | null;
  topAccounts: {
    accountId: string;
    bankName: string;
    level: RiskLevel;
    score: number;
    rawScore: number | null;
    reasonCount: number;
    clusterTotalFlow: number | null;
    topReasonLabel: string | null;
    clusterId: string | null;
  }[];
  tiebreakCaption: string | null;
}

type BankFlag = OverviewData['bankFlags'][number];

interface AccountRow {
  result: RiskResult;
  rawScore: number | null;
  reasonCount: number;
  clusterTotalFlow: number | null;
}

/** Returns the singular or plural form for a count. */
export function pluralise(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

/** Uppercases the first character of a string, leaving the rest unchanged. */
function capitaliseFirst(text: string): string {
  return text.length === 0 ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Uncapped score: the sum of all reason weights minus the protections' dampening, before the
 * 0-100 clamp. RiskResult only carries the clamped score, so this is rebuilt from its parts.
 */
function rawScoreOf(r: RiskResult): number | null {
  if (r.reasons.length === 0) return null;
  const weights = r.reasons.reduce((sum, reason) => sum + reason.weight, 0);
  const damp = r.protections.reduce((sum, p) => sum + p.dampening, 0);
  const raw = Math.round((weights - damp) * 10) / 10;
  return Number.isFinite(raw) ? raw : null;
}

function pickBy<T>(items: T[], isBetter: (a: T, b: T) => boolean): T | null {
  let best: T | null = null;
  for (const item of items) {
    if (best === null || isBetter(item, best)) {
      best = item;
    }
  }
  return best;
}

function levelForScore(score: number): RiskLevel {
  if (score >= thresholdPositions.high) return 'high';
  if (score >= thresholdPositions.medium) return 'medium';
  return 'low';
}

function levelOf(r: RiskResult): RiskLevel {
  return levelForScore(r.score);
}

/** Descending comparison where null sorts after any number. Two nulls compare equal. */
function compareNullableDesc(a: number | null, b: number | null): number {
  if (a === null || b === null) {
    return a === b ? 0 : a === null ? 1 : -1;
  }
  return b - a;
}

function buildScoreBuckets(results: RiskResult[]): ScoreBucket[] {
  const buckets: ScoreBucket[] = [];
  for (let i = 0; i < BUCKET_COUNT; i += 1) {
    const from = i * 10;
    buckets.push({
      from,
      to: i === BUCKET_COUNT - 1 ? 100 : from + 9,
      count: 0,
      byLevel: { low: 0, medium: 0, high: 0 },
    });
  }
  for (const r of results) {
    if (!Number.isFinite(r.score)) continue;
    const idx = Math.min(BUCKET_COUNT - 1, Math.max(0, Math.floor(r.score / 10)));
    const bucket = buckets[idx];
    if (!bucket) continue;
    bucket.count += 1;
    bucket.byLevel[levelOf(r)] += 1;
  }
  return buckets;
}

/** Aggregate detection output into dashboard-ready numbers. Pure. */
export function computeOverview(dataset: Dataset, output: DetectionOutput): OverviewData {
  const results: RiskResult[] = Object.values(output.results);

  const bankMap = new Map<string, Bank>();
  for (const bank of dataset.banks) {
    bankMap.set(bank.id, bank);
  }
  const accountMap = new Map<string, Account>();
  for (const account of dataset.accounts) {
    accountMap.set(account.id, account);
  }
  const clusterMap = new Map<string, RiskCluster>();
  for (const cluster of output.clusters) {
    clusterMap.set(cluster.id, cluster);
  }
  const bankNameOf = (account: Account | undefined): string =>
    account ? (bankMap.get(account.bankId)?.name ?? account.bankId) : 'Unknown bank';

  let flaggedHigh = 0;
  let flaggedMedium = 0;
  for (const r of results) {
    const level = levelOf(r);
    if (level === 'high') flaggedHigh += 1;
    else if (level === 'medium') flaggedMedium += 1;
  }
  const flaggedCount = flaggedHigh + flaggedMedium;
  const flaggedSharePct = results.length > 0 ? (flaggedCount / results.length) * 100 : 0;

  const ringFlowTotal = output.clusters.reduce((sum, c) => sum + c.totalFlow, 0);
  const ringFlowUnit: 'L' | 'Cr' = ringFlowTotal < RING_UNIT_THRESHOLD ? 'L' : 'Cr';
  const ringFlowValue =
    ringFlowTotal < RING_UNIT_THRESHOLD ? ringFlowTotal / LAKH_DIVISOR : ringFlowTotal / CRORE_DIVISOR;

  const flagMap = new Map<string, BankFlag>();
  for (const bank of dataset.banks) {
    flagMap.set(bank.id, {
      bankId: bank.id,
      bankName: bank.name,
      bankColor: bank.color,
      high: 0,
      medium: 0,
    });
  }
  for (const r of results) {
    const level = levelOf(r);
    if (level === 'low') continue;
    const account = accountMap.get(r.accountId);
    const entry = account ? flagMap.get(account.bankId) : undefined;
    if (!entry) continue;
    if (level === 'high') entry.high += 1;
    else entry.medium += 1;
  }
  const bankFlags = Array.from(flagMap.values()).sort(
    (a, b) => b.high + b.medium - (a.high + a.medium) || (a.bankId < b.bankId ? -1 : a.bankId > b.bankId ? 1 : 0),
  );

  const legitCandidates = results.filter((r) => levelOf(r) === 'low' && r.protections.length > 0);
  const legitBest = pickBy(
    legitCandidates,
    (a, b) =>
      a.features.inDegree > b.features.inDegree ||
      (a.features.inDegree === b.features.inDegree && a.accountId < b.accountId),
  );
  const legitAccount = legitBest ? accountMap.get(legitBest.accountId) : undefined;
  const contrastLegit: OverviewData['contrastLegit'] = legitBest
    ? (() => {
        const sortedProtections = [...legitBest.protections].sort((a, b) => b.dampening - a.dampening);
        const pointsRemoved = legitBest.protections.reduce((sum, p) => sum + p.dampening, 0);
        const labels = sortedProtections.map((p) => p.label.toLowerCase());
        const footerLine =
          labels.length === 0
            ? 'No protection applied.'
            : capitaliseFirst(
                `${labels.join(', ')} ${pluralise(labels.length, 'dampens', 'dampen')} the score (${Math.round(pointsRemoved)} pts removed).`,
              );
        return {
          accountId: legitBest.accountId,
          kind: legitAccount?.kind ?? 'unknown',
          bankName: bankNameOf(legitAccount),
          inDegree: legitBest.features.inDegree,
          inVolume: legitBest.features.inVolume,
          score: legitBest.score,
          protections: legitBest.protections,
          pointsRemoved,
          footerLine,
        };
      })()
    : null;

  const muleCandidates = results.filter((r) => levelOf(r) === 'high');
  const muleBest = pickBy(
    muleCandidates,
    (a, b) =>
      a.score > b.score ||
      (a.score === b.score &&
        (a.reasons.length > b.reasons.length ||
          (a.reasons.length === b.reasons.length && a.accountId < b.accountId))),
  );
  const contrastMule: OverviewData['contrastMule'] = muleBest
    ? (() => {
        const reasons = [...muleBest.reasons].sort((a, b) => b.weight - a.weight);
        const weightSum = Math.round(reasons.reduce((sum, r) => sum + r.weight, 0) * 10) / 10;
        const footerLine =
          reasons.length === 0
            ? 'No reasons recorded.'
            : capitaliseFirst(
                `Top signals: ${reasons
                  .slice(0, CONTRAST_REASON_LIMIT)
                  .map((r) => r.label.toLowerCase())
                  .join(', ')}.`,
              );
        return {
          accountId: muleBest.accountId,
          bankName: bankNameOf(accountMap.get(muleBest.accountId)),
          score: muleBest.score,
          reasons,
          weightSum,
          footerLine,
        };
      })()
    : null;

  const rows: AccountRow[] = results.map((r) => ({
    result: r,
    rawScore: rawScoreOf(r),
    reasonCount: r.reasons.length,
    clusterTotalFlow: r.clusterId !== undefined ? (clusterMap.get(r.clusterId)?.totalFlow ?? null) : null,
  }));
  rows.sort(
    (a, b) =>
      b.result.score - a.result.score ||
      compareNullableDesc(a.rawScore, b.rawScore) ||
      b.reasonCount - a.reasonCount ||
      compareNullableDesc(a.clusterTotalFlow, b.clusterTotalFlow) ||
      (a.result.accountId < b.result.accountId ? -1 : a.result.accountId > b.result.accountId ? 1 : 0),
  );
  const topRows = rows.slice(0, TOP_ACCOUNT_LIMIT);

  const topAccounts: OverviewData['topAccounts'] = topRows.map((row) => {
    const r = row.result;
    return {
      accountId: r.accountId,
      bankName: bankNameOf(accountMap.get(r.accountId)),
      level: levelOf(r),
      score: r.score,
      rawScore: row.rawScore,
      reasonCount: row.reasonCount,
      clusterTotalFlow: row.clusterTotalFlow,
      topReasonLabel: r.reasons[0]?.label ?? null,
      clusterId: r.clusterId ?? null,
    };
  });

  const hundreds = topRows.filter((row) => row.result.score === 100);
  const hundredsWithRaw = hundreds.filter((row) => row.rawScore !== null).length;
  let tiebreakCaption: string | null = null;
  if (hundreds.length >= 2) {
    tiebreakCaption =
      hundredsWithRaw >= 2
        ? 'Ties at 100 ordered by uncapped raw score, then reason count, then ring volume.'
        : 'Ties at 100 ordered by reason count, then ring volume.';
  }

  return {
    accountCount: dataset.accounts.length,
    transactionCount: dataset.transactions.length,
    bankCount: dataset.banks.length,
    windowDays: dataset.meta.windowDays,
    detectionRuntimeMs: output.runtimeMs,
    flaggedCount,
    flaggedHigh,
    flaggedMedium,
    flaggedSharePct,
    ringCount: output.clusters.length,
    ringFlowTotal,
    ringFlowValue,
    ringFlowUnit,
    scoreBuckets: buildScoreBuckets(results),
    thresholds: { medium: thresholdPositions.medium, high: thresholdPositions.high },
    bankFlags,
    topClusters: output.clusters.slice(0, TOP_CLUSTER_LIMIT),
    contrastLegit,
    contrastMule,
    topAccounts,
    tiebreakCaption,
  };
}

let memoDataset: Dataset | null = null;
let memoOutput: DetectionOutput | null = null;
let memoValue: OverviewData | null = null;

/** One-slot cache: returns the previous result when both arguments are identical (===). */
export function memoizedOverview(dataset: Dataset, output: DetectionOutput): OverviewData {
  if (memoValue !== null && dataset === memoDataset && output === memoOutput) {
    return memoValue;
  }
  const value = computeOverview(dataset, output);
  memoDataset = dataset;
  memoOutput = output;
  memoValue = value;
  return value;
}
