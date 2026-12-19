/**
 * Detection must never read ground truth (ringId, role, pattern, difficulty). Ground truth is used only by src/lib/detection/evaluate.ts.
 *
 * Scoring uses only: account.kind, account.bankId, account.deviceId, account.openedDaysAgo (via features),
 * and transactions. Output is a review priority, not a finding of wrongdoing.
 */
import type { Account, Transaction } from '../../types/data';
import type {
  AccountFeatures,
  DetectionConfig,
  DetectionInput,
  Protection,
  ProtectionCode,
  Reason,
  ReasonCode,
  RiskLevel,
  RiskResult,
} from '../../types/detection';
import { MAX_DAMPENING, MAX_NEIGHBOR_CONTRIBUTION, TUNING } from './config';

/** A reason is listed only when its sub-score is strictly above this. */
const REASON_MIN_SUB = 0.25;
const BUSINESS_KINDS: ReadonlySet<string> = new Set(['merchant', 'payroll', 'marketplace', 'utility', 'charity']);

/** Reasons computed from features alone. CASH_OUT_PROXIMITY and RISKY_NEIGHBORHOOD are added in later passes. */
const CORE_CODES: ReadonlyArray<ReasonCode> = [
  'RAPID_PASS_THROUGH',
  'FAN_IN_THEN_OUT',
  'CIRCULAR_FLOW',
  'STRUCTURING',
  'CROSS_BANK_HOPPING',
  'SHARED_DEVICE',
  'NEW_ACCOUNT_HIGH_VOLUME',
  'DORMANT_BURST',
  'LOW_RETENTION',
];

const REASON_LABELS: Record<ReasonCode, string> = {
  RAPID_PASS_THROUGH: 'Rapid pass-through',
  FAN_IN_THEN_OUT: 'Fan-in then fan-out',
  CIRCULAR_FLOW: 'Circular flow',
  STRUCTURING: 'Structuring-like amounts',
  CROSS_BANK_HOPPING: 'Cross-bank hopping',
  SHARED_DEVICE: 'Shared device',
  NEW_ACCOUNT_HIGH_VOLUME: 'New account, high volume',
  DORMANT_BURST: 'Burst of activity in a short window',
  LOW_RETENTION: 'Low retention',
  RISKY_NEIGHBORHOOD: 'Risky neighbourhood',
  CASH_OUT_PROXIMITY: 'Cash-out proximity',
};

const PROTECTION_LABELS: Record<ProtectionCode, string> = {
  REGULAR_SETTLEMENT: 'Regular settlement',
  DIVERSE_STABLE_COUNTERPARTIES: 'Diverse stable counterparties',
  BALANCE_RETENTION: 'Balance retention',
  ESTABLISHED_ACCOUNT: 'Established account',
  SCHEDULED_PAYOUT_PATTERN: 'Scheduled payout pattern',
  DECLARED_BUSINESS_PROFILE: 'Declared business profile',
};

/** Graph facts derived from transactions only. */
interface GraphContext {
  /** Symmetric volume between two accounts (both directions summed); self-transfers excluded. */
  neighborVolume: Map<string, Map<string, number>>;
  /** Distinct accounts that sent money to each account. */
  incomingFrom: Map<string, Set<string>>;
  /** Outgoing transaction count per account (self-transfers excluded). */
  outCount: Map<string, number>;
  /** Outgoing transactions with channel 'cash_out' per account. */
  cashOutCount: Map<string, number>;
}

/** A reason before it is turned into a public Reason. */
interface Draft {
  code: ReasonCode;
  contribution: number;
  evidence: string;
}

/** A protection before blocking and caps are applied. `max` is the most points it can remove. */
interface ProtDraft {
  code: ProtectionCode;
  max: number;
  sub: number;
  behavioural: boolean;
  evidence: string;
}

