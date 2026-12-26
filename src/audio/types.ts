import type { Phase, UiEvent } from '../core/types';
import type { SimEvent, SimState } from '../sim/types';

export type GameEvent = SimEvent | UiEvent;

export interface AudioEngine {
  /** Browsers allow sound only after a key. Call it on every one: it does its work once. */
  start(): void;
  /** Reads the volumes from the options again. */
  applyOptions(): void;
  /** Once a frame. The music and whatever is heard but is no event (`src/watch.ts`) come from here. */
  look(state: SimState | null, phase: Phase): void;
  /** While nobody can see the game, nobody hears it. */
  hide(hidden: boolean): void;
}
