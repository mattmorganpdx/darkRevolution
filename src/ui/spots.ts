// What can be touched on a picture. Whatever draws a choice says at the same time where it is and what touching it means, so
// a finger always finds what was seen under it. Where nobody plays by touch there are no spots, and nothing is drawn for them.
import type { Button, MenuInput } from '../core/types';
import type { Box, Point } from '../core/touch';
import type { Ctx } from '../render/types';

/** What a touch stands for, as if it had been pressed. `hold` is a button that is held for as long as the finger stays. */
export type Press = Partial<MenuInput> & { hold?: Button };
interface Spot extends Box {
  press: Press;
}
interface Spots {
  /** Whether the screen is what is played with. */
  touched: boolean;
  fingers: readonly Point[];
  all: Spot[];
}

/** How far beside a spot a finger may land. The nearest is meant. */
const SLOP = 9;
const pictures = new WeakMap<Ctx, Spots>();

/** Before a picture is drawn. `fingers` are those that are down now. */
export const clearSpots = (ctx: Ctx, touched: boolean, fingers: readonly Point[]): unknown => pictures.set(ctx, { touched, fingers, all: [] });
/** Whether things are to be drawn for fingers: larger, and with buttons in place of the names of keys. */
export const isTouched = (ctx: Ctx): boolean => pictures.get(ctx)?.touched ?? false;

const outside = (box: Box, { x, y }: Point): number => Math.hypot(Math.max(box.x - x, 0, x - box.x - box.width), Math.max(box.y - y, 0, y - box.y - box.height));

/** Something to touch. Gives back whether a finger is on it. */
export function spot(ctx: Ctx, box: Box, press: Press): boolean {
  const spots = pictures.get(ctx);
  if (!spots?.touched) return false;
  spots.all.push({ ...box, press });
  return spots.fingers.some((finger) => outside(box, finger) === 0);
}

/** What is meant by touching a place. The last drawn is on top. */
export function pressAt(ctx: Ctx, at: Point): Press | null {
  let best: Spot | null = null;
  let least = SLOP;
  for (const each of pictures.get(ctx)?.all ?? []) {
    const out = outside(each, at);
    if (out <= least) [best, least] = [each, out];
  }
  return best?.press ?? null;
}
