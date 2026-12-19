/**
 * Detection must never read ground truth (ringId, role, pattern, difficulty). Ground truth is used only by src/lib/detection/evaluate.ts.
 */
import type { Transaction } from '../../types/data';
import type { AccountFeatures, DetectionConfig, DetectionInput } from '../../types/detection';
import { REFERENCE_END_ISO } from '../data/constants';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const BURST_WINDOW_MS = 48 * HOUR_MS;
const CHAIN_HOP_MS = 2 * HOUR_MS;
const PASS_THROUGH_CAP = 1.5;
const FIFO_EPSILON = 1e-9;
const STRUCTURING_MIN_BAND_COUNT = 2;
const PERIOD_WINDOW_DAYS = 30;
const PERIOD_MIN_ACTIVE_DAYS = 5;
const ZERO_RUN_DAYS = 3;
const CYCLE_WINDOW_HOURS = 96;
const CYCLE_WINDOW_MS = CYCLE_WINDOW_HOURS * HOUR_MS;
const CYCLE_MIN_LENGTH = 3;
const CYCLE_MAX_LENGTH = 8;
const CYCLE_RATIO_MIN = 0.7;
const CYCLE_RATIO_MAX = 1.05;
/** Lowest closing-hop amount, relative to the first hop, across a whole cycle (per-hop fees compound). */
const CYCLE_TOTAL_RATIO_MIN = 0.6;
const CYCLE_COUNT_CAP = 3;
const CHAIN_BUDGET_PER_ACCOUNT = 5000;
const CHAIN_MAX_DEPTH = 8;

/** A transfer with its timestamp parsed to epoch milliseconds. */
interface Flow {
  from: string;
  to: string;
  amount: number;
  time: number;
}

interface Graph {
  /** All flows sorted by time, ascending. */
  flows: Flow[];
  /** Flows keyed by sender, each list sorted by time ascending. */
  outs: Map<string, Flow[]>;
  /** Flows keyed by recipient, each list sorted by time ascending. */
  ins: Map<string, Flow[]>;
  /** Bank of each known account. Counterparties outside the account list have no entry. */
  bankOf: Map<string, string>;
}

