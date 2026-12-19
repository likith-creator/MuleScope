import {
  generateDataset,
  computeDatasetStats,
  validateDataset,
  DEFAULT_SEED,
} from "../src/lib/data";

const t0 = performance.now();
const dataset = generateDataset(DEFAULT_SEED);
const genMs = performance.now() - t0;

const stats = computeDatasetStats(dataset);
const result = validateDataset(dataset);

console.log(`accounts: ${stats.accounts}`);
console.log(`transactions: ${stats.transactions}`);
console.log(`banks: ${stats.banks}`);
console.log(`hubs: ${stats.hubs}`);
console.log(`rings: ${stats.rings}`);
console.log(`mules: ${stats.mules}`);
console.log(`hard negatives: ${stats.hardNegatives}`);
console.log(`cross-bank share: ${(stats.crossBankShare * 100).toFixed(1)}%`);
console.log(`total volume (INR): ${Math.round(stats.totalVolume)}`);
console.log(`generation ms: ${genMs.toFixed(0)}`);
console.log(`ok=${result.ok}`);
for (const err of result.errors) {
  console.log(`  - ${err}`);
}

if (!result.ok) {
  process.exitCode = 1;
}