interface WorkEntry {
  id: string;
  account: Account | undefined;
  f: AccountFeatures;
  drafts: Draft[];
  protDrafts: ProtDraft[];
  /** Percentile (0-1) of max(inVolume, outVolume) among active accounts. */
  volRank: number;
  /** Sum of all reason contributions before neighbour and protection adjustments. */
  rawNoNb: number;
  /** Score after protections but before neighbour effects. Used to decide who counts as flagged. */
  baseScore: number;
}

function clamp01(x: number): number {
  if (!Number.isFinite(x)) return 0;
  return Math.min(1, Math.max(0, x));
}

function clampScore(x: number): number {
  if (!Number.isFinite(x)) return 0;
  return Math.min(100, Math.max(0, x));
}

function safeRatio(num: number, den: number): number {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return 0;
  return num / den;
}

/** Linear ramp: 0 at lo, 1 at hi, clamped. lo > hi gives a decreasing ramp. */
function ramp(x: number, lo: number, hi: number): number {
  if (!Number.isFinite(x)) return 0;
  if (lo === hi) return x >= hi ? 1 : 0;
  return clamp01((x - lo) / (hi - lo));
}

function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

function pct(x: number): string {
  return `${Math.round(clamp01(x) * 100)}%`;
}

/** Indian-style money text: 4.2L, 1.35Cr, or a plain number below one lakh. */
function money(n: number): string {
  const v = Number.isFinite(n) ? Math.max(0, n) : 0;
  if (v >= 1e7) return `${(v / 1e7).toFixed(2)}Cr`;
  if (v >= 1e5) return `${(v / 1e5).toFixed(1)}L`;
  return Math.round(v).toLocaleString('en-IN');
}

function countBelow(sorted: number[], value: number): number {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid] < value) low = mid + 1;
    else high = mid;
  }
  return low;
}

function levelFor(score: number, config: DetectionConfig): RiskLevel {
  if (score >= config.thresholds.high) return 'high';
  if (score >= config.thresholds.medium) return 'medium';
  return 'low';
}

function isFlagged(level: RiskLevel | undefined): boolean {
  return level === 'medium' || level === 'high';
}

function sumContrib(drafts: ReadonlyArray<Draft>): number {
  let total = 0;
  for (const d of drafts) total += d.contribution;
  return total;
}

function buildGraphContext(transactions: ReadonlyArray<Transaction>): GraphContext {
  const neighborVolume = new Map<string, Map<string, number>>();
  const incomingFrom = new Map<string, Set<string>>();
  const outCount = new Map<string, number>();
  const cashOutCount = new Map<string, number>();

  const addVolume = (a: string, b: string, amount: number): void => {
    let row = neighborVolume.get(a);
    if (!row) {
      row = new Map<string, number>();
      neighborVolume.set(a, row);
    }
    row.set(b, (row.get(b) ?? 0) + amount);
  };

  for (const tx of transactions) {
    if (tx.from === tx.to) continue;
    const amount = Number.isFinite(tx.amount) ? Math.max(0, tx.amount) : 0;
    addVolume(tx.from, tx.to, amount);
    addVolume(tx.to, tx.from, amount);

    let incoming = incomingFrom.get(tx.to);
    if (!incoming) {
      incoming = new Set<string>();
      incomingFrom.set(tx.to, incoming);
    }
    incoming.add(tx.from);

    outCount.set(tx.from, (outCount.get(tx.from) ?? 0) + 1);
    if (tx.channel === 'cash_out') {
      cashOutCount.set(tx.from, (cashOutCount.get(tx.from) ?? 0) + 1);
    }
  }

  return { neighborVolume, incomingFrom, outCount, cashOutCount };
}

