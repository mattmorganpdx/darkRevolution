import type { FighterDef } from '../../data/types';
import type { Fighter } from '../../sim/types';
import type { Build } from './body';
import type { Plate } from './plate';
import type { Pose } from './pose';

// A figure is drawn in two steps: the pose for what the fighter is doing (`pose`), then the body in that pose (`paint`).
// Between them `src/render/fighters.ts` blends the pose with the one before it.

/** What the picture remembers of a fighter, which the sim does not say. */
export interface Memory {
  /** Steps since the weapon in hand was swapped to, or null if it was long ago. */
  drawn: number | null;
}

export interface LookContext {
  /** Frames drawn so far, for breathing and flicker. */
  time: number;
  /** `PlayerSlot.colour`, or null for an enemy. */
  colour: number | null;
  lessFlashing: boolean;
  memory: Memory;
}

/** All `paint` needs besides the pose. */
export interface Look extends LookContext {
  fighter: Fighter;
  def: FighterDef;
}

/** What to draw for a fighter as it is now. */
export interface RigEntry {
  id: string;
  build: Build;
  pose(look: Look): Pose;
  /** Draws it on a plate, feet at 0, 0. */
  paint(plate: Plate, pose: Pose, look: Look): void;
}
