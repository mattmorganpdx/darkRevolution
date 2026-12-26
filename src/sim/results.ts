import type { SimState } from './types';

/** What a stage hands on when it is cleared. Good at any time, for how it stands so far. */
export interface Results {
  /** Steps. */
  time: number;
  falls: number;
  combo: number;
  sparks: number;
  /** Hits by weapon id, of all players. */
  hits: Record<string, number>;
  /** The weapon with the most hits, if there were any. */
  weapon: string | null;
}

export function resultsOf(state: SimState): Results {
  const hits: Record<string, number> = {};
  for (const { tally } of state.players) for (const [weapon, count] of Object.entries(tally.hits)) hits[weapon] = (hits[weapon] ?? 0) + count;
  return {
    time: state.step,
    falls: state.players.reduce((sum, p) => sum + p.tally.falls, 0),
    combo: Math.max(...state.players.map((p) => p.combo.best)),
    sparks: state.sparks,
    hits,
    weapon: Object.entries(hits).toSorted(([, a], [, b]) => b - a)[0]?.[0] ?? null,
  };
}
