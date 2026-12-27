import type { Ctx } from '../types';
import { rigs } from '.';
import { gone } from './blackbones';
import { createPlate, type Finish, type Picture } from './plate';
import type { Pose } from './pose';
import type { Look } from './types';

/** One for all figures: they are drawn one after another. */
const plate = createPlate();
/** What was hit is this for a moment. When is for `render/fx`. */
export const FLASH = '#f4ecdc';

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
  plate.begin(facing, rig.build.scale);
  rig.paint(plate, pose ?? rig.pose(look), look);
  plate.print(ctx, x, y, { gone: rig.gone?.(look) ?? gone(look), ...finish }, zoom);
}

/** Paints it once, to be shown as often as it stays as it is (`show` in `plate.ts`). Into `was`, if given. Null where there is no page: then `drawFigure`. */
export function keepFigure(was: Picture | null, look: Look, facing: -1 | 1, pose: Pose, finish: Finish): Picture | null {
  const rig = rigs.get(look.def.rig);
  plate.begin(facing, rig.build.scale);
  rig.paint(plate, pose, look);
  return plate.keep(was, { gone: rig.gone?.(look) ?? gone(look), ...finish });
}
