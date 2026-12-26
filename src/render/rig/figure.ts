import type { Ctx } from '../types';
import { rigs } from '.';
import { gone } from './blackbones';
import { createPlate, type Finish } from './plate';
import type { Pose } from './pose';
import type { Look } from './types';

/** One for all figures: they are drawn one after another. */
const plate = createPlate();
const FLASH = '#f4ecdc';

interface Extra {
  /** In place of the one the rig gives. */
  pose?: Pose;
  /** Whole pixels to a pixel. */
  zoom?: number;
  finish?: Finish;
}

/** Draws a figure as it is, with its feet at a place on the picture. */
export function drawFigure(ctx: Ctx, look: Look, x: number, y: number, facing: -1 | 1 = look.fighter.facing, { pose, zoom = 1, finish }: Extra = {}): void {
  const rig = rigs.get(look.def.rig);
  const { action } = look.fighter;
  plate.begin(facing, rig.build.scale);
  rig.paint(plate, pose ?? rig.pose(look), look);
  const struck = action.kind === 'hurt' && action.step < 3 && !look.lessFlashing;
  plate.print(ctx, x, y, { ...(struck ? { flat: FLASH } : {}), gone: gone(look), ...finish }, zoom);
}
