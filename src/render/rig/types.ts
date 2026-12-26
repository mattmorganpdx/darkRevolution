import type { FighterDef } from '../../data/types';
import type { Fighter } from '../../sim/types';
import type { Vec } from '../pixels';

// A figure is a rig in a pose. x is forward, the way the fighter faces, and y is up, from the feet. Angles are in
// degrees, and turn from forward towards up.

export interface Joint {
  name: string;
  /** Null for the one the rest hang from. Parents come before their children. */
  parent: string | null;
  /** Where it is on its parent, when the parent is not turned. */
  at: Vec;
}

/** A shape fixed to a joint, with points from the joint. Drawn in the order they are listed. */
export type Part = { joint: string; colour: string } & ({ shape: 'polygon'; points: readonly Vec[] } | { shape: 'line'; from: Vec; to: Vec; thick?: number });

export interface Rig {
  joints: readonly Joint[];
  parts: readonly Part[];
}

export interface Pose {
  /** How far each joint is turned. 0 for one that is left out. */
  angles: Readonly<Record<string, number>>;
  /** Moves the whole figure. For the picture only: where a fighter is, is the sim's. */
  x?: number;
  y?: number;
}

export interface Figure {
  rig: Rig;
  pose: Pose;
}

export interface LookContext {
  /** Frames drawn so far, for breathing and flicker. */
  time: number;
  /** `PlayerSlot.colour`, or null for an enemy. */
  colour: number | null;
  lessFlashing: boolean;
}

/** What to draw for a fighter as it is now. `attackOf` in `src/sim` says how far through an attack it is. */
export interface RigEntry {
  id: string;
  look(fighter: Fighter, def: FighterDef, context: LookContext): Figure;
}
