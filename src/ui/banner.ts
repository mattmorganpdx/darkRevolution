// The large words across the middle, one after another.
import { VIEW } from '../data/tuning';
import { drawForged, measureForged, METALS, type Metal } from '../render/forge';
import type { Ctx } from '../render/types';
import { clamp01, MIDDLE } from './kit';

export interface Banner {
  text: string;
  metal: Metal;
}
/** Steps it comes in, stays and goes. */
const COMES = 20;
const STAYS = 80;
const GOES = 60;
const WIDEST = 330;

/** A dark band with words on it. `strength` is 0 to 1. */
export function drawBand(ctx: Ctx, { text, metal }: Banner, y: number, strength: number, height = 30): void {
  if (strength <= 0) return;
  const middle = y + height / 2;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = `rgba(11, 9, 13, ${0.17 * strength})`;
    const half = height / 2 + 14 - i * 2;
    ctx.fillRect(0, Math.round(middle - half), VIEW.width, Math.round(half * 2));
  }
  // Long words are smaller, so that they stay clear of the sides.
  const spacing = 2.4;
  const fits = Math.min(height, Math.floor((height * WIDEST) / measureForged(text, { height, spacing })));
  ctx.globalAlpha = strength;
  drawForged(ctx, text, MIDDLE, Math.round(middle - fits / 2), { align: 'center', height: fits, metal, spacing });
  ctx.globalAlpha = 1;
}

export function createBanners() {
  let waiting: Banner[] = [];
  let step = 0;
  return {
    show(text: string, metal: Metal = METALS.gold) {
      waiting.push({ text, metal });
    },
    clear() {
      waiting = [];
      step = 0;
    },
    step() {
      if (!waiting.length || ++step < COMES + STAYS + GOES) return;
      waiting.shift();
      step = 0;
    },
    draw(ctx: Ctx) {
      if (waiting[0]) drawBand(ctx, waiting[0], 92, Math.min(clamp01(step / COMES), clamp01((COMES + STAYS + GOES - step) / GOES)));
    },
  };
}
