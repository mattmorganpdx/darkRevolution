import { createSim, returnToBeacon, step } from '../sim';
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
  state: SimState;
}

/** Plays a stage to its end, with the same bot for every player. Goes back to the last Beacon up to `tries` times. */
export function runStage(setup: SimSetup, bot: string, { most = 60 * 60 * 20, tries = 0 } = {}): RunResult {
  const { play } = bots.get(bot);
  const state = createSim(setup);
  let falls = 0;
  let reached = 0;
  while (state.step < most) {
    step(state, state.players.map((_, player) => play(state, player)));
    reached = Math.max(reached, state.stage.scroll);
    if (state.outcome === 'cleared') return { end: 'cleared', steps: state.step, falls, reached, state };
    if (state.outcome === 'fallen') {
      falls++;
      if (falls > tries) return { end: 'fallen', steps: state.step, falls, reached, state };
      returnToBeacon(state);
    }
  }
  return { end: 'stuck', steps: state.step, falls, reached, state };
}
