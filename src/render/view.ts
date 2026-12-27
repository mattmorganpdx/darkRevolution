// From the road to the picture.
import { VIEW } from '../data/tuning';
import { ENTRANCE } from '../data/crowd';
import type { WorldBox } from '../sim';
import type { Fighter } from '../sim/types';
import type { Edges, ScreenShape } from '../core/touch';
import type { Camera } from './types';

/** Where the near edge of the road (z 0) is on the picture. */
export const NEAR_Y = 258;

/** Coming out of a gate, and still behind its bars or under its arch. */
export const isInGate = ({ action }: Fighter): boolean => action.kind === 'enter' && action.from === 'gate' && action.step < ENTRANCE.opens + 16;

/** Still up in the wall, with no feet on the road. */
export const isHanging = ({ action }: Fighter): boolean => action.kind === 'enter' && action.from === 'bound' && action.step < action.length * 0.65;

/** Where on the picture a place on the road is, in whole pixels. */
export function project(camera: Camera, x: number, y: number, z: number): { x: number; y: number } {
  return { x: Math.round(x) - camera.x + camera.shakeX, y: Math.round(NEAR_Y - z - y) + camera.shakeY };
}

/** The front face of a box on the road, at the middle of its depth. */
export function projectBox(camera: Camera, box: WorldBox): { x: number; y: number; width: number; height: number } {
  const from = project(camera, box.x0, box.y1, (box.z0 + box.z1) / 2);
  return { ...from, width: Math.round(box.x1 - box.x0), height: Math.round(box.y1 - box.y0) };
}

/** How large to show the picture, in whole screen pixels, and where: whole steps, centred. Smaller than whole only if it must be. */
export function fitScreen(width: number, height: number, density: number): { left: number; top: number; width: number; height: number } {
  const [w, h] = [width * density, height * density];
  const fit = Math.min(w / VIEW.width, h / VIEW.height);
  const scale = fit >= 1 ? Math.floor(fit) : fit;
  const css = (n: number) => n / density;
  return {
    left: css(Math.floor((w - VIEW.width * scale) / 2)),
    top: css(Math.floor((h - VIEW.height * scale) / 2)),
    width: css(VIEW.width * scale),
    height: css(VIEW.height * scale),
  };
}

/** What whole steps have to fill of what there is room for on a phone. */
const ENOUGH = 7 / 8;
/** The most that is left over the picture. The rest goes under it, where thumbs are. */
const ABOVE = 12;

/**
 * The same on a phone or a tablet, inside what the notch and the home bar leave. Whole steps if they nearly fill it. Else it
 * fills it all: on a screen so fine, some pixels one dot wider than others look better than a picture with wide borders.
 */
export function fitHeld(width: number, height: number, density: number, safe: Edges): ScreenShape['picture'] {
  const [w, h] = [(width - safe.left - safe.right) * density, (height - safe.top - safe.bottom) * density];
  const fit = Math.min(w / VIEW.width, h / VIEW.height);
  const whole = Math.floor(fit);
  const scale = whole >= 1 && whole / fit >= ENOUGH ? whole : fit;
  const [wide, high] = [Math.floor(VIEW.width * scale), Math.floor(VIEW.height * scale)];
  const css = (n: number) => n / density;
  return {
    left: css(Math.round(safe.left * density + (w - wide) / 2)),
    top: css(Math.round(safe.top * density + Math.min((h - high) / 2, ABOVE * density))),
    width: css(wide),
    height: css(high),
  };
}
