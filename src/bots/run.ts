import { stages } from '../data/stages';
import { createSim, elfOf, returnToBeacon, step } from '../sim';
import type { SimSetup, SimState } from '../sim/types';
import { bots } from '.';

export interface RunResult {
  /** `stuck` if it was still going after the most steps. */
  end: 'cleared' | 'fallen' | 'stuck';
  steps: number;
  /** Times everybody fell. */
  falls: number;
  /** How far along the road the screen got. */
  reached: number;
  /** Steps spent in each part of the stage, by its id, tries that failed too. */
  parts: Record<string, number>;
  /** The step at which the first enemy came. */
  met: number | null;
  state: SimState;
}

/** Plays a stage to its end, with the same bot for every player. Goes back to the last Beacon up to `tries` times. */
export function runStage(setup: SimSetup, bot: string, { most = 60 * 60 * 20, tries = 0 } = {}): RunResult {
  const { play } = bots.get(bot);
  const state = createSim(setup);
  let falls = 0;
  let reached = 0;
  let met: number | null = null;
  const { parts } = stages.get(setup.stage);
  const spent: Record<string, number> = Object.fromEntries(parts.map((p) => [p.id, 0]));
  const result = (end: RunResult['end']): RunResult => ({ end, steps: state.step, falls, reached, parts: spent, met, state });
  while (state.step < most) {
    const events = step(state, state.players.map((_, player) => play(state, player)));
    if (met === null && events.some((e) => e.type === 'enemyEntered')) met = state.step;
    const x = Math.max(...state.players.map((_, player) => elfOf(state, player)?.x ?? 0));
    const part = parts.findLast((p) => p.from <= x);
    if (part) spent[part.id]++;
    reached = Math.max(reached, state.stage.scroll);
    if (state.outcome === 'cleared') return result('cleared');
    if (state.outcome === 'fallen') {
      falls++;
      if (falls > tries) return result('fallen');
      returnToBeacon(state);
    }
  }
  return result('stuck');
}
