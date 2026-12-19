/**
 * This is the only module allowed to read ground truth (groundTruth, hardNegatives). Detection code must never import from here.
 *
 * Flag rule used throughout: an account is flagged when its score >= the MEDIUM threshold
 * (output.config.thresholds.medium), unless a different threshold is passed explicitly.
 */
import type { AccountKind, Dataset, GroundTruth } from '../../types/data';
import type { DetectionInput, DetectionOutput, RiskResult } from '../../types/detection';
import { extractFeatures } from './features';
import { scoreAccounts } from './score';

export interface Confusion {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
}

export interface Evaluation {
  confusion: Confusion;
  precision: number;
  recall: number;
  f1: number;
  falsePositiveRate: number;
  accuracy: number;
  falsePositives: {
    accountId: string;
    score: number;
    kind: AccountKind;
    topReasons: string[];
    isHub: boolean;
    hardNegativeReason: string | null;
  }[];
  falseNegatives: {
    accountId: string;
    score: number;
    ringId: string | undefined;
    pattern: string | undefined;
    difficulty: string | undefined;
  }[];
  recallByPattern: Record<string, { found: number; total: number; recall: number }>;
  recallByDifficulty: Record<string, { found: number; total: number; recall: number }>;
  hubsProtected: {
    legitimateHubs: number;
    belowThreshold: number;
    flaggedWithoutProtection: number;
    /** Mean points protections remove from a hub's score (unprotected score minus final score). */
    meanPointsRemoved: number;
    /** Hubs whose score drops by at least 10 points because of protections. */
    hubsMateriallyDampened: number;
  };
  /**
   * A naive rule a simple monitoring system might use: flag any account with 25 or more distinct
   * counterparties in either direction. Shown next to MuleScope to quantify the hub problem.
   */
  naiveBaseline: {
    flagged: number;
    hubsFlagged: number;
    legitimateHubs: number;
    precision: number;
    recall: number;
    falsePositives: number;
  };
  ringCoverage: { ringId: string; pattern: string; size: number; flaggedShare: number; coveredByCluster: boolean }[];
}

export interface ThresholdPoint {
  threshold: number;
  precision: number;
  recall: number;
  f1: number;
  fp: number;
}

/** One account as seen by the evaluator: its score and ground-truth label. */
interface Scored {
  accountId: string;
  score: number;
  isMule: boolean;
  kind: AccountKind;
}

interface Tally {
  found: number;
  total: number;
}

function safeDiv(numerator: number, denominator: number): number {
  if (!Number.isFinite(denominator) || denominator <= 0) return 0;
  const value = numerator / denominator;
  return Number.isFinite(value) ? value : 0;
}

function muleIds(dataset: Dataset): Set<string> {
  const mules = new Set<string>();
  for (const truth of dataset.groundTruth) {
    if (truth.isMule) mules.add(truth.accountId);
  }
  return mules;
}

function scoreUniverse(output: DetectionOutput, dataset: Dataset, mules: Set<string>): Scored[] {
  return dataset.accounts.map((account) => ({
    accountId: account.id,
    score: output.results[account.id]?.score ?? 0,
    isMule: mules.has(account.id),
    kind: account.kind,
  }));
}

function confusionAt(scored: ReadonlyArray<Scored>, threshold: number): Confusion {
  const confusion: Confusion = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (const item of scored) {
    const flagged = item.score >= threshold;
    if (flagged && item.isMule) confusion.tp += 1;
    else if (flagged) confusion.fp += 1;
    else if (item.isMule) confusion.fn += 1;
    else confusion.tn += 1;
  }
  return confusion;
}

function precisionOf(c: Confusion): number {
  return safeDiv(c.tp, c.tp + c.fp);
}

function recallOf(c: Confusion): number {
  return safeDiv(c.tp, c.tp + c.fn);
}

function f1Of(c: Confusion): number {
  return safeDiv(2 * c.tp, 2 * c.tp + c.fp + c.fn);
}

function bump(tallies: Map<string, Tally>, key: string, hit: boolean): void {
  const tally = tallies.get(key) ?? { found: 0, total: 0 };
  tally.total += 1;
  if (hit) tally.found += 1;
  tallies.set(key, tally);
}

function toRecall(tallies: Map<string, Tally>): Record<string, { found: number; total: number; recall: number }> {
  const out: Record<string, { found: number; total: number; recall: number }> = {};
  for (const [key, tally] of tallies) {
    out[key] = { found: tally.found, total: tally.total, recall: safeDiv(tally.found, tally.total) };
  }
  return out;
}

function reasonLabels(result: RiskResult | undefined): string[] {
  return (result?.reasons ?? []).slice(0, 3).map((reason) => reason.label);
}

/**
 * Compares detection output with ground truth for the given dataset.
 * Flag rule: score >= threshold, where threshold defaults to the MEDIUM threshold in output.config.
 */