/** Sub-score in [0,1] for one core reason. Returns 0 when the reason's preconditions are not met. */
function subScore(code: ReasonCode, f: AccountFeatures, volRank: number): number {
  const T = TUNING;
  switch (code) {
    case 'RAPID_PASS_THROUGH': {
      if (f.txCount < T.rapid.minTx || f.outVolume < T.rapid.minOutVolume) return 0;
      if (f.medianDwellMinutes === null) return 0;
      return (
        ramp(f.passThroughRatio, T.rapid.ptLo, T.rapid.ptHi) *
        ramp(f.medianDwellMinutes, T.rapid.dwellSlow, T.rapid.dwellFast)
      );
    }
    case 'NEW_ACCOUNT_HIGH_VOLUME':
      return (
        ramp(f.accountAgeDays, T.newAccount.ageLo, T.newAccount.ageHi) *
        ramp(volRank, T.newAccount.volLo, T.newAccount.volHi) *
        ramp(f.passThroughRatio, T.newAccount.ptLo, T.newAccount.ptHi)
      );
    case 'DORMANT_BURST':
      return (
        ramp(f.burstRatio, T.burst.lo, T.burst.hi) *
        ramp(f.txCount, T.burst.txLo, T.burst.txHi) *
        ramp(volRank, T.burst.volLo, T.burst.volHi)
      );
    case 'FAN_IN_THEN_OUT': {
      const fanIn =
        ramp(f.inDegree, T.fan.degLo, T.fan.degHi) *
        ramp(f.inDegree / Math.max(1, f.outDegree), T.fan.ratioLo, T.fan.ratioHi);
      const fanOut =
        ramp(f.outDegree, T.fan.degLo, T.fan.degHi) *
        ramp(f.outDegree / Math.max(1, f.inDegree), T.fan.ratioLo, T.fan.ratioHi);
      return Math.max(fanIn, fanOut) * ramp(f.passThroughRatio, T.fan.ptLo, T.fan.ptHi);
    }
    case 'CIRCULAR_FLOW':
      return f.cycleCount <= 0 ? 0 : Math.min(1, T.circular.base + T.circular.step * (f.cycleCount - 1));
    case 'STRUCTURING':
      return (
        ramp(f.structuringShare, T.structuring.shareLo, T.structuring.shareHi) *
        ramp(f.bandCount, T.structuring.bandLo, T.structuring.bandHi)
      );
    case 'CROSS_BANK_HOPPING':
      return (
        ramp(f.maxChainDepth, T.crossBank.depthLo, T.crossBank.depthHi) *
        ramp(f.crossBankShare, T.crossBank.shareLo, T.crossBank.shareHi)
      );
    case 'LOW_RETENTION': {
      const L = T.lowRetention;
      if (f.txCount < L.minTx) return 0;
      if (!(f.accountAgeDays < L.youngDays || f.txCount <= L.maxTxIfOld)) return 0;
      return ramp(f.retentionRatio, L.lo, L.hi);
    }
    case 'SHARED_DEVICE':
      if (f.sharedDeviceWithRiskyCount >= 1) return T.sharedDevice.risky;
      return f.sharedDeviceCount >= 1 ? T.sharedDevice.base : 0;
    default:
      // CASH_OUT_PROXIMITY and RISKY_NEIGHBORHOOD are not feature-only reasons.
      return 0;
  }
}

