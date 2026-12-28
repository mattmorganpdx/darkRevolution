import { TEMPER_COSTS } from '../data/tuning';
import type { SimState } from './types';

/** Sparks for the next step of a player's weapon, or null once it has had them all. */
export const temperCost = (state: SimState, player: number, weapon: string): number | null => TEMPER_COSTS[state.players[player]?.tempers[weapon] ?? 0] ?? null;

/**
 * One more step for a weapon, paid from the Sparks that all who play share. So it is done for all of them: with two, the
 * weapon is as good in the hands of the other. For a rack, between steps. False if there are too few.
 */
export function temper(state: SimState, player: number, weapon: string): boolean {
  const cost = temperCost(state, player, weapon);
  if (cost === null || state.sparks < cost) return false;
  state.sparks -= cost;
  const times = (state.players[player].tempers[weapon] ?? 0) + 1;
  for (const { joined, tempers } of state.players) if (joined) tempers[weapon] = Math.max(times, tempers[weapon] ?? 0);
  return true;
}
