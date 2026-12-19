import type { DetectionConfig } from '../../types/detection';

/** Upper bound on the total points protections can remove from one account's score. */
export const MAX_DAMPENING = 45;

/** Upper bound on the points neighbour risk can add to one account's score. */
export const MAX_NEIGHBOR_CONTRIBUTION = 15;

/**
 * Calibration constants. ramp(x, lo, hi) rises from 0 at lo to 1 at hi (clamped).
 * When lo > hi the ramp is decreasing (1 at hi or below, 0 at lo or above).
 * Values were set from the feature distributions printed by `npm run diagnose`.
 */
export const TUNING = {
  rapid: { ptLo: 0.75, ptHi: 0.93, dwellSlow: 900, dwellFast: 120, minTx: 2, minOutVolume: 5000 },
  newAccount: { ageLo: 90, ageHi: 45, volLo: 0.35, volHi: 0.7, ptLo: 0.75, ptHi: 0.93 },
  /** Activity concentrated in one 48h window, on an account with few transactions. Applies at any account age. */
  burst: { lo: 0.6, hi: 0.95, txLo: 14, txHi: 4, volLo: 0.3, volHi: 0.65 },
  fan: { degLo: 3, degHi: 8, ratioLo: 2, ratioHi: 5, ptLo: 0.75, ptHi: 0.93 },
  circular: { base: 0.8, step: 0.1 },
  structuring: { shareLo: 0.3, shareHi: 0.8, bandLo: 1, bandHi: 3 },
  crossBank: { depthLo: 1, depthHi: 4, shareLo: 0.9, shareHi: 1.0 },
  lowRetention: { lo: 0.12, hi: 0.03, youngDays: 120, maxTxIfOld: 8, minTx: 2 },
  sharedDevice: { base: 0.35, risky: 1.0 },
  cashOut: { lo: 0.3, hi: 0.8 },
  neighborFactor: 0.15,
  protection: {
    periodicLo: 0.15,
    periodicHi: 0.4,
    payoutMinOutDegree: 5,
    payoutOutVsIn: 0.7,
    entropyLo: 0.7,
    entropyHi: 0.85,
    degreeLo: 8,
    degreeHi: 25,
    retentionLo: 0.1,
    retentionHi: 0.35,
    retentionMinTx: 10,
    establishedLo: 180,
    establishedHi: 540,
    establishedMaxBurst: 0.6,
    /** Established + declared-profile protections together stay under this unless a behavioural protection is strong. */
    softCap: 12,
    behaviouralStrong: 0.5,
  },
} as const;

export const defaultConfig: DetectionConfig = {
  weights: {
    RAPID_PASS_THROUGH: 30,
    FAN_IN_THEN_OUT: 22,
    CIRCULAR_FLOW: 28,
    STRUCTURING: 20,
    CROSS_BANK_HOPPING: 14,
    SHARED_DEVICE: 14,
    NEW_ACCOUNT_HIGH_VOLUME: 18,
    DORMANT_BURST: 36,
    LOW_RETENTION: 6,
    RISKY_NEIGHBORHOOD: 15,
    CASH_OUT_PROXIMITY: 10,
  },
  /** Maximum points each protection can remove (scaled by its 0-1 sub-score). */
  dampening: {
    REGULAR_SETTLEMENT: 18,
    SCHEDULED_PAYOUT_PATTERN: 18,
    DIVERSE_STABLE_COUNTERPARTIES: 14,
    BALANCE_RETENTION: 10,
    ESTABLISHED_ACCOUNT: 12,
    DECLARED_BUSINESS_PROFILE: 8,
  },
  thresholds: { medium: 30, high: 65 },
  structuringThreshold: 10000,
  structuringBand: [0.9, 0.999],
  cycleMaxLength: 8,
  cycleMaxWindowHours: 96,
  dwellFastMinutes: 120,
  newAccountDays: 45,
  neighborPasses: 2,
};

/**
 * Serialises a config with object keys sorted at every depth, so equal configs
 * always produce the same string. Used as a memoisation key.
 */
export function hashConfig(config: DetectionConfig): string {
  return JSON.stringify(config, sortKeysReplacer);
}

function sortKeysReplacer(_key: string, value: unknown): unknown {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const source = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(source).sort()) {
      sorted[key] = source[key];
    }
    return sorted;
  }
  return value;
}
