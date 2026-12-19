import type {
  Account,
  AccountKind,
  Bank,
  Channel,
  Dataset,
  Difficulty,
  GroundTruth,
  HardNegative,
  MuleRole,
  PatternType,
  RingSummary,
  Transaction,
} from '../../types/data';
import { DEFAULT_SEED, REFERENCE_END_ISO } from './constants';
import { createRng } from './rng';

export interface GenerateOptions {
  accountCount?: number;
  transactionCount?: number;
  windowDays?: number;
  ringCount?: number;
}

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

const BANKS: Bank[] = [
  { id: 'BNK-01', name: 'Aurora Bank', color: '#6D5BD0' },
  { id: 'BNK-02', name: 'Meridian Trust', color: '#E0A526' },
  { id: 'BNK-03', name: 'Cobalt Savings', color: '#3B7DD8' },
  { id: 'BNK-04', name: 'Northwind Bank', color: '#2FA37A' },
  { id: 'BNK-05', name: 'Sable Cooperative', color: '#B07CC6' },
  { id: 'BNK-06', name: 'Helix Union', color: '#D9534F' },
];

const CITIES = ['Harbor City', 'Lake Ridge', 'Pine Valley', 'Coastal Reach', 'Old Mill'];

const RING_PATTERNS: readonly PatternType[] = [
  'fan_in_fan_out',
  'circular_ring',
  'rapid_pass_through',
  'structuring',
  'cross_bank_chain',
  'dormant_burst',
];

/** Hub plan: 40 legitimate non-individual accounts. */
const HUB_PLAN: ReadonlyArray<{ kind: AccountKind; count: number }> = [
  { kind: 'merchant', count: 10 },
  { kind: 'payroll', count: 6 },
  { kind: 'utility', count: 6 },
  { kind: 'marketplace', count: 8 },
  { kind: 'charity', count: 4 },
  { kind: 'business', count: 6 },
];

const HARD_NEG_SHOPS = 7;
const HARD_NEG_REMITTERS = 6;
const HARD_NEG_FREELANCERS = 6;
const HARD_NEG_LANDLORDS = 6;
const HARD_NEG_ORGANISERS = 10;

const SHOP_REASON =
  'Small shop with a festival-day spike in card and wallet receipts; otherwise steady low-volume sales.';
const REMITTER_REASON =
  'Family remittance receiver: several incoming transfers followed by a rent payment.';
const FREELANCER_REASON =
  'Freelancer receives one large client payment and splits it across a few vendors.';
const ORGANISER_REASON =
  'Group-buy / event organiser: collects payments from a few people and passes almost all of it to a supplier.';
const LANDLORD_REASON = 'Landlord collecting rent from several tenants on the 1st of the month.';

/** Internal draft before ids are assigned. `ms` is epoch milliseconds. */
interface Draft {
  from: string;
  to: string;
  amount: number;
  ms: number;
  channel: Channel;
}

/**
 * Generates a deterministic synthetic dataset. All timestamps fall inside
 * [REFERENCE_END - windowDays, REFERENCE_END]. Pure function of (seed, options).
 *
 * Note: accounts and transactions are counted from the actual output in meta.counts.
 * If accountCount is smaller than the fixed hub, hard-negative and mule budget,
 * the fixed groups are still generated and the count will exceed accountCount.
 */
