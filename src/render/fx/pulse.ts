import { rngOf, type Rng } from '../../core/rng';
import { createWatch, type Sight } from '../../watch';
import type { RoadFrame } from '../types';

/** What every effect needs to know of a frame besides the frame itself. One is shared by all of a game's layers. */
export interface Pulse {
  /** Steps of the sim since the last frame, held ones too. 0 while the game is paused, or on a faster screen. */
  steps: number;
  sights: readonly Sight[];
  /** Its own luck, so that the same fight gives the same picture. */
  luck: Rng;
  read(frame: RoadFrame): void;
}

/** After a longer gap than this the effects have missed something, and go on from here. */
const MOST = 8;

export function createPulse(): Pulse {
  const watch = createWatch();
  let step: number | null = null;
  const pulse: Pulse = {
    steps: 0,
    sights: [],
    luck: rngOf({ rng: 7 }),
    read({ state }) {
      pulse.steps = step === null ? 0 : Math.max(0, Math.min(MOST, state.step - step));
      step = state.step;
      pulse.sights = watch.look(state);
    },
  };
  return pulse;
}

/** A number between two. */
export const between = (luck: Rng, from: number, to: number): number => from + luck.float() * (to - from);
