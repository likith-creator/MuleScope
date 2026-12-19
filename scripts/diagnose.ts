/**
 * Offline diagnostic for the detection engine. It MAY read ground truth, so it is never imported by the app.
 * Run with: npm run diagnose
 */
import { DEFAULT_SEED, generateDataset } from '../src/lib/data';
import { extractFeatures } from '../src/lib/detection/features';
import { defaultConfig } from '../src/lib/detection/config';
import { scoreAccounts } from '../src/lib/detection/score';
import type { AccountFeatures, RiskResult } from '../src/types/detection';

type Dataset = ReturnType<typeof generateDataset>;
type Truth = Dataset['groundTruth'][number];
type Group = 'mule-obvious' | 'mule-subtle' | 'legit';

const GROUPS: readonly Group[] = ['mule-obvious', 'mule-subtle', 'legit'];

const NUMERIC_FIELDS: ReadonlyArray<keyof AccountFeatures> = [
  'passThroughRatio',
  'medianDwellMinutes',
  'retentionRatio',
  'counterpartyEntropyIn',
  'counterpartyEntropyOut',
  'inDegree',
  'outDegree',
  'structuringShare',
  'crossBankShare',
  'sharedDeviceCount',
  'cycleCount',
  'burstRatio',
  'maxChainDepth',
  'accountAgeDays',
  'periodicityScore',
  'inVolume',
  'outVolume',
  'txCount',
];

function fmt(n: number): string {
  return n.toFixed(3);
}

/** Linear-interpolated percentile of an ascending-sorted array. Returns NaN when empty. */
function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return Number.NaN;
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const a = sorted[lo] ?? 0;
  const b = sorted[hi] ?? a;
  return a + (b - a) * (pos - lo);
}

/** Numeric value of a feature, or null when the feature is null (not a number). */
function fieldValue(f: AccountFeatures, field: keyof AccountFeatures): number | null {
  const v = f[field];
  return typeof v === 'number' ? v : null;
}

function groupOf(truth: Truth | undefined): Group | null {
  if (truth === undefined || !truth.isMule) return 'legit';
  if (truth.difficulty === 'obvious') return 'mule-obvious';
  if (truth.difficulty === 'subtle') return 'mule-subtle';
  return null;
}

function printFieldStats(byGroup: Record<Group, AccountFeatures[]>): void {
  console.log('== Feature distributions ==');
  console.log('field | group | min | p25 | median | p75 | max | nanCount | nullCount | zeroCount');
  for (const field of NUMERIC_FIELDS) {
    for (const group of GROUPS) {
      const nums: number[] = [];
      let nanCount = 0;
      let nullCount = 0;
      let zeroCount = 0;
      for (const f of byGroup[group]) {
        const v = fieldValue(f, field);
        if (v === null) {
          nullCount += 1;
          continue;
        }
        if (Number.isNaN(v)) {
          nanCount += 1;
          continue;
        }
        if (v === 0) zeroCount += 1;
        nums.push(v);
      }
      nums.sort((a, b) => a - b);
      const cols =
        nums.length === 0
          ? ['n/a', 'n/a', 'n/a', 'n/a', 'n/a']
          : [
              fmt(nums[0] ?? 0),
              fmt(percentile(nums, 0.25)),
              fmt(percentile(nums, 0.5)),
              fmt(percentile(nums, 0.75)),
              fmt(nums[nums.length - 1] ?? 0),
            ];
      console.log(
        [field, group, ...cols, String(nanCount), String(nullCount), String(zeroCount)].join(' | '),
      );
    }
  }
}

interface PatternAgg {
  count: number;
  scoreSum: number;
  passSum: number;
  inDegreeSum: number;
  cycleSum: number;
}

function printPatternStats(dataset: Dataset, results: Record<string, RiskResult>): void {
  console.log('== Mules per pattern ==');
  const agg = new Map<string, PatternAgg>();
  for (const truth of dataset.groundTruth) {
    if (!truth.isMule) continue;
    const r = results[truth.accountId] as RiskResult | undefined;
    if (r === undefined) continue;
    const key = truth.pattern ?? '(none)';
    const entry = agg.get(key) ?? { count: 0, scoreSum: 0, passSum: 0, inDegreeSum: 0, cycleSum: 0 };
    entry.count += 1;
    entry.scoreSum += r.score;
    entry.passSum += r.features.passThroughRatio;
    entry.inDegreeSum += r.features.inDegree;
    entry.cycleSum += r.features.cycleCount;
    agg.set(key, entry);
  }
  console.log('pattern | mules | meanScore | meanPassThroughRatio | meanInDegree | meanCycleCount');
  for (const [pattern, e] of [...agg.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    console.log(
      [
        pattern,
        String(e.count),
        fmt(e.scoreSum / e.count),
        fmt(e.passSum / e.count),
        fmt(e.inDegreeSum / e.count),
        fmt(e.cycleSum / e.count),
      ].join(' | '),
    );
  }
}

function printRingDetail(dataset: Dataset, results: Record<string, RiskResult>): void {
  console.log('== RING-01 first 5 accounts (by accountId) ==');
  const ids = dataset.groundTruth
    .filter((t) => t.ringId === 'RING-01')
    .map((t) => t.accountId)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .slice(0, 5);

  for (const id of ids) {
    const r = results[id] as RiskResult | undefined;
    if (r === undefined) {
      console.log(`--- ${id}: no result ---`);
      continue;
    }
    console.log(`--- ${id} ---`);
    for (const [key, value] of Object.entries(r.features)) {
      console.log(`  ${key} = ${typeof value === 'number' ? fmt(value) : String(value)}`);
    }
    console.log(`  score = ${r.score}, level = ${r.level}`);
    console.log(`  reasons (${r.reasons.length}):`);
    for (const reason of r.reasons) {
      console.log(`    ${reason.code} weight=${fmt(reason.weight)} evidence="${reason.evidence}"`);
    }
    const protectionCodes = r.protections.map((p) => p.code);
    console.log(`  protections (${protectionCodes.length}): ${protectionCodes.join(', ') || 'none'}`);
  }
}

function main(): void {
  const dataset = generateDataset(DEFAULT_SEED);
  const input = {
    banks: dataset.banks,
    accounts: dataset.accounts,
    transactions: dataset.transactions,
  };
  const features = extractFeatures(input, defaultConfig);
  const results = scoreAccounts(input, features, defaultConfig);

  const truthById = new Map<string, Truth>();
  for (const truth of dataset.groundTruth) truthById.set(truth.accountId, truth);

  const byGroup: Record<Group, AccountFeatures[]> = {
    'mule-obvious': [],
    'mule-subtle': [],
    legit: [],
  };
  let unlabelledMules = 0;
  for (const account of dataset.accounts) {
    const f = features.get(account.id);
    if (f === undefined) continue;
    const truth = truthById.get(account.id);
    const group = groupOf(truth);
    if (group === null) {
      unlabelledMules += 1;
      continue;
    }
    byGroup[group].push(f);
  }

  printFieldStats(byGroup);
  console.log(`mules with no obvious/subtle difficulty (excluded from groups): ${unlabelledMules}`);
  printPatternStats(dataset, results);
  printRingDetail(dataset, results);
}

main();
