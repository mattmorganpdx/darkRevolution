import type { FighterDef } from '../../data/types';
import type { Fighter } from '../../sim/types';
import type { Camera, Ctx } from '../types';

/** What a giant is drawn from. */
export interface GiantLook {
  ctx: Ctx;
  fighter: Fighter;
  def: FighterDef;
  /** The players' elves who stand, for one that would hide them. */
  elves: readonly Fighter[];
  /** Stage id. */
  stage: string;
  /** The left edge of the picture on the road, and its shake: for what is drawn by the road and not by a part. */
  camera: Camera;
  /** Frames drawn so far. */
  time: number;
  lessFlashing: boolean;
  /** Whether this part is to be all one pale colour, for it has just been hit. Null is the body. */
  flash(part: string | null): boolean;
  /** Where a place is on the picture: from the foot of a part, wherever the sim has it now, or from the fighter's own place for null. Forward, up, and across the road. */
  /** The same for a place on the road that is none of his: where something of his stands that he can leave. */
  place(x: number, y: number, z: number): { x: number; y: number };
  at(part: string | null, forward?: number, up?: number, across?: number): { x: number; y: number };
}

/** One piece of a giant. `z` is its depth: more than `ROAD.depth` is behind everybody, and less than 0 in front of them. */
export interface Piece {
  z: number;
  draw(): void;
}

/**
 * A figure too large for a rig, drawn in pieces. It may reach off the picture on any side. Its id is what a
 * `FighterDef.rig` names, as a rig's is.
 */
export interface GiantDef {
  id: string;
  pieces(look: GiantLook): Piece[];
  /** Which part the glint of a wind-up is on. */
  glint?(look: GiantLook): { x: number; y: number };
}