function coreEvidence(code: ReasonCode, f: AccountFeatures, config: DetectionConfig): string {
  switch (code) {
    case 'RAPID_PASS_THROUGH': {
      const dwell = f.medianDwellMinutes === null ? 0 : Math.round(f.medianDwellMinutes);
      return `Forwarded ${pct(f.passThroughRatio)} of ${money(f.inVolume)} received within a median of ${dwell} minutes`;
    }
    case 'NEW_ACCOUNT_HIGH_VOLUME':
      return `Opened ${f.accountAgeDays} days ago and already moved ${money(f.inVolume + f.outVolume)}, forwarding ${pct(f.passThroughRatio)} of inflow`;
    case 'DORMANT_BURST':
      return `${pct(f.burstRatio)} of volume falls in one 48-hour window across only ${f.txCount} transactions (account opened ${f.accountAgeDays} days ago)`;
    case 'FAN_IN_THEN_OUT':
      return `${f.inDegree} inbound and ${f.outDegree} outbound counterparties; ${pct(f.passThroughRatio)} of inflow passed on`;
    case 'CIRCULAR_FLOW':
      return `Sits in ${f.cycleCount} circular ${f.cycleCount === 1 ? 'flow' : 'flows'} of up to ${config.cycleMaxLength} hops with matching amounts inside ${config.cycleMaxWindowHours} hours`;
    case 'STRUCTURING':
      return `${f.bandCount} transfers (${pct(f.structuringShare)} of that direction) sit just under the ${money(config.structuringThreshold)} threshold`;
    case 'CROSS_BANK_HOPPING':
      return `Funds hop through ${f.maxChainDepth} accounts within 2-hour steps; ${pct(f.crossBankShare)} of flow crosses banks`;
    case 'LOW_RETENTION':
      return `Retained only ${pct(f.retentionRatio)} of ${money(f.inVolume)} received over ${f.txCount} transactions`;
    case 'SHARED_DEVICE':
      return `Device shared with ${f.sharedDeviceCount} other account(s), ${f.sharedDeviceWithRiskyCount} of them flagged`;
    default:
      return '';
  }
}

/** Creates a draft only when the sub-score is above REASON_MIN_SUB. Contribution = sub * configured weight. */
function makeDraft(code: ReasonCode, sub: number, evidence: string, config: DetectionConfig): Draft | null {
  const s = clamp01(sub);
  if (s <= REASON_MIN_SUB) return null;
  return { code, contribution: s * config.weights[code], evidence };
}

/** Candidate protections from features. Blocking and caps are applied in resolveProtections. */
function protectionDrafts(f: AccountFeatures, kind: string | undefined, config: DetectionConfig): ProtDraft[] {
  const P = TUNING.protection;
  const out: ProtDraft[] = [];

  const payoutLike = f.outDegree >= P.payoutMinOutDegree && f.outVolume > f.inVolume * P.payoutOutVsIn;
  const periodicCode: ProtectionCode = payoutLike ? 'SCHEDULED_PAYOUT_PATTERN' : 'REGULAR_SETTLEMENT';
  out.push({
    code: periodicCode,
    max: config.dampening[periodicCode],
    sub: ramp(f.periodicityScore, P.periodicLo, P.periodicHi),
    behavioural: true,
    evidence: payoutLike
      ? `Payout-like fan-out to ${f.outDegree} payees with periodicity ${f.periodicityScore.toFixed(2)}`
      : `Regular settlement rhythm: periodicity ${f.periodicityScore.toFixed(2)} over ${f.txCount} transactions`,
  });

  const entropy = Math.max(f.counterpartyEntropyIn, f.counterpartyEntropyOut);
  const degree = Math.max(f.inDegree, f.outDegree);
  out.push({
    code: 'DIVERSE_STABLE_COUNTERPARTIES',
    max: config.dampening.DIVERSE_STABLE_COUNTERPARTIES,
    sub: ramp(entropy, P.entropyLo, P.entropyHi) * ramp(degree, P.degreeLo, P.degreeHi),
    behavioural: true,
    evidence: `${degree} counterparties with evenly spread volume (entropy ${entropy.toFixed(2)})`,
  });

  out.push({
    code: 'BALANCE_RETENTION',
    max: config.dampening.BALANCE_RETENTION,
    sub: f.txCount >= P.retentionMinTx ? ramp(f.retentionRatio, P.retentionLo, P.retentionHi) : 0,
    behavioural: true,
    evidence: `Retains ${pct(f.retentionRatio)} of ${money(f.inVolume)} received over ${f.txCount} transactions`,
  });

  out.push({
    code: 'ESTABLISHED_ACCOUNT',
    max: config.dampening.ESTABLISHED_ACCOUNT,
    sub: f.burstRatio < P.establishedMaxBurst ? ramp(f.accountAgeDays, P.establishedLo, P.establishedHi) : 0,
    behavioural: false,
    evidence: `Opened ${f.accountAgeDays} days ago with steady (non-bursty) activity`,
  });

  out.push({
    code: 'DECLARED_BUSINESS_PROFILE',
    max: config.dampening.DECLARED_BUSINESS_PROFILE,
    sub: kind !== undefined && BUSINESS_KINDS.has(kind) ? 1 : 0,
    behavioural: false,
    evidence: `Declared profile: ${kind ?? 'unknown'}`,
  });

  return out;
}

