import { create } from 'zustand';
import type { Dataset } from '../types/data';
import { generateDataset, DEFAULT_SEED } from '../lib/data';

export interface DatasetState {
  // Ground truth and hardNegatives live inside dataset for evaluation only. Do not render them in any UI yet.
  dataset: Dataset | null;
  seed: number;
  loading: boolean;
  error: string | null;
  generate: (seed: number) => void;
  regenerate: () => void;
  reset: () => void;
}

export const useDatasetStore = create<DatasetState>()((set, get) => ({
  dataset: null,
  seed: DEFAULT_SEED,
  loading: false,
  error: null,
  generate: (seed) => {
    set({ loading: true, error: null });
    try {
      const dataset = generateDataset(seed);
      set({ dataset, seed, loading: false });
    } catch (e) {
      set({
        loading: false,
        error: e instanceof Error ? e.message : 'Generation failed',
      });
    }
  },
  // UI-only randomness; the dataset itself stays seeded.
  regenerate: () => {
    const seed = Math.floor(Math.random() * 1_000_000) + 1;
    get().generate(seed);
  },
  reset: () => {
    get().generate(DEFAULT_SEED);
  },
}));

export function initDataset(): void {
  useDatasetStore.getState().generate(DEFAULT_SEED);
}
