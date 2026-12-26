import { VIEW } from '../data/tuning';
import type { Ctx } from './types';
import { fitScreen } from './view';

/** Makes the canvas the size of the picture and keeps it as large as the window has room for. */
export function setUpCanvas(canvas: HTMLCanvasElement): Ctx {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const fit = () => {
    const at = fitScreen(innerWidth, innerHeight, devicePixelRatio || 1);
    for (const side of ['left', 'top', 'width', 'height'] as const) canvas.style[side] = `${at[side]}px`;
  };
  fit();
  addEventListener('resize', fit);
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}