/**
 * Applies blocking and caps. Returns the protections to show and the total points removed.
 * Blocked or disabled => nothing. Established + declared-profile together stay under softCap unless a
 * behavioural protection is strong. Total never exceeds MAX_DAMPENING.
 */
function resolveProtections(
  drafts: ReadonlyArray<ProtDraft>,
  blocked: boolean,
  disabled: boolean,
): { protections: Protection[]; total: number } {
  if (blocked || disabled) return { protections: [], total: 0 };
  const P = TUNING.protection;

  const items = drafts
    .filter((d) => d.sub > REASON_MIN_SUB)
    .map((d) => ({ d, pts: d.max * d.sub }));

  const strongBehaviour = items.some((i) => i.d.behavioural && i.d.sub >= P.behaviouralStrong);
  if (!strongBehaviour) {
    const soft = items.filter((i) => !i.d.behavioural);
    const softTotal = soft.reduce((sum, i) => sum + i.pts, 0);
    if (softTotal > P.softCap) {
      const scale = P.softCap / softTotal;
      for (const i of soft) i.pts *= scale;
    }
  }

  let total = items.reduce((sum, i) => sum + i.pts, 0);
  if (total > MAX_DAMPENING) {
    const scale = MAX_DAMPENING / total;
    for (const i of items) i.pts *= scale;
    total = MAX_DAMPENING;
  }

  const protections: Protection[] = items.map((i) => ({
    code: i.d.code,
    label: PROTECTION_LABELS[i.d.code],
    dampening: round1(i.pts),
    evidence: i.d.evidence,
  }));
  return { protections, total };
}

/**
 * Scores every account in `features` using only the input's accounts and transactions.
 *
 * Pipeline:
 *  1. Core reasons from features (sub-score > 0.25 listed; contribution = sub * weight).
 *  2. Protections are evaluated up front so hubs are not treated as flagged when they spread risk to neighbours.
 *  3. CASH_OUT_PROXIMITY from core levels of incoming counterparties.
 *  4. Neighbour risk from flagged counterparties, config.neighborPasses times (earlier contribution counts at half weight).
 *  5. Pass B: SHARED_DEVICE recomputed with flagged-peer counts, plus RISKY_NEIGHBORHOOD.
 *  6. Final score = clamp(round(raw + neighbour - dampening), 0, 100). Neighbourhood can never alone create 'high'.
 *
 * Reason.weight is the contribution rounded to one decimal place. Reasons are sorted by unrounded contribution.
 * RISKY_NEIGHBORHOOD is a reason but is NOT added again in the score: the score adds the neighbour contribution once.
 */
