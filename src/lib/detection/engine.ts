/**
 * Detection must never read ground truth. Its input is { banks, accounts, transactions } only. Ground truth is used only by src/lib/detection/evaluate.ts.
 */
import type { DetectionConfig, DetectionInput, DetectionOutput } from '../../types/detection';
import { defaultConfig, hashConfig } from './config';
import { extractFeatures } from './features';
import { scoreAccounts } from './score';
import { buildClusters } from './clusters';

interface CacheEntry {
  key: string;
  output: DetectionOutput;
}

/** One-slot memo: only the most recent run is kept. */
let lastRun: CacheEntry | null = null;

/**
 * Cheap identity for an input: account and transaction counts, first and last transaction ids,
 * and the rounded sum of transaction amounts. Not a full content hash.
 */
function fingerprint(input: DetectionInput): string {
  const txs = input.transactions;
  const first = txs[0]?.id ?? '';
  const last = txs[txs.length - 1]?.id ?? '';
  let sum = 0;
  for (const tx of txs) {
    if (Number.isFinite(tx.amount)) sum += tx.amount;
  }
  return `${input.accounts.length}:${txs.length}:${first}:${last}:${Math.round(sum)}`;
}

/** Runs the full detection pipeline: features, scoring, then clustering. Memoised on config and input fingerprint. */
export function runDetection(input: DetectionInput, config: DetectionConfig = defaultConfig): DetectionOutput {
  const key = `${hashConfig(config)}|${fingerprint(input)}`;
  if (lastRun !== null && lastRun.key === key) return lastRun.output;

  const started = performance.now();
  const features = extractFeatures(input, config);
  const scored = scoreAccounts(input, features, config);
  const { clusters, results } = buildClusters(input, scored);

  let flaggedHigh = 0;
  let flaggedMedium = 0;
  for (const result of Object.values(results)) {
    if (result.level === 'high') flaggedHigh += 1;
    else if (result.level === 'medium') flaggedMedium += 1;
  }

  const output: DetectionOutput = {
    results,
    clusters,
    config,
    runtimeMs: performance.now() - started,
    stats: { flaggedHigh, flaggedMedium, clustersFound: clusters.length },
  };
  lastRun = { key, output };
  return output;
}

/** Drops the memoised result so the next runDetection call recomputes. */
export function clearDetectionCache(): void {
  lastRun = null;
}