interface DwellLot {
  time: number;
  remaining: number;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function safeRatio(numerator: number, denominator: number): number {
  if (!Number.isFinite(denominator) || denominator === 0) return 0;
  const ratio = numerator / denominator;
  return Number.isFinite(ratio) ? ratio : 0;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function parseTime(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function pushTo(map: Map<string, Flow[]>, key: string, flow: Flow): void {
  const list = map.get(key);
  if (list === undefined) {
    map.set(key, [flow]);
  } else {
    list.push(flow);
  }
}

function sumAmount(flows: Flow[]): number {
  let total = 0;
  for (const flow of flows) total += flow.amount;
  return total;
}

function isCrossBank(a: string | undefined, b: string | undefined): boolean {
  return a !== undefined && b !== undefined && a !== b;
}

/** Sums flow amounts per counterparty. `pick` chooses which end of the flow is the counterparty. */
function volumeByCounterparty(flows: Flow[], pick: (flow: Flow) => string): Map<string, number> {
  const volumes = new Map<string, number>();
  for (const flow of flows) {
    const key = pick(flow);
    volumes.set(key, (volumes.get(key) ?? 0) + flow.amount);
  }
  return volumes;
}

/** Shannon entropy of volume shares, normalised by ln(n). Returns 0 when n <= 1. */
function normalisedEntropy(volumes: Map<string, number>): number {
  if (volumes.size <= 1) return 0;
  let total = 0;
  for (const volume of volumes.values()) total += volume;
  if (total <= 0) return 0;
  let entropy = 0;
  for (const volume of volumes.values()) {
    if (volume <= 0) continue;
    const share = volume / total;
    entropy -= share * Math.log(share);
  }
  return clamp(safeRatio(entropy, Math.log(volumes.size)), 0, 1);
}

/**
 * Matches outgoing amounts FIFO against earlier incoming amounts and returns the
 * median dwell time in minutes. Returns null when no outgoing amount has a match.
 */
function medianDwellMinutes(ins: Flow[], outs: Flow[]): number | null {
  const dwells: number[] = [];
  const queue: DwellLot[] = [];
  let head = 0;
  let nextIn = 0;
  for (const out of outs) {
    while (nextIn < ins.length && ins[nextIn].time <= out.time) {
      const incoming = ins[nextIn];
      if (incoming.amount > FIFO_EPSILON) {
        queue.push({ time: incoming.time, remaining: incoming.amount });
      }
      nextIn += 1;
    }
    let remaining = out.amount;
    while (remaining > FIFO_EPSILON && head < queue.length) {
      const lot = queue[head];
      const used = Math.min(remaining, lot.remaining);
      dwells.push((out.time - lot.time) / MINUTE_MS);
      lot.remaining -= used;
      remaining -= used;
      if (lot.remaining <= FIFO_EPSILON) head += 1;
    }
  }
  if (dwells.length === 0) return null;
  dwells.sort((a, b) => a - b);
  const mid = Math.floor(dwells.length / 2);
  return dwells.length % 2 === 1 ? dwells[mid] : (dwells[mid - 1] + dwells[mid]) / 2;
}

interface StructuringResult {
  structuringShare: number;
  bandCount: number;
}

/**
 * Structuring band = [bandLow, bandHigh] * structuringThreshold, inclusive. Each direction
 * qualifies only if at least STRUCTURING_MIN_BAND_COUNT transfers fall in the band. The
 * qualifying direction with the larger band share is reported (ties go to incoming).
 * When neither direction qualifies, the result is { structuringShare: 0, bandCount: 0 }.
 */
function structuringBandResult(ins: Flow[], outs: Flow[], config: DetectionConfig): StructuringResult {
  const [bandLow, bandHigh] = config.structuringBand;
  const low = bandLow * config.structuringThreshold;
  const high = bandHigh * config.structuringThreshold;
  const inBand = (flow: Flow): boolean => flow.amount >= low && flow.amount <= high;
  const inCount = ins.filter(inBand).length;
  const outCount = outs.filter(inBand).length;
  const inQualifies = inCount >= STRUCTURING_MIN_BAND_COUNT;
  const outQualifies = outCount >= STRUCTURING_MIN_BAND_COUNT;
  if (!inQualifies && !outQualifies) return { structuringShare: 0, bandCount: 0 };

  const inShare = clamp(safeRatio(inCount, ins.length), 0, 1);
  const outShare = clamp(safeRatio(outCount, outs.length), 0, 1);
  const useIns = inQualifies && (!outQualifies || inShare >= outShare);
  return useIns
    ? { structuringShare: inShare, bandCount: inCount }
    : { structuringShare: outShare, bandCount: outCount };
}


/** Share of this account's transfer volume whose counterparty sits at a different bank. */
function crossBankShare(
  ownBank: string | undefined,
  ins: Flow[],
  outs: Flow[],
  bankOf: Map<string, string>,
): number {
  let crossVolume = 0;
  let total = 0;
  for (const flow of ins) {
    total += flow.amount;
    if (isCrossBank(ownBank, bankOf.get(flow.from))) crossVolume += flow.amount;
  }
  for (const flow of outs) {
    total += flow.amount;
    if (isCrossBank(ownBank, bankOf.get(flow.to))) crossVolume += flow.amount;
  }
  return clamp(safeRatio(crossVolume, total), 0, 1);
}

/**
 * Largest volume inside any 48-hour sliding window, as a share of total volume.
 * Halved unless the three days before the busiest window had no activity.
 */
function burstRatio(touches: Flow[]): number {
  if (touches.length === 0) return 0;
  const total = sumAmount(touches);
  if (total <= 0) return 0;

  const prefix: number[] = [0];
  for (const touch of touches) prefix.push(prefix[prefix.length - 1] + touch.amount);

  let best = 0;
  let bestStart = touches[0].time;
  let end = 0;
  for (let start = 0; start < touches.length; start += 1) {
    const windowEnd = touches[start].time + BURST_WINDOW_MS;
    if (end < start) end = start;
    while (end < touches.length && touches[end].time <= windowEnd) end += 1;
    const windowSum = prefix[end] - prefix[start];
    if (windowSum > best) {
      best = windowSum;
      bestStart = touches[start].time;
    }
  }

  const activeDays = new Set<number>();
  for (const touch of touches) activeDays.add(Math.floor(touch.time / DAY_MS));
  const startDay = Math.floor(bestStart / DAY_MS);
  let zeroRun = true;
  for (let offset = 1; offset <= ZERO_RUN_DAYS; offset += 1) {
    if (activeDays.has(startDay - offset)) {
      zeroRun = false;
      break;
    }
  }
  const multiplier = zeroRun ? 1 : 0.5;
  return clamp(safeRatio(best, total) * multiplier, 0, 1);
}

/** Lag-1 / lag-7 autocorrelation of the daily volume series over the 30 days ending at the reference time. */
function periodicityScore(touches: Flow[], refEndMs: number): number {
  const windowStart = refEndMs - PERIOD_WINDOW_DAYS * DAY_MS;
  const series: number[] = new Array<number>(PERIOD_WINDOW_DAYS).fill(0);
  for (const touch of touches) {
    const offset = Math.floor((touch.time - windowStart) / DAY_MS);
    if (offset >= 0 && offset < PERIOD_WINDOW_DAYS) series[offset] += touch.amount;
  }

  let activeDays = 0;
  for (const value of series) {
    if (value > 0) activeDays += 1;
  }
  if (activeDays < PERIOD_MIN_ACTIVE_DAYS) return 0;

  let seriesTotal = 0;
  for (const value of series) seriesTotal += value;
  const mean = seriesTotal / PERIOD_WINDOW_DAYS;
  let denominator = 0;
  for (const value of series) denominator += (value - mean) * (value - mean);
  if (denominator <= 0) return 0;

  const autocorrelation = (lag: number): number => {
    let numerator = 0;
    for (let index = 0; index + lag < PERIOD_WINDOW_DAYS; index += 1) {
      numerator += (series[index] - mean) * (series[index + lag] - mean);
    }
    return numerator / denominator;
  };

  const best = Math.max(0, autocorrelation(1), autocorrelation(7));
  return clamp(best, 0, 1);
}

/**
 * Longest forward chain of funds starting at `start`: each hop must cross banks and
 * occur within two hours of the previous hop. Bounded by depth and a per-account budget.
 */
function maxChainDepth(start: string, graph: Graph): number {
  let best = 0;
  const visited = new Set<string>([start]);
  const budget = { left: CHAIN_BUDGET_PER_ACCOUNT };

  const walk = (node: string, lastTime: number | null, depth: number): void => {
    if (depth > best) best = depth;
    if (depth >= CHAIN_MAX_DEPTH) return;
    const outgoing = graph.outs.get(node) ?? [];
    for (const flow of outgoing) {
      if (budget.left <= 0) return;
      budget.left -= 1;
      if (lastTime !== null) {
        if (flow.time < lastTime) continue;
        if (flow.time - lastTime > CHAIN_HOP_MS) break;
      }
      if (!isCrossBank(graph.bankOf.get(node), graph.bankOf.get(flow.to))) continue;
      if (visited.has(flow.to)) continue;
      visited.add(flow.to);
      walk(flow.to, flow.time, depth + 1);
      visited.delete(flow.to);
    }
  };

  walk(start, null, 0);
  return best;
}

const CYCLE_STEPS_PER_START = 4000;
const CYCLE_TOTAL_STEPS = 30_000_000;

interface CycleTx {
  from: string;
  to: string;
  time: number;
  amount: number;
}

/** True when `next` lies within [CYCLE_RATIO_MIN, CYCLE_RATIO_MAX] times `prev`. Amounts are positive. */
function amountChains(prev: number, next: number): boolean {
  return next >= CYCLE_RATIO_MIN * prev && next <= CYCLE_RATIO_MAX * prev;
}

/** First index in a time-sorted list whose time is >= `time`. */
function firstIndexAtOrAfter(list: CycleTx[], time: number): number {
  let low = 0;
  let high = list.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (list[mid].time < time) low = mid + 1;
    else high = mid;
  }
  return low;
}

/**
 * Finds simple directed cycles of length 3..maxLength (clamped to 3..8) on raw transactions.
 * The search walks transaction by transaction: each hop must start where the previous one ended,
 * its amount must be within [0.70, 1.05] of the previous amount, and all chosen transactions must
 * fit inside one 96-hour window (hop order is not required). The closing hop must also stay within
 * [0.60, 1.05] of the first amount, so per-hop fees can compound. Every start transaction gets its own step budget, so busy hubs cannot starve
 * the rest of the graph. Each cycle is returned once, as account ids in hop order starting at the
 * smallest id. Self-transfers and non-positive amounts are ignored.
 */
export function findCycles(transactions: readonly Transaction[], maxLength: number = CYCLE_MAX_LENGTH): string[][] {
  const lengthLimit = clamp(Math.floor(finiteOr(maxLength, CYCLE_MAX_LENGTH)), CYCLE_MIN_LENGTH, CYCLE_MAX_LENGTH);

  const txs: CycleTx[] = [];
  const outBy = new Map<string, CycleTx[]>();
  for (const tx of transactions) {
    const amount = finiteOr(tx.amount, 0);
    if (tx.from === tx.to || amount <= 0) continue;
    const item: CycleTx = { from: tx.from, to: tx.to, time: parseTime(tx.timestamp), amount };
    txs.push(item);
    const list = outBy.get(tx.from);
    if (list === undefined) outBy.set(tx.from, [item]);
    else list.push(item);
  }
  for (const list of outBy.values()) list.sort((a, b) => a.time - b.time);

  const cycles: string[][] = [];
  const seen = new Set<string>();
  let totalLeft = CYCLE_TOTAL_STEPS;

  for (const first of txs) {
    if (totalLeft <= 0) break;
    // The start account must be the smallest id in its cycle, which de-duplicates rotations.
    if (!(first.from < first.to)) continue;
    const start = first.from;
    const path: string[] = [start, first.to];
    const onPath = new Set<string>(path);
    const budget = { left: CYCLE_STEPS_PER_START };

    const extend = (node: string, prevAmount: number, lo: number, hi: number): void => {
      const hops = outBy.get(node);
      if (hops === undefined) return;
      for (let i = firstIndexAtOrAfter(hops, hi - CYCLE_WINDOW_MS); i < hops.length; i += 1) {
        const hop = hops[i];
        if (hop.time > lo + CYCLE_WINDOW_MS) break;
        if (budget.left <= 0) return;
        budget.left -= 1;
        if (!amountChains(prevAmount, hop.amount)) continue;
        const newLo = Math.min(lo, hop.time);
        const newHi = Math.max(hi, hop.time);
        if (newHi - newLo > CYCLE_WINDOW_MS) continue;
        if (hop.to === start) {
          if (path.length >= CYCLE_MIN_LENGTH && hop.amount >= CYCLE_TOTAL_RATIO_MIN * first.amount && hop.amount <= CYCLE_RATIO_MAX * first.amount) {
            const key = path.join('\u0000');
            if (!seen.has(key)) {
              seen.add(key);
              cycles.push([...path]);
            }
          }
          continue;
        }
        if (hop.to < start || onPath.has(hop.to) || path.length >= lengthLimit) continue;
        path.push(hop.to);
        onPath.add(hop.to);
        extend(hop.to, hop.amount, newLo, newHi);
        path.pop();
        onPath.delete(hop.to);
      }
    };

    extend(first.to, first.amount, first.time, first.time);
    totalLeft -= CYCLE_STEPS_PER_START - budget.left;
  }

  return cycles;
}

/** Number of entries in `sorted` (ascending) that are strictly smaller than `value`. */
function countBelow(sorted: number[], value: number): number {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid] < value) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
}

