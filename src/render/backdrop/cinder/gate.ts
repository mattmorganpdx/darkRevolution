import { VIEW } from '../../../data/tuning';
import type { Ctx } from '../../types';
import { dithered } from '../../pixels';
import { brushOn, canvasOf, haze, rim } from '../sheet';
import { C } from './colours';

/** At full size. The foot of its wall is the last row, the road goes in at the middle. */
export const GATE = { width: 640, height: 176 };

/** The Tollgate: two towers and a wall of black stone, a portcullis, coins on chains. `s` is its size, 1 when the players stand before it. */
export function paintGate(s: number): HTMLCanvasElement {
  const ctx = canvasOf(GATE.width * s, GATE.height * s);
  const b = brushOn(ctx, 4, s);
  const { rect, poly, rng } = b;
  const [mid, foot] = [GATE.width / 2, GATE.height];
  const wall = '#1f1823';
  const block = '#2a212e';
  const stones = (x: number, top: number, wide: number) => {
    for (let y = top + 6; y < foot - 6; y += 10) for (let at = (y % 20 ? 0 : 9) + rng.int(4); at < wide - 12; at += 19) if (rng.chance(0.55)) rect(x + at, y, 13, 7, block);
  };
  // The wall runs down into rubble at both ends, past where the players will see it from close by.
  for (let x = 0; x < GATE.width; x += 22) {
    const end = Math.min(x, GATE.width - 22 - x);
    const high = end > 66 ? 88 : 14 + end + rng.int(14);
    rect(x, foot - high, 22, high, wall);
    if (end > 66) rect(x + 4, foot - 98, 13, 11, wall);
    stones(x, foot - high, 30);
  }
  for (const side of [-1, 1]) {
    const x = mid + side * 84 - 31;
    poly([[x - 5, foot], [x, foot - 24], [x, foot - 132], [x + 62, foot - 132], [x + 62, foot - 24], [x + 67, foot]], wall);
    stones(x + 2, foot - 128, 60);
    rect(x - 6, foot - 142, 74, 12, wall);
    for (let at = 0; at < 4; at++) rect(x - 6 + at * 20, foot - 152, 13, 11, wall);
    // Spikes, leaning out.
    for (let at = 0; at < 4; at++) poly([[x + at * 20, foot - 150], [x + at * 20 + (at < 2 ? -3 : 5), foot - 170], [x + at * 20 + 4, foot - 150]], C.beam);
    rect(x + 27, foot - 112, 7, 18, C.inside);
    // The Crown's cloth, torn at the foot.
    poly([[x + 17, foot - 84], [x + 45, foot - 84], [x + 45, foot - 40], [x + 38, foot - 48], [x + 31, foot - 34], [x + 24, foot - 46], [x + 17, foot - 38]], '#4a1f2c');
    poly([[x + 23, foot - 62], [x + 23, foot - 74], [x + 27, foot - 68], [x + 31, foot - 77], [x + 35, foot - 68], [x + 39, foot - 74], [x + 39, foot - 62]], C.coin);
    // A fire in a basket.
    const fx = mid + side * 46;
    rect(fx - 5, foot - 76, 10, 6, C.iron);
    rect(fx - 1, foot - 70, 2, 8, C.iron);
  }
  // The arch, and the way through it.
  rect(mid - 53, foot - 112, 106, 112, wall);
  for (let at = -50; at < 46; at += 17) rect(mid + at, foot - 121, 11, 10, wall);
  poly([[mid - 38, foot], [mid - 38, foot - 62], [mid - 28, foot - 82], [mid, foot - 92], [mid + 28, foot - 82], [mid + 38, foot - 62], [mid + 38, foot]], '#070509');
  for (let at = -32; at <= 32; at += 11) {
    const high = 88 - Math.abs(at) * 0.5;
    rect(mid + at - 1, foot - high, 3, high - 4, C.iron);
    poly([[mid + at - 2, foot - 6], [mid + at + 0.5, foot], [mid + at + 3, foot - 6]], C.ironLit);
  }
  for (let y = 16; y < 84; y += 16) rect(mid - 36, foot - y, 72, 2, C.iron);
  // Strings of coins across it, and the board that says what it is.
  for (let i = 0; i < 5; i++) for (let c = 0; c < 4 + (i % 2) * 2; c++) rect(mid - 30 + i * 14, foot - 90 + c * 5, 4, 3, c % 2 ? C.coin : '#8f6a2c');
  rect(mid - 25, foot - 111, 50, 15, C.woodDark);
  rect(mid - 24, foot - 110, 48, 13, C.wood);
  if (s > 0.55) for (let i = 0; i < 3; i++) {
    rect(mid - 17 + i * 13, foot - 107, 7, 7, C.coin);
    rect(mid - 15 + i * 13, foot - 105, 3, 3, C.wood);
  }
  haze(b, Math.round((foot - 74) * s), Math.round(foot * s), C.dust, 0.75);
  rim(b, C.rim);
  return ctx.canvas;
}

