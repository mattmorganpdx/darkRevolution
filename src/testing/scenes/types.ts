import type { Phase } from '../../core/types';
import type { SimEvent, SimState } from '../../sim/types';

/** The game in a certain moment, for a picture: `?scene=ID`, and `pnpm shot`. */
export interface Scene {
  id: string;
  make(): { phase: Phase; state?: SimState; events?: readonly SimEvent[] };
}