/** Pass-through ratio = outVolume / inVolume, capped. With no inflow, any outflow counts as the cap. */
function passThroughRatioOf(inVolume: number, outVolume: number): number {
  if (inVolume > 0) return clamp(safeRatio(outVolume, inVolume), 0, PASS_THROUGH_CAP);
  return outVolume > 0 ? PASS_THROUGH_CAP : 0;
}

/**
 * Computes per-account features from raw transactions. Accepts only { banks, accounts,
 * transactions }. Every value is a finite number, except medianDwellMinutes, which is null
 * when there is no matched dwell.
 */
export function extractFeatures(input: DetectionInput, config: DetectionConfig): Map<string, AccountFeatures> {
  const refEndMs = parseTime(REFERENCE_END_ISO);

  const flows: Flow[] = input.transactions
    .map((tx) => ({
      from: tx.from,
      to: tx.to,
      amount: finiteOr(tx.amount, 0),
      time: parseTime(tx.timestamp),
    }))
    .sort((a, b) => a.time - b.time);

  const outs = new Map<string, Flow[]>();
  const ins = new Map<string, Flow[]>();
  for (const flow of flows) {
    pushTo(outs, flow.from, flow);
    pushTo(ins, flow.to, flow);
  }

  const bankOf = new Map<string, string>();
  const deviceCount = new Map<string, number>();
  for (const account of input.accounts) {
    bankOf.set(account.id, account.bankId);
    deviceCount.set(account.deviceId, (deviceCount.get(account.deviceId) ?? 0) + 1);
  }

  const graph: Graph = { flows, outs, ins, bankOf };

  const cycleCounts = new Map<string, number>();
  for (const cycle of findCycles(input.transactions, config.cycleMaxLength)) {
    for (const member of cycle) {
      cycleCounts.set(member, (cycleCounts.get(member) ?? 0) + 1);
    }
  }

  const sortedInVolumes = input.accounts
    .map((account) => sumAmount(ins.get(account.id) ?? []))
    .sort((a, b) => a - b);
  const accountCount = input.accounts.length;

  const features = new Map<string, AccountFeatures>();
  for (const account of input.accounts) {
    const id = account.id;
    const inFlows = ins.get(id) ?? [];
    const outFlows = outs.get(id) ?? [];
    const touches = [...inFlows, ...outFlows].sort((a, b) => a.time - b.time);

    const inVolume = sumAmount(inFlows);
    const outVolume = sumAmount(outFlows);
    const inByCounterparty = volumeByCounterparty(inFlows, (flow) => flow.from);
    const outByCounterparty = volumeByCounterparty(outFlows, (flow) => flow.to);
    const passThroughRatio = passThroughRatioOf(inVolume, outVolume);
    const structuring = structuringBandResult(inFlows, outFlows, config);
    const volumePercentileRank =
      accountCount > 0 ? clamp(safeRatio(countBelow(sortedInVolumes, inVolume), accountCount), 0, 1) : 0;

    features.set(id, {
      inDegree: inByCounterparty.size,
      outDegree: outByCounterparty.size,
      inVolume,
      outVolume,
      volumePercentileRank,
      txCount: inFlows.length + outFlows.length,
      passThroughRatio,
      medianDwellMinutes: medianDwellMinutes(inFlows, outFlows),
      retentionRatio: 1 - Math.min(1, passThroughRatio),
      counterpartyEntropyIn: normalisedEntropy(inByCounterparty),
      counterpartyEntropyOut: normalisedEntropy(outByCounterparty),
      structuringShare: structuring.structuringShare,
      bandCount: structuring.bandCount,
      crossBankShare: crossBankShare(bankOf.get(id), inFlows, outFlows, bankOf),
      sharedDeviceCount: Math.max(0, (deviceCount.get(account.deviceId) ?? 1) - 1),
      sharedDeviceWithRiskyCount: 0,
      cycleCount: Math.min(CYCLE_COUNT_CAP, cycleCounts.get(id) ?? 0),
      accountAgeDays: finiteOr(account.openedDaysAgo, 0),
      burstRatio: burstRatio(touches),
      periodicityScore: periodicityScore(touches, refEndMs),
      maxChainDepth: maxChainDepth(id, graph),
      neighborRisk: 0,
    });
  }

  return features;
}

