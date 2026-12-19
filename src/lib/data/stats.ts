import type { Dataset } from '../../types/data';

export interface DatasetStats {
  accounts: number;
  transactions: number;
  banks: number;
  totalVolume: number;
  /** Share of transactions whose endpoints sit at different banks, 0..1. */
  crossBankShare: number;
  /** Non-individual accounts that are not mules. */
  hubs: number;
  rings: number;
  mules: number;
  /** Percent of accounts that are mules, 0..100. */
  mulePrevalence: number;
  hardNegatives: number;
}

export function computeDatasetStats(dataset: Dataset): DatasetStats {
  const bankOf = new Map<string, string>();
  for (const acc of dataset.accounts) {
    bankOf.set(acc.id, acc.bankId);
  }
  const muleIds = new Set<string>();
  for (const gt of dataset.groundTruth) {
    if (gt.isMule) {
      muleIds.add(gt.accountId);
    }
  }

  let totalVolume = 0;
  let crossBank = 0;
  for (const tx of dataset.transactions) {
    totalVolume += tx.amount;
    if (bankOf.get(tx.from) !== bankOf.get(tx.to)) {
      crossBank += 1;
    }
  }

  let hubs = 0;
  for (const acc of dataset.accounts) {
    if (acc.kind !== 'individual' && !muleIds.has(acc.id)) {
      hubs += 1;
    }
  }

  const accountCount = dataset.accounts.length;
  const mules = muleIds.size;

  return {
    accounts: accountCount,
    transactions: dataset.transactions.length,
    banks: dataset.banks.length,
    totalVolume,
    crossBankShare: dataset.transactions.length === 0 ? 0 : crossBank / dataset.transactions.length,
    hubs,
    rings: dataset.rings.length,
    mules,
    mulePrevalence: accountCount === 0 ? 0 : (mules / accountCount) * 100,
    hardNegatives: dataset.hardNegatives.length,
  };
}
