// From the road to the picture.
import { VIEW } from '../data/tuning';
import { ENTRANCE } from '../data/crowd';
import type { WorldBox } from '../sim';
import type { Fighter } from '../sim/types';
import type { Camera } from './types';

/** Where the near edge of the road (z 0) is on the picture. */
export const NEAR_Y = 258;

/** Coming out of a gate, and still behind its bars or under its arch. */
export const isInGate = ({ action }: Fighter): boolean => action.kind === 'enter' && action.from === 'gate' && action.step < ENTRANCE.opens + 16;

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
