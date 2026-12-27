// Light and fire, in hard steps like the rest of the picture.
import { dithered } from './pixels';
import type { Ctx } from './types';

/** Painted once for each size and colour: brightest in the middle, thinning out in dots. */
const pools = new Map<string, HTMLCanvasElement>();
const STEPS = 7;

function pool(radius: number, high: number, colour: string): HTMLCanvasElement {
  const id = `${radius},${high},${colour}`;
  const known = pools.get(id);
  if (known) return known;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [radius * 2, high * 2];
  const ctx = canvas.getContext('2d')!;
  // All at once: a box for every pixel of a large one takes longer than a frame has.
  const image = ctx.createImageData(radius * 2, high * 2);
  const words = new Uint32Array(image.data.buffer);
  const n = parseInt(colour.slice(1), 16);
  const word = ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
  for (let y = 0; y < high * 2; y++) {
    for (let x = 0; x < radius * 2; x++) {
      const far = Math.hypot((x + 0.5) / radius - 1, (y + 0.5) / high - 1);
      const light = Math.max(0, 1 - far) ** 1.6 * STEPS;
      const level = Math.floor(light) + (dithered(x, y, light % 1) ? 1 : 0);
      if (!level) continue;
      words[y * radius * 2 + x] = ((Math.round((level / STEPS) * 255) << 24) | word) >>> 0;
    }
  }
  ctx.putImageData(image, 0, 0);
  pools.set(id, canvas);
  return canvas;
}

/** Light added over what is there. `strength` is how bright its middle is, to 1. `flat` squashes it, for light lying on the ground. */
export function glow(ctx: Ctx, x: number, y: number, radius: number, colour: string, strength: number, flat = 1): void {
  // In steps, so that a flicker needs only a few of them, and light that grows not one for every frame.
  const grain = radius < 40 ? 2 : 8;
  const r = Math.max(2, Math.round(radius / grain) * grain);
  const high = Math.max(1, Math.round(r * flat));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = strength;
  ctx.drawImage(pool(r, high, colour), Math.round(x) - r, Math.round(y) - high);
  ctx.restore();
}

const FIRES = {
  ember: ['#a83c24', '#e8783c', '#ffd07a'],
  holy: ['#d98a3c', '#f0d596', '#fff8e0'],
  sparks: ['#4f9a78', '#b9f2cf', '#f4fff8'],
  blue: ['#2350b8', '#4fa0ff', '#e4f6ff'],
} as const;

/** A flame with its foot at a place: three tongues, one inside the other, that lick from side to side. */
export function drawFlame(ctx: Ctx, x: number, y: number, high: number, time: number, kind: keyof typeof FIRES): void {
  FIRES[kind].forEach((colour, i) => {
    const size = high * (1 - i * 0.3);
    ctx.fillStyle = colour;
    for (let up = 0; up < size; up++) {
      const share = up / size;
      const half = Math.max(0.5, size * 0.3 * Math.sin(Math.min(1, share * 1.6 + 0.35) * Math.PI * 0.5) * (1 - share ** 1.7));
      const lick = Math.sin(time / 6 + up / 4 + i) * share * size * 0.13;
      ctx.fillRect(Math.round(x + lick - half), Math.round(y - up) - 1, Math.max(1, Math.round(half * 2)), 1);
    }
  });
}