/** The way through, from the middle of its foot, at full size. */
export const ARCH = { half: 38, high: 92 };
const ARCH_SHAPE: Array<[number, number]> = [[-38, 0], [-38, 62], [-28, 82], [0, 92], [28, 82], [38, 62], [38, 0]];

/** Everything until the matching `restore` is seen through the arch only. */
export function clipToArch(ctx: Ctx, x: number, foot: number): void {
  ctx.save();
  ctx.beginPath();
  for (const [dx, up] of ARCH_SHAPE) ctx.lineTo(x + dx, foot - up);
  ctx.clip();
}

const DUSK = ['#0d080f', '#150c14', '#241019', '#3c1a22', '#5a2629', '#43202a', '#221620', '#171018'];
let through: HTMLCanvasElement | null = null;

/** The gate open: the last of the light on the road behind it. For the full size only, as is what follows. */
export function drawThrough(ctx: Ctx, x: number, foot: number): void {
  if (!through) {
    const paint = canvasOf(ARCH.half * 2, ARCH.high);
    for (let v = 0; v < ARCH.high; v++) {
      const at = (v / ARCH.high) * (DUSK.length - 1);
      for (let u = 0; u < ARCH.half * 2; u++) {
        paint.fillStyle = DUSK[Math.floor(at) + (dithered(u, v, at % 1) ? 1 : 0)];
        paint.fillRect(u, v, 1, 1);
      }
    }
    through = paint.canvas;
  }
  clipToArch(ctx, x, foot);
  ctx.drawImage(through, x - ARCH.half, foot - ARCH.high);
  ctx.restore();
}

/** The bars, `lift` of the way up, 0 to 1, and the strings of coins that hang on them. */
export function drawBars(ctx: Ctx, x: number, foot: number, lift: number): void {
  const up = Math.round(lift * (ARCH.high - 14));
  clipToArch(ctx, x, foot);
  for (let at = -32; at <= 32; at += 11) {
    ctx.fillStyle = C.iron;
    ctx.fillRect(x + at - 1, foot - ARCH.high - up, 3, ARCH.high - 4);
    ctx.fillStyle = C.ironLit;
    for (let i = 0; i < 3; i++) ctx.fillRect(x + at - 2 + i, foot - 6 + i * 2 - up, 5 - i * 2, 2);
  }
  ctx.fillStyle = C.iron;
  for (let y = 16; y < 84; y += 16) ctx.fillRect(x - 36, foot - y - up, 72, 2);
  for (let i = 0; i < 5; i++) for (let c = 0; c < 4 + (i % 2) * 2; c++) {
    ctx.fillStyle = c % 2 ? C.coin : '#8f6a2c';
    ctx.fillRect(x - 30 + i * 14, foot - 90 + c * 5 - up, 4, 3);
  }
  ctx.restore();
}

/** How near the gate is, from 0 when it comes in sight to 1 when the players stand at it, and what that makes of it. */
export function placeGate(near: number): { s: number; x: number; foot: number } {
  // As if walking up to it: it hardly grows, and then it does.
  const s = Math.round((0.13 / (1 - 0.87 * near)) * 40) / 40;
  const eased = (s - 0.125) / 0.875;
  return { s, x: Math.round(VIEW.width / 2 + 90 * (1 - eased)), foot: Math.round(146 + 48 * eased) };
}
