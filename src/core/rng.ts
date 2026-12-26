// Seeded randomness. The state is one 32-bit integer, so it lives in the sim state as a number (mulberry32).

export interface Rng {
  /** In [0, 1). */
  float(): number;
  /** Integer in [0, n). */
  int(n: number): number;
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
}

/** A generator that keeps its state in `holder.rng`. */
export function rngOf(holder: { rng: number }): Rng {
  const float = () => {
    const s = (holder.rng = (holder.rng + 0x6d2b79f5) | 0);
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    float,
    int: (n) => Math.floor(float() * n),
    chance: (p) => float() < p,
    pick: (items) => items[Math.floor(float() * items.length)],
  };
}
