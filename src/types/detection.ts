/** Detection engine types. Synthetic, fictional data only. Scores are review priorities, not findings of wrongdoing. */
import type { Account, Bank, Transaction } from './data';

export type ReasonCode =
  | 'RAPID_PASS_THROUGH'
  | 'FAN_IN_THEN_OUT'
  | 'CIRCULAR_FLOW'
  | 'STRUCTURING'
  | 'CROSS_BANK_HOPPING'
  | 'SHARED_DEVICE'
  | 'NEW_ACCOUNT_HIGH_VOLUME'
  | 'DORMANT_BURST'
  | 'LOW_RETENTION'
  | 'RISKY_NEIGHBORHOOD'
  | 'CASH_OUT_PROXIMITY';

export type ProtectionCode =
  | 'REGULAR_SETTLEMENT'
  | 'DIVERSE_STABLE_COUNTERPARTIES'
  | 'BALANCE_RETENTION'
  | 'ESTABLISHED_ACCOUNT'
  | 'SCHEDULED_PAYOUT_PATTERN'
  | 'DECLARED_BUSINESS_PROFILE';

export interface Reason {
  code: ReasonCode;
  label: string;
  weight: number;
  evidence: string;
}

export interface Protection {
  code: ProtectionCode;
  label: string;
  dampening: number;
  evidence: string;
}

export interface AccountFeatures {
  inDegree: number;
  outDegree: number;
  inVolume: number;
  outVolume: number;
  /** Percentile of this account's inVolume across all accounts, in [0, 1]. */
  volumePercentileRank: number;
  txCount: number;
  passThroughRatio: number;
  medianDwellMinutes: number | null;
  retentionRatio: number;
  counterpartyEntropyIn: number;
  counterpartyEntropyOut: number;
  structuringShare: number;
  /** Transfers in the structuring band in the direction used for structuringShare; 0 otherwise. */
  bandCount: number;
  crossBankShare: number;
  sharedDeviceCount: number;
  sharedDeviceWithRiskyCount: number;
  cycleCount: number;
  accountAgeDays: number;
  burstRatio: number;
  periodicityScore: number;
  maxChainDepth: number;
  neighborRisk: number;
}

export type RiskLevel = 'low' | 'medium' | 'high';

export interface RiskResult {
  accountId: string;
  score: number;
  level: RiskLevel;
  reasons: Reason[];
  protections: Protection[];
  clusterId?: string;
  features: AccountFeatures;
}

export interface RiskCluster {
  id: string;
  accountIds: string[];
  bankIds: string[];
  size: number;
  avgScore: number;
  maxScore: number;
  totalFlow: number;
  inferredPattern: string;
  topReasons: ReasonCode[];
  sharedDeviceLinks: number;
  summary: string;
}

export interface DetectionConfig {
  weights: Record<ReasonCode, number>;
  dampening: Record<ProtectionCode, number>;
  thresholds: { medium: number; high: number };
  structuringThreshold: number;
  structuringBand: [number, number];
  cycleMaxLength: number;
  cycleMaxWindowHours: number;
  dwellFastMinutes: number;
  newAccountDays: number;
  neighborPasses: number;
}

export interface DetectionOutput {
  results: Record<string, RiskResult>;
  clusters: RiskCluster[];
  config: DetectionConfig;
  runtimeMs: number;
  stats: { flaggedHigh: number; flaggedMedium: number; clustersFound: number };
}

/** The only input the detection engine accepts. Ground-truth fields are deliberately absent. */
export interface DetectionInput {
  banks: Bank[];
  accounts: Account[];
  transactions: Transaction[];
}
