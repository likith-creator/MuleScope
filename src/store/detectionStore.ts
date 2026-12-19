import { create } from 'zustand';
import type { DetectionConfig, DetectionOutput } from '../types/detection';
import { defaultConfig } from '../lib/detection/config';
import { runDetection } from '../lib/detection/engine';
import { useDatasetStore } from './datasetStore';

/**
 * Detection must never read ground truth. This store passes only { banks, accounts, transactions } to the engine.
 * Ground-truth fields (groundTruth, hardNegatives) are never read here.
 */

export type DetectionStatus = 'idle' | 'running' | 'ready' | 'error';

export interface DetectionState {
  output: DetectionOutput | null;
  config: DetectionConfig;
  status: DetectionStatus;
  error: string | null;
  run: () => void;
  updateConfig: (partial: Partial<DetectionConfig>) => void;
  resetConfig: () => void;
}

export const useDetectionStore = create<DetectionState>()((set, get) => ({
  output: null,
  config: defaultConfig,
  status: 'idle',
  error: null,
  run: () => {
    const dataset = useDatasetStore.getState().dataset;
    if (dataset === null) {
      set({ status: 'idle' });
      return;
    }
    set({ status: 'running', error: null });
    try {
      const output = runDetection(
        { banks: dataset.banks, accounts: dataset.accounts, transactions: dataset.transactions },
        get().config,
      );
      set({ output, status: 'ready' });
    } catch (e) {
      set({
        status: 'error',
        error: e instanceof Error ? e.message : 'Detection failed',
      });
    }
  },
  updateConfig: (partial) => {
    set({ config: { ...get().config, ...partial } });
    get().run();
  },
  resetConfig: () => {
    set({ config: defaultConfig });
    get().run();
  },
}));

let unsubscribeDataset: (() => void) | null = null;

/**
 * Runs detection once for the current dataset, then re-runs whenever the dataset reference changes.
 * Idempotent: a second call returns the existing unsubscribe handle without subscribing again.
 */
export function initDetection(): () => void {
  if (unsubscribeDataset !== null) return unsubscribeDataset;

  useDetectionStore.getState().run();

  const unsubscribe = useDatasetStore.subscribe((state, previous) => {
    if (state.dataset !== previous.dataset) {
      useDetectionStore.getState().run();
    }
  });

  unsubscribeDataset = () => {
    unsubscribe();
    unsubscribeDataset = null;
  };
  return unsubscribeDataset;
}
