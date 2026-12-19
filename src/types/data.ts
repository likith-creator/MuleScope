/** Synthetic, fictional data model for MuleScope. No real banks or persons. */

export interface Bank {
  id: string;
  name: string;
  color: string;
}

export type AccountKind =
  | 'individual'
  | 'merchant'
  | 'payroll'
  | 'marketplace'
  | 'utility'
  | 'charity'
  | 'business';

export interface Account {
  /** "ACC-" + 6 digits */
  id: string;
  bankId: string;
  /** Pseudonym such as "Holder 0412". */
  holderAlias: string;
  kind: AccountKind;
  openedDaysAgo: number;
  /** "DEV-" + 6 uppercase hex chars. */
  deviceId: string;
  city: string;
}

export type Channel = 'transfer' | 'wallet' | 'card' | 'cash_in' | 'cash_out';

export interface Transaction {
  /** "TXN-" + 8 digits */
  id: string;
  from: string;
  to: string;
  /** INR */
  amount: number;
  /** ISO 8601 with Z */
  timestamp: string;
  channel: Channel;
}

export type PatternType =
  | 'fan_in_fan_out'
  | 'circular_ring'
  | 'rapid_pass_through'
  | 'structuring'
  | 'cross_bank_chain'
  | 'dormant_burst';

export type MuleRole = 'recruit' | 'layer' | 'collector' | 'controller' | 'cash_out';

export type Difficulty = 'obvious' | 'subtle';

export interface GroundTruth {
  accountId: string;
  isMule: boolean;
  ringId?: string;
  pattern?: PatternType;
  role?: MuleRole;
  difficulty?: Difficulty;
}

export interface HardNegative {
  accountId: string;
  reason: string;
}

export interface RingSummary {
  id: string;
  pattern: PatternType;
  accountIds: string[];
  /** Sum of amounts moved from ring members to accounts outside the ring. */
  totalLaundered: number;
  bankIdsInvolved: string[];
}

export interface Dataset {
  banks: Bank[];
  accounts: Account[];
  transactions: Transaction[];
  groundTruth: GroundTruth[];
  hardNegatives: HardNegative[];
  rings: RingSummary[];
  meta: {
    seed: number;
    generatedAt: string;
    windowDays: number;
    counts: {
      accounts: number;
      transactions: number;
      banks: number;
      hubs: number;
      rings: number;
      mules: number;
      hardNegatives: number;
    };
  };
}
