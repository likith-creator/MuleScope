import type { Dataset } from '../../types/data';
import { REFERENCE_END_ISO } from './constants';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

const MAX_ERRORS = 50;
const ACCOUNT_ID_RE = /^ACC-\d{6}$/;
const TXN_ID_RE = /^TXN-\d{8}$/;

export function validateDataset(dataset: Dataset): ValidationResult {
  const errors: string[] = [];
  const report = (msg: string): void => {
    if (errors.length < MAX_ERRORS) {
      errors.push(msg);
    }
  };

  const bankIds = new Set(dataset.banks.map((b) => b.id));
  const accountById = new Map<string, Dataset['accounts'][number]>();

  for (const acc of dataset.accounts) {
    if (accountById.has(acc.id)) {
      report(`duplicate account id ${acc.id}`);
    }
    accountById.set(acc.id, acc);
    if (!ACCOUNT_ID_RE.test(acc.id)) {
      report(`account id ${acc.id} is not "ACC-" + 6 digits`);
    }
    if (!bankIds.has(acc.bankId)) {
      report(`account ${acc.id} references unknown bank ${acc.bankId}`);
    }
  }

  const windowEndMs = Date.parse(REFERENCE_END_ISO);
  const windowStartMs = windowEndMs - dataset.meta.windowDays * 86_400_000;

  const seenTxn = new Set<string>();
  for (const tx of dataset.transactions) {
    if (seenTxn.has(tx.id)) {
      report(`duplicate transaction id ${tx.id}`);
    }
    seenTxn.add(tx.id);
    if (!TXN_ID_RE.test(tx.id)) {
      report(`transaction id ${tx.id} is not "TXN-" + 8 digits`);
    }
    if (!accountById.has(tx.from)) {
      report(`transaction ${tx.id} from unknown account ${tx.from}`);
    }
    if (!accountById.has(tx.to)) {
      report(`transaction ${tx.id} to unknown account ${tx.to}`);
    }
    if (tx.from === tx.to) {
      report(`transaction ${tx.id} is a self-transfer`);
    }
    if (!Number.isFinite(tx.amount) || tx.amount <= 0) {
      report(`transaction ${tx.id} has non-positive or non-finite amount ${tx.amount}`);
    }
    const ts = Date.parse(tx.timestamp);
    if (Number.isNaN(ts)) {
      report(`transaction ${tx.id} has invalid timestamp ${tx.timestamp}`);
    } else if (ts < windowStartMs || ts > windowEndMs) {
      report(`transaction ${tx.id} timestamp ${tx.timestamp} is outside the window`);
    }
  }

  for (const gt of dataset.groundTruth) {
    if (!accountById.has(gt.accountId)) {
      report(`ground truth references unknown account ${gt.accountId}`);
    }
    if (gt.isMule && (gt.ringId === undefined || gt.ringId === '')) {
      report(`mule ${gt.accountId} has no ringId`);
    }
  }

  for (const ring of dataset.rings) {
    const banks = new Set<string>();
    for (const accountId of ring.accountIds) {
      const acc = accountById.get(accountId);
      if (acc === undefined) {
        report(`ring ${ring.id} references unknown account ${accountId}`);
      } else {
        banks.add(acc.bankId);
      }
    }
    if (banks.size < 2) {
      report(`ring ${ring.id} spans fewer than 2 banks`);
    }
  }

  for (const hn of dataset.hardNegatives) {
    const acc = accountById.get(hn.accountId);
    if (acc === undefined) {
      report(`hard negative references unknown account ${hn.accountId}`);
      continue;
    }
    const gt = dataset.groundTruth.find((g) => g.accountId === hn.accountId);
    if (gt === undefined || gt.isMule) {
      report(`hard negative ${hn.accountId} must exist in ground truth as isMule=false`);
    }
  }

  return { ok: errors.length === 0, errors };
}
