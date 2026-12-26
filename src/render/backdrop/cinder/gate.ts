import { VIEW } from '../../../data/tuning';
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

/** How near the gate is, from 0 when it comes in sight to 1 when the players stand at it, and what that makes of it. */
export function placeGate(near: number): { s: number; x: number; foot: number } {
  // As if walking up to it: it hardly grows, and then it does.
  const s = Math.round((0.13 / (1 - 0.87 * near)) * 40) / 40;
  const eased = (s - 0.125) / 0.875;
  return { s, x: Math.round(VIEW.width / 2 + 90 * (1 - eased)), foot: Math.round(146 + 48 * eased) };
}
