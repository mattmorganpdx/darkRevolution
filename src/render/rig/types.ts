import type { Gifts } from '../../data/gifts';
import type { FighterDef } from '../../data/types';
import type { Fighter } from '../../sim/types';
import type { Vec } from '../pixels';
import type { Build } from './body';
import type { Plate } from './plate';
import type { Pose } from './pose';

// A figure is drawn in two steps: the pose for what the fighter is doing (`pose`), then the body in that pose (`paint`).
// Between them `src/render/fighters.ts` blends the pose with the one before it. `drawFigure` does both.

/** What the picture remembers of a fighter, which the sim does not say. */
export interface Memory {
  /** Steps since the weapon in hand came to it, or null if it was long ago. */
  drawn: number | null;
}

export interface LookContext {
  /** Frames drawn so far, for breathing and flicker. */
  time: number;
  /** `PlayerSlot.colour`, or null for an enemy. */
  colour: number | null;
  /** `PlayerSlot.cls`, for the marks of a class. */
  cls?: string;
  lessFlashing: boolean;
  /** What the player's weapons hold, by weapon id. */
  gifts?: Gifts;
  memory?: Memory;
}

/** All `paint` needs besides the pose. */
export interface Look extends LookContext {
  fighter: Fighter;
  def: FighterDef;
}

/** What a rig is made of: a file each. */
export interface RigDef {
  id: string;
  build: Build;
  /** How far along its weapon the light catches it as a blow is wound up, in units of the figure. */
  glint?: number;
  pose(look: Look): Pose;
  /** Where its eyes are, in pixels from its feet, for one that is first seen in the dark. */
  eyes?(pose: Pose): Vec;
  /** How far it has gone to dust, 0 to 1, for one that leaves no bones. */
  gone?(look: Look): number;
  /** Draws it on a plate, feet at 0, 0. */
  paint(plate: Plate, pose: Pose, look: Look): void;
}

/** What to draw for a fighter as it is now. */
export interface RigEntry extends RigDef {
  /** All that `drawFigure` in `figure.ts` needs. */
  look(fighter: Fighter, def: FighterDef, context: LookContext): Look;
}
