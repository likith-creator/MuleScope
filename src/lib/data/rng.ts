export interface Rng {
  /** Uniform in [0, 1). */
  next(): number;
  /** Integer in [min, max], inclusive. */
  int(min: number, max: number): number;
  pick<T>(arr: readonly T[]): T;
  weightedPick<T>(items: readonly T[], weights: readonly number[]): T;
  /** Box-Muller normal sample. */
  gaussian(mean: number, sd: number): number;
  /** Fisher-Yates shuffle on a copy. */
  shuffle<T>(arr: readonly T[]): T[];
  chance(p: number): boolean;
}

/** mulberry32 PRNG. Same seed yields the same sequence. No Math.random. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number): number => {
    if (max < min) {
      throw new RangeError(`rng.int: max (${max}) < min (${min})`);
    }
    return min + Math.floor(next() * (max - min + 1));
  };

  const pick = <T>(arr: readonly T[]): T => {
    if (arr.length === 0) {
      throw new RangeError('rng.pick: empty array');
    }
    return arr[int(0, arr.length - 1)];
  };

  const weightedPick = <T>(items: readonly T[], weights: readonly number[]): T => {
    if (items.length === 0 || items.length !== weights.length) {
      throw new RangeError('rng.weightedPick: items and weights must be non-empty and equal length');
    }
    let total = 0;
    for (const w of weights) {
      total += w;
    }
    if (!(total > 0)) {
      throw new RangeError('rng.weightedPick: total weight must be positive');
    }
    let r = next() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r < 0) {
        return items[i];
      }
    }
    return items[items.length - 1];
  };

  const gaussian = (mean: number, sd: number): number => {
    const u1 = Math.max(next(), 1e-12);
    const u2 = next();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return mean + sd * z;
  };

  const shuffle = <T>(arr: readonly T[]): T[] => {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  };

  const chance = (p: number): boolean => next() < p;

  return { next, int, pick, weightedPick, gaussian, shuffle, chance };
}
