/**
 * Detection check script (no test framework). Run with: npm run check:detect
 * Ground truth is read here only to evaluate detection output. runDetection never receives it.
 */
import { generateDataset, DEFAULT_SEED } from '../src/lib/data';
import { runDetection } from '../src/lib/detection/engine';
import { evaluate, thresholdSweep } from '../src/lib/detection/evaluate';
import type { AccountFeatures, DetectionOutput } from '../src/types/detection';

const fmt = (n: number): string => n.toFixed(3);

const dataset = generateDataset(DEFAULT_SEED);
const output: DetectionOutput = runDetection({
  banks: dataset.banks,
  accounts: dataset.accounts,
  transactions: dataset.transactions,
});
const ev = evaluate(output, dataset);

console.log(`runtimeMs: ${output.runtimeMs.toFixed(1)}`);
console.log(
  `flagged high: ${output.stats.flaggedHigh}, flagged medium: ${output.stats.flaggedMedium}, clusters: ${output.stats.clustersFound}`,
);
console.log(
  `precision: ${fmt(ev.precision)}, recall: ${fmt(ev.recall)}, F1: ${fmt(ev.f1)}, FPR: ${fmt(ev.falsePositiveRate)}`,
);

console.log('false positives (first 10):');
for (const fp of ev.falsePositives.slice(0, 10)) {
  const hard = fp.hardNegativeReason !== null ? `; hardNegativeReason: ${fp.hardNegativeReason}` : '';
  console.log(
    `  ${fp.accountId} score=${fp.score} kind=${fp.kind} reasons=[${fp.topReasons.join('; ')}] hub=${fp.isHub}${hard}`,
  );
}

console.log('false negatives (first 10):');
for (const fn of ev.falseNegatives.slice(0, 10)) {
  console.log(
    `  ${fn.accountId} score=${fn.score} ringId=${fn.ringId ?? '-'} pattern=${fn.pattern ?? '-'} difficulty=${fn.difficulty ?? '-'}`,
  );
}

const hubs = ev.hubsProtected;
console.log(
  `hubs protected: ${hubs.belowThreshold}/${hubs.legitimateHubs} hubs below threshold; ${hubs.flaggedWithoutProtection} would be flagged without protection`,
);

console.log(
  `hub protection: raw scores cut by ${hubs.meanPointsRemoved.toFixed(1)} pts on average; ${hubs.hubsMateriallyDampened}/${hubs.legitimateHubs} hubs dampened by 10+ pts`,
);
const nb = ev.naiveBaseline;
console.log(
  `naive fan-in/out rule (>=25 counterparties): flags ${nb.flagged} accounts, ${nb.hubsFlagged}/${nb.legitimateHubs} legit hubs, precision ${fmt(nb.precision)}, recall ${fmt(nb.recall)}, ${nb.falsePositives} false positives`,
);

console.log('recall by pattern:');
for (const [pattern, tally] of Object.entries(ev.recallByPattern).sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`  ${pattern}: ${tally.found}/${tally.total}, recall ${fmt(tally.recall)}`);
}

console.log('recall by difficulty:');
for (const [difficulty, tally] of Object.entries(ev.recallByDifficulty).sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`  ${difficulty}: ${tally.found}/${tally.total}, recall ${fmt(tally.recall)}`);
}

const coveredRings = ev.ringCoverage.filter((ring) => ring.coveredByCluster).length;
console.log(`ring coverage: ${coveredRings} of ${ev.ringCoverage.length} rings covered by a cluster`);

const sweep = thresholdSweep(output, dataset, 101);
const best = sweep.reduce((a, b) => (b.f1 > a.f1 ? b : a));
console.log(
  `best F1 threshold: ${best.threshold.toFixed(1)} (F1 ${fmt(best.f1)}, precision ${fmt(best.precision)}, recall ${fmt(best.recall)}, fp ${best.fp})`,
);

// Self-checks.
const failures: string[] = [];
const expect = (ok: boolean, message: string): void => {
  if (!ok) failures.push(message);
};
const { high, medium } = output.config.thresholds;

for (const result of Object.values(output.results)) {
  const id = result.accountId;
  expect(
    Number.isInteger(result.score) && result.score >= 0 && result.score <= 100,
    `${id}: score ${result.score} is not an integer in 0..100`,
  );

  for (const reason of result.reasons) {
    expect(reason.evidence.trim().length > 0, `${id}: reason ${reason.code} has empty evidence`);
  }

  for (const key of Object.keys(result.features) as (keyof AccountFeatures)[]) {
    const value = result.features[key];
    // medianDwellMinutes may be null when an account has no dwell measurements; every other feature must be finite.
    const ok = value === null ? key === 'medianDwellMinutes' : Number.isFinite(value);
    expect(ok, `${id}: feature ${key} is not finite (${value})`);
  }

  const expectedLevel = result.score >= high ? 'high' : result.score >= medium ? 'medium' : 'low';
  expect(result.level === expectedLevel, `${id}: level ${result.level} does not match score ${result.score}`);
}

if (failures.length === 0) {
  console.log('checks: passed');
} else {
  console.log(`checks: ${failures.length} failed`);
  for (const failure of failures.slice(0, 50)) console.log(`  - ${failure}`);
  process.exitCode = 1;
}