export function generateDataset(seed: number = DEFAULT_SEED, options: GenerateOptions = {}): Dataset {
  const accountCount = options.accountCount ?? 2400;
  const transactionCount = options.transactionCount ?? 30000;
  const windowDays = options.windowDays ?? 30;
  const ringCount = options.ringCount ?? 14;

  const rng = createRng(seed);
  const refEndMs = Date.parse(REFERENCE_END_ISO);
  const windowStartMs = refEndMs - windowDays * DAY_MS;

  const usedIds = new Set<string>();
  const usedAliases = new Set<string>();
  const accounts: Account[] = [];
  const individuals: Account[] = [];
  const hubsByKind = new Map<AccountKind, Account[]>();
  const hardNegatives: HardNegative[] = [];
  const groundByAcc = new Map<string, GroundTruth>();
  const drafts: Draft[] = [];

  // ---- helpers -----------------------------------------------------------

  const newAccountId = (): string => {
    for (;;) {
      const id = 'ACC-' + String(rng.int(100000, 999999));
      if (!usedIds.has(id)) {
        usedIds.add(id);
        return id;
      }
    }
  };

  const newAlias = (): string => {
    for (;;) {
      const alias = 'Holder ' + String(rng.int(1, 9999)).padStart(4, '0');
      if (!usedAliases.has(alias)) {
        usedAliases.add(alias);
        return alias;
      }
    }
  };

  const newDeviceId = (): string =>
    'DEV-' + rng.int(0, 0xffffff).toString(16).toUpperCase().padStart(6, '0');

  const addAccount = (bankIdx: number, kind: AccountKind, openedDaysAgo: number): Account => {
    const acc: Account = {
      id: newAccountId(),
      bankId: BANKS[bankIdx].id,
      holderAlias: newAlias(),
      kind,
      openedDaysAgo,
      deviceId: newDeviceId(),
      city: rng.pick(CITIES),
    };
    accounts.push(acc);
    return acc;
  };

  const clampMs = (ms: number): number => Math.min(Math.max(ms, windowStartMs), refEndMs - 1);

  const emit = (from: Account | string, to: Account | string, amount: number, ms: number, channel: Channel): void => {
    const fromId = typeof from === 'string' ? from : from.id;
    const toId = typeof to === 'string' ? to : to.id;
    if (fromId === toId) {
      return;
    }
    const amt = Math.max(0.01, Math.round(amount * 100) / 100);
    drafts.push({ from: fromId, to: toId, amount: amt, ms: clampMs(ms), channel });
  };

  const logNormal = (median: number, sigma: number): number =>
    Math.exp(rng.gaussian(Math.log(median), sigma));

  const sampleDistinct = <T>(pool: readonly T[], n: number): T[] => rng.shuffle(pool).slice(0, n);

  const sampleOthers = (pool: readonly Account[], n: number, exclude: Account): Account[] =>
    sampleDistinct(pool, n + 1)
      .filter((a) => a.id !== exclude.id)
      .slice(0, n);

  const pickOther = (pool: readonly Account[], exclude: Account): Account => {
    let candidate = rng.pick(pool);
    while (candidate.id === exclude.id) {
      candidate = rng.pick(pool);
    }
    return candidate;
  };

  // Day-level calendar. Weekends and the 1st / 28th carry more background traffic.
  const dayIdx = Array.from({ length: windowDays }, (_, i) => i);
  const dayStart = (d: number): number => windowStartMs + d * DAY_MS;
  const dayDom = (d: number): number => new Date(dayStart(d)).getUTCDate();
  const dayDow = (d: number): number => new Date(dayStart(d)).getUTCDay();
  const dayWeights = dayIdx.map(
    (d) => (dayDow(d) === 0 || dayDow(d) === 6 ? 1.8 : 1) * (dayDom(d) === 1 || dayDom(d) === 28 ? 2.5 : 1),
  );
  const randomMs = (): number => dayStart(rng.weightedPick(dayIdx, dayWeights)) + rng.int(0, DAY_MS - 1);
  const daysWhere = (pred: (d: number) => boolean): number[] => dayIdx.filter(pred);
  const hubsOf = (kind: AccountKind): Account[] => hubsByKind.get(kind) ?? [];

  const rolesFor = (pattern: PatternType, n: number): MuleRole[] => {
    const roles: MuleRole[] = Array.from({ length: n }, (_, k) => (k === n - 1 ? 'cash_out' : 'layer'));
    switch (pattern) {
      case 'fan_in_fan_out':
        roles[0] = 'collector';
        for (let k = 3; k < n - 1; k++) roles[k] = 'recruit';
        break;
      case 'circular_ring':
        roles[0] = 'controller';
        roles[1] = 'recruit';
        break;
      case 'rapid_pass_through':
      case 'cross_bank_chain':
        roles[0] = 'recruit';
        break;
      case 'structuring':
        roles[0] = 'controller';
        for (let k = 1; k < n - 1; k++) roles[k] = 'recruit';
        break;
      case 'dormant_burst':
        for (let k = 0; k <= n - 3; k++) roles[k] = 'recruit';
        roles[n - 2] = 'collector';
        break;
    }
    return roles;
  };

  // ---- 1. mule ring accounts (created first so the budget is known) ------

  interface RingPlan {
    ringId: string;
    pattern: PatternType;
    difficulty: Difficulty;
    members: Account[];
    roles: MuleRole[];
    base: number;
  }

  const ringPlans: RingPlan[] = [];
  for (let i = 0; i < ringCount; i++) {
    const pattern = RING_PATTERNS[i % RING_PATTERNS.length];
    const difficulty: Difficulty = i % 5 >= 3 ? 'subtle' : 'obvious';
    const ringId = 'RING-' + String(i + 1).padStart(2, '0');
    const size = rng.int(6, 8);
    const bankCount = pattern === 'cross_bank_chain' ? 5 : rng.int(2, 5);
    const ringBanks = rng.shuffle(BANKS.map((_, k) => k)).slice(0, bankCount);
    const dormant = pattern === 'dormant_burst';
    const roles = rolesFor(pattern, size);

    const members: Account[] = [];
    for (let k = 0; k < size; k++) {
      const kind: AccountKind = roles[k] === 'cash_out' && rng.chance(0.5) ? 'business' : 'individual';
      // Subtle rings reuse some aged accounts (compromised or bought), so account age alone does not give them away.
      const aged = difficulty === 'subtle' && !dormant && rng.chance(0.6);
      const acc = addAccount(
        ringBanks[k % bankCount],
        kind,
        dormant ? rng.int(400, 1500) : aged ? rng.int(150, 900) : rng.int(3, 60),
      );
      members.push(acc);
    }

    // 2-3 mule accounts share one device.
    const sharedDevice = newDeviceId();
    for (const m of rng.shuffle(members).slice(0, rng.int(2, 3))) {
      m.deviceId = sharedDevice;
    }

    // Burst patterns sit in the last days; others start anywhere in the window.
    const base = dormant
      ? refEndMs - 3 * DAY_MS + rng.int(0, DAY_MS - 1)
      : windowStartMs + rng.int(0, Math.max(0, windowDays - 7) * DAY_MS);

    ringPlans.push({ ringId, pattern, difficulty, members, roles, base });
    members.forEach((m, k) => {
      groundByAcc.set(m.id, {
        accountId: m.id,
        isMule: true,
        ringId,
        pattern,
        role: roles[k],
        difficulty,
      });
    });
  }

  const muleCount = groundByAcc.size;

  // ---- 2. legitimate hubs -------------------------------------------------

  for (const { kind, count } of HUB_PLAN) {
    const list: Account[] = [];
    for (let i = 0; i < count; i++) {
      list.push(addAccount(rng.int(0, BANKS.length - 1), kind, rng.int(200, 2000)));
    }
    hubsByKind.set(kind, list);
  }

  // ---- 3. hard negatives --------------------------------------------------

  const shops: Account[] = [];
  const remitters: Account[] = [];
  const freelancers: Account[] = [];
  const landlords: Account[] = [];
  for (let i = 0; i < HARD_NEG_SHOPS; i++) {
    shops.push(addAccount(rng.int(0, BANKS.length - 1), 'merchant', rng.int(120, 1500)));
    hardNegatives.push({ accountId: shops[i].id, reason: SHOP_REASON });
  }
  for (let i = 0; i < HARD_NEG_REMITTERS; i++) {
    remitters.push(addAccount(rng.int(0, BANKS.length - 1), 'individual', rng.int(40, 220)));
    hardNegatives.push({ accountId: remitters[i].id, reason: REMITTER_REASON });
  }
  for (let i = 0; i < HARD_NEG_FREELANCERS; i++) {
    freelancers.push(addAccount(rng.int(0, BANKS.length - 1), 'individual', rng.int(30, 200)));
    hardNegatives.push({ accountId: freelancers[i].id, reason: FREELANCER_REASON });
  }
  for (let i = 0; i < HARD_NEG_LANDLORDS; i++) {
    landlords.push(addAccount(rng.int(0, BANKS.length - 1), 'individual', rng.int(120, 1500)));
    hardNegatives.push({ accountId: landlords[i].id, reason: LANDLORD_REASON });
  }

  // Organisers are kept out of the background traffic so their odd pattern is not diluted.
  const organisers: Account[] = [];
  for (let i = 0; i < HARD_NEG_ORGANISERS; i++) {
    organisers.push(addAccount(rng.int(0, BANKS.length - 1), 'individual', rng.int(30, 150)));
    hardNegatives.push({ accountId: organisers[i].id, reason: ORGANISER_REASON });
  }

  // ---- 4. legitimate individuals (fills the account budget) ---------------

  const individualCount = Math.max(0, accountCount - muleCount - HUB_PLAN.reduce((s, h) => s + h.count, 0) - hardNegatives.length);
  const legitByBank: Account[][] = BANKS.map(() => []);
  for (let k = 0; k < individualCount; k++) {
    const bankIdx = rng.int(0, BANKS.length - 1);
    const pool = legitByBank[bankIdx];
    const acc = addAccount(bankIdx, 'individual', rng.int(30, 1800));
    // Family noise: a few legitimate accounts share a device with a neighbour.
    if (pool.length > 0 && rng.chance(0.06)) {
      acc.deviceId = rng.pick(pool).deviceId;
    }
    pool.push(acc);
    individuals.push(acc);
  }
  // Hard-negative individuals are otherwise normal participants.
  for (const a of [...remitters, ...freelancers, ...landlords]) {
    individuals.push(a);
  }

  if (individuals.length === 0) {
    throw new RangeError('generateDataset: no individual accounts; increase accountCount');
  }

  // ---- 5. legitimate hub flows -------------------------------------------

  const merchants = hubsOf('merchant');
  const businesses = hubsOf('business');
  const externals = [...merchants, ...businesses];

  for (const m of merchants) {
    const receipts: Array<{ ms: number; amount: number }> = [];
    const n = rng.int(50, 90);
    for (let i = 0; i < n; i++) {
      const ms = randomMs();
      const amount = logNormal(350, 0.6);
      receipts.push({ ms, amount });
      emit(rng.pick(individuals), m, amount, ms, rng.chance(0.6) ? 'card' : 'wallet');
    }
    // Few outflows: one settlement per week to a business account.
    for (let k = 1; k * 7 <= windowDays; k++) {
      const boundary = windowStartMs + k * 7 * DAY_MS;
      const lower = boundary - 7 * DAY_MS;
      let sum = 0;
      for (const r of receipts) {
        if (r.ms >= lower && r.ms < boundary) sum += r.amount;
      }
      if (sum > 0 && businesses.length > 0) {
        emit(m, rng.pick(businesses), sum * 0.95, boundary + 2 * HOUR_MS, 'transfer');
      }
    }
  }

  const payDays = daysWhere((d) => dayDom(d) === 1 || dayDom(d) === 28);
  for (const p of hubsOf('payroll')) {
    for (const d of payDays) {
      for (const employee of sampleDistinct(individuals, rng.int(15, 25))) {
        emit(p, employee, logNormal(42000, 0.25), dayStart(d) + 9 * HOUR_MS + rng.int(0, 2 * HOUR_MS), 'transfer');
      }
    }
  }

  const peakDays = daysWhere((d) => dayDom(d) === 5);
  for (const u of hubsOf('utility')) {
    for (const d of peakDays) {
      for (const payer of sampleDistinct(individuals, rng.int(120, 200))) {
        emit(
          payer,
          u,
          logNormal(900, 0.4),
          dayStart(d) + rng.int(8 * HOUR_MS, 20 * HOUR_MS),
          rng.chance(0.5) ? 'wallet' : 'transfer',
        );
      }
    }
  }

  for (const mp of hubsOf('marketplace')) {
    for (const d of dayIdx) {
      for (const rider of sampleDistinct(individuals, rng.int(4, 7))) {
        emit(rider, mp, logNormal(180, 0.5), dayStart(d) + rng.int(8 * HOUR_MS, 21 * HOUR_MS), 'wallet');
      }
      for (const driver of sampleDistinct(individuals, rng.int(4, 6))) {
        emit(mp, driver, logNormal(140, 0.4), dayStart(d) + 23 * HOUR_MS + rng.int(0, HOUR_MS - 1), 'wallet');
      }
    }
  }

  for (const c of hubsOf('charity')) {
    const campaign = Math.min(windowDays - 1, rng.int(2, Math.max(2, windowDays - 4)));
    for (const donor of sampleDistinct(individuals, rng.int(100, 150))) {
      emit(donor, c, logNormal(600, 0.7), dayStart(campaign) + rng.int(0, DAY_MS - 1), 'transfer');
    }
    const payoutDay = Math.min(windowDays - 1, campaign + rng.int(1, 3));
    for (const beneficiary of sampleDistinct(individuals, rng.int(6, 10))) {
      emit(c, beneficiary, logNormal(4000, 0.5), dayStart(payoutDay) + rng.int(0, DAY_MS - 1), 'transfer');
    }
  }

  for (const b of businesses) {
    for (let i = 0; i < 4; i++) {
      emit(b, rng.pick(individuals), logNormal(25000, 0.6), randomMs(), 'transfer');
    }
  }

  // ---- 6. hard-negative flows --------------------------------------------

  for (const shop of shops) {
    for (const d of dayIdx) {
      for (let i = 0; i < rng.int(2, 4); i++) {
        emit(
          rng.pick(individuals),
          shop,
          logNormal(300, 0.5),
          dayStart(d) + rng.int(9 * HOUR_MS, 20 * HOUR_MS),
          rng.chance(0.5) ? 'card' : 'wallet',
        );
      }
    }
    const festival = Math.max(0, Math.min(windowDays - 1, rng.int(windowDays - 12, windowDays - 3)));
    for (let i = 0; i < rng.int(60, 90); i++) {
      emit(
        rng.pick(individuals),
        shop,
        logNormal(350, 0.5),
        dayStart(festival) + rng.int(8 * HOUR_MS, 22 * HOUR_MS),
        'card',
      );
    }
  }

  for (const r of remitters) {
    let last = windowStartMs;
    for (let i = 0; i < rng.int(4, 6); i++) {
      const ms = randomMs();
      emit(pickOther(individuals, r), r, logNormal(6000, 0.4), ms, 'transfer');
      last = Math.max(last, ms);
    }
    emit(r, rng.pick(landlords), rng.int(14000, 18000), last + rng.int(1, 6) * HOUR_MS, 'transfer');
  }

  for (const f of freelancers) {
    const t = randomMs();
    const payment = rng.int(90000, 120000);
    emit(pickOther(individuals, f), f, payment, t, 'transfer');
    const vendors = sampleOthers(individuals, rng.int(3, 4), f);
    for (const vendor of vendors) {
      emit(f, vendor, (payment * 0.96) / vendors.length, t + rng.int(20 * MINUTE_MS, 3 * HOUR_MS), 'transfer');
    }
  }

  for (const l of landlords) {
    for (const d of daysWhere((day) => dayDom(day) === 1)) {
      for (const tenant of sampleOthers(individuals, rng.int(5, 8), l)) {
        emit(tenant, l, rng.int(12000, 18000), dayStart(d) + rng.int(9 * HOUR_MS, 12 * HOUR_MS), 'transfer');
      }
    }
  }

  for (const o of organisers) {
    const t0 = windowStartMs + rng.int(0, Math.max(1, windowDays - 6)) * DAY_MS + rng.int(0, DAY_MS - 1);
    let collected = 0;
    for (const payer of sampleDistinct(individuals, rng.int(3, 5))) {
      const amount = rng.int(4000, 9000);
      collected += amount;
      emit(payer, o, amount, t0 + rng.int(0, 2 * DAY_MS), 'transfer');
    }
    // Half pay the supplier within hours (looks like a pass-through); half wait a day or two.
    const quick = rng.chance(0.5);
    const lag = quick ? rng.int(30 * MINUTE_MS, 4 * HOUR_MS) : rng.int(DAY_MS, 3 * DAY_MS);
    const suppliers = sampleOthers(individuals, rng.int(1, 2), o);
    for (const sup of suppliers) {
      emit(o, sup, (collected * 0.97) / suppliers.length, t0 + 2 * DAY_MS + lag, 'transfer');
    }
  }

  // ---- 7. planted mule rings ---------------------------------------------

  for (const plan of ringPlans) {
    const { members: m, base, pattern, difficulty } = plan;
    const n = m.length;
    const subtle = difficulty === 'subtle';
    const scale = subtle ? 0.35 : 1;
    const exit = rng.pick(externals);
    const victim = (): Account => rng.pick(individuals);

    const draftsBefore = drafts.length;

    switch (pattern) {
      case 'fan_in_fan_out': {
        // Victims -> collector (directly or via recruits) -> two layers -> cash_out -> exit.
        const collector = m[0];
        const layers = [m[1], m[2]];
        const cashOut = m[n - 1];
        const recruits = m.slice(3, n - 1);
        const span = (subtle ? 5 : 3) * DAY_MS;
        const recruitRecv = new Map<string, number>();
        let direct = 0;
        for (const v of sampleDistinct(individuals, rng.int(8, 14))) {
          const amount = rng.int(1500, 6000) * scale;
          const ms = base + rng.int(0, span);
          if (recruits.length > 0 && rng.chance(0.4)) {
            const r = rng.pick(recruits);
            emit(v, r, amount, ms, 'transfer');
            recruitRecv.set(r.id, (recruitRecv.get(r.id) ?? 0) + amount);
          } else {
            emit(v, collector, amount, ms, 'transfer');
            direct += amount;
          }
        }
        let inbound = direct;
        for (const r of recruits) {
          const got = recruitRecv.get(r.id) ?? 0;
          if (got > 0) {
            emit(r, collector, got * 0.95, base + span + 30 * MINUTE_MS, 'transfer');
            inbound += got * 0.95;
          }
        }
        const t1 = base + span + HOUR_MS;
        const forward = inbound * 0.96;
        emit(collector, layers[0], forward * 0.5, t1, 'transfer');
        emit(collector, layers[1], forward * 0.5, t1 + 10 * MINUTE_MS, 'transfer');
        emit(layers[0], cashOut, forward * 0.5 * 0.97, t1 + HOUR_MS, 'transfer');
        emit(layers[1], cashOut, forward * 0.5 * 0.97, t1 + HOUR_MS + 5 * MINUTE_MS, 'transfer');
        emit(cashOut, exit, forward * 0.97 * 0.98, t1 + 3 * HOUR_MS, 'transfer');
        break;
      }
      case 'circular_ring': {
        // Cycle over members[0..n-2] with a small fee skimmed each hop; residual exits via cash_out.
        const cycle = m.slice(0, n - 1);
        const cashOut = m[n - 1];
        const L = cycle.length;
        let amt = rng.int(40000, 60000) * scale;
        emit(victim(), cycle[0], amt, base, 'transfer');
        let t = base + 10 * MINUTE_MS;
        const rounds = subtle ? 2 : 3;
        for (let r = 0; r < rounds; r++) {
          for (let i = 0; i < L; i++) {
            emit(cycle[i], cycle[(i + 1) % L], amt, t, 'transfer');
            amt *= 0.985;
            t += rng.int(10, 40) * MINUTE_MS;
          }
        }
        emit(cycle[L - 1], cashOut, amt, t, 'transfer');
        emit(cashOut, exit, amt * 0.97, t + HOUR_MS, 'transfer');
        break;
      }
      case 'rapid_pass_through': {
        // Each hop forwards 97% within minutes; repeated bursts retain ~3% per hop.
        const rounds = subtle ? 3 : 4;
        const gap = subtle ? DAY_MS : 6 * HOUR_MS;
        for (let r = 0; r < rounds; r++) {
          let cur = rng.int(20000, 40000) * scale;
          let t = base + r * gap;
          emit(victim(), m[0], cur, t, 'transfer');
          for (let i = 0; i < n - 1; i++) {
            t += rng.int(2, 8) * MINUTE_MS;
            const next = cur * 0.97;
            emit(m[i], m[i + 1], next, t, 'transfer');
            cur = next;
          }
          emit(m[n - 1], exit, cur * 0.97, t + 3 * MINUTE_MS, 'transfer');
        }
        break;
      }
      case 'structuring': {
        // Controller sends uniform 9500-9990 INR transfers to recruits; recruits pass funds to cash_out.
        const controller = m[0];
        const recruits = m.slice(1, n - 1);
        const cashOut = m[n - 1];
        const perRecruit = subtle ? rng.int(3, 5) : rng.int(8, 12);
        const recruitTotals = new Map<string, number>();
        let total = 0;
        for (const r of recruits) {
          for (let i = 0; i < perRecruit; i++) {
            const amount = rng.int(9500, 9990);
            emit(controller, r, amount, base + rng.int(0, 3 * DAY_MS), 'transfer');
            recruitTotals.set(r.id, (recruitTotals.get(r.id) ?? 0) + amount);
            total += amount;
          }
        }
        for (let k = 0; k < 2; k++) {
          emit(victim(), controller, (total * 1.02) / 2, base - (k + 1) * HOUR_MS, 'transfer');
        }
        let forwarded = 0;
        for (const r of recruits) {
          const got = recruitTotals.get(r.id) ?? 0;
          emit(r, cashOut, got * 0.98, base + 3 * DAY_MS + rng.int(HOUR_MS, 6 * HOUR_MS), 'transfer');
          forwarded += got * 0.98;
        }
        emit(cashOut, exit, forwarded * 0.97, base + 3 * DAY_MS + 8 * HOUR_MS, 'transfer');
        break;
      }
      case 'cross_bank_chain': {
        // Chain across 5 banks, every hop 6-12 minutes, so the whole chain completes in under 2 hours.
        let amt = rng.int(30000, 60000) * scale;
        let t = base;
        emit(victim(), m[0], amt, t, 'transfer');
        for (let i = 0; i < n - 1; i++) {
          t += rng.int(6, 12) * MINUTE_MS;
          const next = amt * 0.98;
          emit(m[i], m[i + 1], next, t, 'transfer');
          amt = next;
        }
        emit(m[n - 1], exit, amt * 0.97, t + 5 * MINUTE_MS, 'transfer');
        break;
      }
      case 'dormant_burst': {
        // Old accounts with thin history, then a 48-hour burst through recruits -> collector -> cash_out.
        for (const acc of m) {
          emit(victim(), acc, rng.int(200, 500), windowStartMs + rng.int(0, Math.max(0, windowDays - 10) * DAY_MS), 'transfer');
        }
        const collector = m[n - 2];
        const cashOut = m[n - 1];
        const recruits = m.slice(0, n - 2);
        let inbound = 0;
        for (const r of recruits) {
          const amount = rng.int(200000, 400000) * scale;
          emit(victim(), r, amount, base + rng.int(0, 6 * HOUR_MS), 'transfer');
          emit(r, collector, amount * 0.97, base + rng.int(6 * HOUR_MS, 20 * HOUR_MS), 'transfer');
          inbound += amount * 0.97;
        }
        emit(collector, cashOut, inbound * 0.97, base + 24 * HOUR_MS, 'transfer');
        emit(cashOut, exit, inbound * 0.97 * 0.95, base + 40 * HOUR_MS, 'transfer');
        break;
      }
    }

    // Subtle rings move more slowly: stretch their timeline (up to 5x) so dwell times are hours, not minutes.
    if (subtle) {
      let maxOffset = 1;
      for (let i = draftsBefore; i < drafts.length; i++) maxOffset = Math.max(maxOffset, drafts[i].ms - base);
      const factor = Math.min(5, Math.max(1, (refEndMs - 1 - base) / maxOffset));
      for (let i = draftsBefore; i < drafts.length; i++) {
        drafts[i].ms = Math.floor(base + (drafts[i].ms - base) * factor);
      }
    }

    // Subtle rings: one or two members also behave normally.
    if (subtle) {
      for (const normal of rng.shuffle(m).slice(0, rng.int(1, 2))) {
        for (let i = 0; i < rng.int(2, 3); i++) {
          const other = pickOther(individuals, normal);
          emit(normal, other, logNormal(900, 0.8), randomMs(), 'transfer');
          emit(other, normal, logNormal(900, 0.8), randomMs(), 'transfer');
        }
      }
    }
  }

  // ---- 8. background individual P2P --------------------------------------

  const backgroundCount = Math.max(0, transactionCount - drafts.length);
  for (let i = 0; i < backgroundCount; i++) {
    const a = rng.pick(individuals);
    const b = pickOther(individuals, a);
    emit(a, b, logNormal(900, 0.9), randomMs(), rng.chance(0.7) ? 'transfer' : 'wallet');
  }

  // ---- 9. finalise: sort, assign ids, ground truth, ring summaries ---------

  drafts.sort((x, y) => x.ms - y.ms);

  const transactions: Transaction[] = drafts.map((d, i) => ({
    id: 'TXN-' + String(10000000 + i),
    from: d.from,
    to: d.to,
    amount: d.amount,
    timestamp: new Date(d.ms).toISOString(),
    channel: d.channel,
  }));

  const groundTruth: GroundTruth[] = accounts.map(
    (a) => groundByAcc.get(a.id) ?? { accountId: a.id, isMule: false },
  );

  const ringOf = new Map<string, string>();
  for (const plan of ringPlans) {
    for (const m of plan.members) {
      ringOf.set(m.id, plan.ringId);
    }
  }

  // totalLaundered = sum of amounts moved from ring members to accounts outside the ring.
  const laundered = new Map<string, number>();
  for (const d of drafts) {
    const fromRing = ringOf.get(d.from);
    if (fromRing !== undefined && ringOf.get(d.to) !== fromRing) {
      laundered.set(fromRing, (laundered.get(fromRing) ?? 0) + d.amount);
    }
  }

  const accountBankById = new Map(accounts.map((a) => [a.id, a.bankId]));
  const rings: RingSummary[] = ringPlans.map((plan) => {
    const bankSet = new Set(plan.members.map((m) => accountBankById.get(m.id) ?? ''));
    return {
      id: plan.ringId,
      pattern: plan.pattern,
      accountIds: plan.members.map((m) => m.id),
      totalLaundered: Math.round((laundered.get(plan.ringId) ?? 0) * 100) / 100,
      bankIdsInvolved: BANKS.map((b) => b.id).filter((id) => bankSet.has(id)),
    };
  });

  const hubCount = accounts.filter((a) => a.kind !== 'individual' && !groundByAcc.has(a.id)).length;

  return {
    banks: BANKS.map((b) => ({ ...b })),
    accounts,
    transactions,
    groundTruth,
    hardNegatives,
    rings,
    meta: {
      seed,
      // Fixed reference time keeps output deterministic; never Date.now().
      generatedAt: REFERENCE_END_ISO,
      windowDays,
      counts: {
        accounts: accounts.length,
        transactions: transactions.length,
        banks: BANKS.length,
        hubs: hubCount,
        rings: rings.length,
        mules: groundByAcc.size,
        hardNegatives: hardNegatives.length,
      },
    },
  };
}