export function scoreAccounts(
  input: DetectionInput,
  features: Map<string, AccountFeatures>,
  config: DetectionConfig,
  options?: { disableProtections?: boolean },
): Record<string, RiskResult> {
  const disableProtections = options?.disableProtections === true;
  const passes = Number.isFinite(config.neighborPasses) ? Math.max(0, Math.floor(config.neighborPasses)) : 0;

  const accountById = new Map<string, Account>();
  for (const account of input.accounts) accountById.set(account.id, account);

  const ctx = buildGraphContext(input.transactions);

  const entries: WorkEntry[] = [];
  const byId = new Map<string, WorkEntry>();
  for (const [id, f] of features) {
    const entry: WorkEntry = {
      id,
      account: accountById.get(id),
      f: { ...f, neighborRisk: 0, sharedDeviceWithRiskyCount: 0 },
      drafts: [],
      protDrafts: [],
      volRank: 0,
      rawNoNb: 0,
      baseScore: 0,
    };
    entries.push(entry);
    byId.set(id, entry);
  }

  // Accounts with no transactions score 0 and get no reasons.
  const active = entries.filter((e) => e.f.txCount > 0);
  const sortedVol = active.map((e) => Math.max(e.f.inVolume, e.f.outVolume)).sort((a, b) => a - b);
  for (const e of active) {
    e.volRank = clamp01(safeRatio(countBelow(sortedVol, Math.max(e.f.inVolume, e.f.outVolume)), active.length));
  }

  // Pass A1: core reasons and protection candidates.
  const coreLevel = new Map<string, RiskLevel>();
  for (const e of active) {
    for (const code of CORE_CODES) {
      const draft = makeDraft(code, subScore(code, e.f, e.volRank), coreEvidence(code, e.f, config), config);
      if (draft) e.drafts.push(draft);
    }
    e.protDrafts = protectionDrafts(e.f, e.account?.kind, config);
    const circular = e.drafts.some((d) => d.code === 'CIRCULAR_FLOW');
    const damp = resolveProtections(e.protDrafts, circular, disableProtections).total;
    coreLevel.set(e.id, levelFor(clampScore(Math.round(sumContrib(e.drafts) - damp)), config));
  }

  // Pass A2: cash-out proximity, then the protected base score.
  for (const e of active) {
    const incomers = ctx.incomingFrom.get(e.id);
    const incomerCount = incomers ? incomers.size : 0;
    let flagged = 0;
    if (incomers) {
      for (const from of incomers) {
        if (isFlagged(coreLevel.get(from))) flagged++;
      }
    }
    const cashShare = safeRatio(ctx.cashOutCount.get(e.id) ?? 0, ctx.outCount.get(e.id) ?? 0);
    if (flagged > 0) {
      const sub = ramp(cashShare, TUNING.cashOut.lo, TUNING.cashOut.hi);
      const evidence = `${flagged} of ${incomerCount} inbound counterparties are already flagged; ${pct(cashShare)} of outgoing transfers are cash-outs`;
      const draft = makeDraft('CASH_OUT_PROXIMITY', sub, evidence, config);
      if (draft) e.drafts.push(draft);
    }
    e.rawNoNb = sumContrib(e.drafts);
    const circular = e.drafts.some((d) => d.code === 'CIRCULAR_FLOW');
    const damp = resolveProtections(e.protDrafts, circular, disableProtections).total;
    e.baseScore = clampScore(Math.round(e.rawNoNb - damp));
  }

  // Base levels are fixed from here on and decide which counterparties count as flagged.
  const baseLevel = new Map<string, RiskLevel>();
  for (const e of active) baseLevel.set(e.id, levelFor(e.baseScore, config));

  // Neighbour propagation: volume-weighted average of flagged counterparties' scores.
  let nbContrib = new Map<string, number>();
  let nbRisk = new Map<string, number>();
  for (let pass = 0; pass < passes; pass++) {
    const nextContrib = new Map<string, number>();
    const nextRisk = new Map<string, number>();
    for (const e of active) {
      const row = ctx.neighborVolume.get(e.id);
      let total = 0;
      let weighted = 0;
      if (row) {
        for (const [cp, vol] of row) {
          total += vol;
          const cpEntry = byId.get(cp);
          if (cpEntry && isFlagged(baseLevel.get(cp))) {
            weighted += vol * clampScore(cpEntry.baseScore + 0.5 * (nbContrib.get(cp) ?? 0));
          }
        }
      }
      // Unflagged counterparties add to the denominator only, so ordinary volume dilutes the average.
      const risk = clampScore(safeRatio(weighted, total));
      nextRisk.set(e.id, risk);
      nextContrib.set(e.id, Math.min(MAX_NEIGHBOR_CONTRIBUTION, risk * TUNING.neighborFactor));
    }
    nbContrib = nextContrib;
    nbRisk = nextRisk;
  }

  for (const c of nbContrib.values()) {
    if (!(c >= 0 && c <= MAX_NEIGHBOR_CONTRIBUTION)) {
      throw new Error('Invariant violated: neighbour contribution exceeded MAX_NEIGHBOR_CONTRIBUTION');
    }
  }

  // Pass B: shared-device counts of flagged peers, risky-neighbourhood reason.
  const deviceGroups = new Map<string, string[]>();
  for (const e of active) {
    const dev = e.account?.deviceId;
    if (dev === undefined) continue;
    const group = deviceGroups.get(dev);
    if (group) group.push(e.id);
    else deviceGroups.set(dev, [e.id]);
  }

  for (const e of active) {
    const dev = e.account?.deviceId;
    let risky = 0;
    if (dev !== undefined) {
      for (const other of deviceGroups.get(dev) ?? []) {
        if (other !== e.id && isFlagged(baseLevel.get(other))) risky++;
      }
    }
    e.f = { ...e.f, sharedDeviceWithRiskyCount: risky };
    e.drafts = e.drafts.filter((d) => d.code !== 'SHARED_DEVICE');
    const sharedDraft = makeDraft(
      'SHARED_DEVICE',
      subScore('SHARED_DEVICE', e.f, e.volRank),
      coreEvidence('SHARED_DEVICE', e.f, config),
      config,
    );
    if (sharedDraft) e.drafts.push(sharedDraft);

    const risk = nbRisk.get(e.id) ?? 0;
    const nb = nbContrib.get(e.id) ?? 0;
    e.f = { ...e.f, neighborRisk: risk };
    if (nb > 2) {
      e.drafts.push({
        code: 'RISKY_NEIGHBORHOOD',
        contribution: nb,
        evidence: `Counterparties carry neighbour risk ${Math.round(risk)}/100 from flagged accounts`,
      });
    }
  }

  const results: Record<string, RiskResult> = {};

  for (const e of entries) {
    if (!(e.f.txCount > 0)) {
      results[e.id] = { accountId: e.id, score: 0, level: 'low', reasons: [], protections: [], features: e.f };
      continue;
    }

    const sorted = [...e.drafts].sort((a, b) => b.contribution - a.contribution);
    const reasons: Reason[] = sorted.map((d) => ({
      code: d.code,
      label: REASON_LABELS[d.code],
      weight: round1(d.contribution),
      evidence: d.evidence,
    }));

    const rawNoRisky = sumContrib(e.drafts.filter((d) => d.code !== 'RISKY_NEIGHBORHOOD'));
    const nb = nbContrib.get(e.id) ?? 0;

    // Strong structural evidence overrides protection.
    const blocked =
      e.drafts.some((d) => d.code === 'CIRCULAR_FLOW') ||
      (e.f.sharedDeviceWithRiskyCount > 0 && e.drafts.some((d) => d.code === 'SHARED_DEVICE'));

    const { protections, total: applied } = resolveProtections(e.protDrafts, blocked, disableProtections);

    const preNeighbour = rawNoRisky - applied;
    let score = clampScore(Math.round(preNeighbour + nb));
    // Neighbourhood alone must never push an account into 'high'.
    if (preNeighbour < config.thresholds.high && score >= config.thresholds.high) {
      score = config.thresholds.high - 1;
    }

    results[e.id] = {
      accountId: e.id,
      score,
      level: levelFor(score, config),
      reasons,
      protections,
      features: e.f,
    };
  }

  return results;
}