export function evaluate(
  output: DetectionOutput,
  dataset: Dataset,
  threshold: number = output.config.thresholds.medium,
): Evaluation {
  const mules = muleIds(dataset);
  const truthById = new Map<string, GroundTruth>();
  for (const truth of dataset.groundTruth) truthById.set(truth.accountId, truth);
  const hardNegativeById = new Map<string, string>();
  for (const hard of dataset.hardNegatives) hardNegativeById.set(hard.accountId, hard.reason);

  const scored = scoreUniverse(output, dataset, mules);
  const confusion = confusionAt(scored, threshold);

  const falsePositives: Evaluation['falsePositives'] = [];
  for (const account of dataset.accounts) {
    const result = output.results[account.id];
    const score = result?.score ?? 0;
    if (score >= threshold && !mules.has(account.id)) {
      falsePositives.push({
        accountId: account.id,
        score,
        kind: account.kind,
        topReasons: reasonLabels(result),
        isHub: account.kind !== 'individual',
        hardNegativeReason: hardNegativeById.get(account.id) ?? null,
      });
    }
  }

  const falseNegatives: Evaluation['falseNegatives'] = [];
  const byPattern = new Map<string, Tally>();
  const byDifficulty = new Map<string, Tally>();
  for (const truth of dataset.groundTruth) {
    if (!truth.isMule) continue;
    const score = output.results[truth.accountId]?.score ?? 0;
    const hit = score >= threshold;
    if (!hit) {
      falseNegatives.push({
        accountId: truth.accountId,
        score,
        ringId: truth.ringId,
        pattern: truth.pattern,
        difficulty: truth.difficulty,
      });
    }
    bump(byPattern, truth.pattern ?? 'unknown', hit);
    bump(byDifficulty, truth.difficulty ?? 'unknown', hit);
  }

  // Legitimate hubs: non-mule accounts whose kind is not individual.
  const hubs = dataset.accounts.filter((account) => account.kind !== 'individual' && !mules.has(account.id));
  let belowThreshold = 0;
  for (const hub of hubs) {
    if ((output.results[hub.id]?.score ?? 0) < threshold) belowThreshold += 1;
  }
  // Re-score the same input with protections disabled to see what protections are doing for hubs.
  const input: DetectionInput = {
    banks: dataset.banks,
    accounts: dataset.accounts,
    transactions: dataset.transactions,
  };
  const unprotectedFeatures = extractFeatures(input, output.config);
  const unprotected = scoreAccounts(input, unprotectedFeatures, output.config, { disableProtections: true });
  let flaggedWithoutProtection = 0;
  let pointsRemoved = 0;
  let materiallyDampened = 0;
  for (const hub of hubs) {
    const raw = unprotected[hub.id]?.score ?? 0;
    const final = output.results[hub.id]?.score ?? 0;
    if (raw >= threshold) flaggedWithoutProtection += 1;
    pointsRemoved += Math.max(0, raw - final);
    if (raw - final >= 10) materiallyDampened += 1;
  }

  // Naive baseline: many distinct counterparties => flag.
  let naiveFlagged = 0;
  let naiveHubs = 0;
  let naiveTp = 0;
  const hubIds = new Set(hubs.map((h) => h.id));
  for (const account of dataset.accounts) {
    const f = output.results[account.id]?.features;
    if (!f) continue;
    if (f.inDegree >= 25 || f.outDegree >= 25) {
      naiveFlagged += 1;
      if (hubIds.has(account.id)) naiveHubs += 1;
      if (mules.has(account.id)) naiveTp += 1;
    }
  }

  const ringCoverage = dataset.rings.map((ring) => {
    const members = ring.accountIds;
    const flagged = members.filter((id) => (output.results[id]?.score ?? 0) >= threshold).length;
    return {
      ringId: ring.id,
      pattern: ring.pattern,
      size: members.length,
      flaggedShare: safeDiv(flagged, members.length),
      coveredByCluster: members.some((id) => output.results[id]?.clusterId !== undefined),
    };
  });

  return {
    confusion,
    precision: precisionOf(confusion),
    recall: recallOf(confusion),
    f1: f1Of(confusion),
    falsePositiveRate: safeDiv(confusion.fp, confusion.fp + confusion.tn),
    accuracy: safeDiv(confusion.tp + confusion.tn, confusion.tp + confusion.tn + confusion.fp + confusion.fn),
    falsePositives,
    falseNegatives,
    recallByPattern: toRecall(byPattern),
    recallByDifficulty: toRecall(byDifficulty),
    hubsProtected: {
      legitimateHubs: hubs.length,
      belowThreshold,
      flaggedWithoutProtection,
      meanPointsRemoved: safeDiv(pointsRemoved, hubs.length),
      hubsMateriallyDampened: materiallyDampened,
    },
    naiveBaseline: {
      flagged: naiveFlagged,
      hubsFlagged: naiveHubs,
      legitimateHubs: hubs.length,
      precision: safeDiv(naiveTp, naiveFlagged),
      recall: safeDiv(naiveTp, mules.size),
      falsePositives: naiveFlagged - naiveTp,
    },
    ringCoverage,
  };
}

/** Precision, recall, F1 and false-positive count at evenly spaced thresholds from 0 to 100 inclusive. */
export function thresholdSweep(output: DetectionOutput, dataset: Dataset, steps: number = 101): ThresholdPoint[] {
  const scored = scoreUniverse(output, dataset, muleIds(dataset));
  const count = Number.isFinite(steps) ? Math.max(1, Math.floor(steps)) : 101;
  const last = count - 1;
  const points: ThresholdPoint[] = [];
  for (let i = 0; i < count; i += 1) {
    const threshold = last === 0 ? 0 : (i * 100) / last;
    const confusion = confusionAt(scored, threshold);
    points.push({
      threshold,
      precision: precisionOf(confusion),
      recall: recallOf(confusion),
      f1: f1Of(confusion),
      fp: confusion.fp,
    });
  }
  return points;
}
