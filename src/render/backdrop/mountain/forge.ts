import { ROAD, VIEW } from '../../../data/tuning';
import type { SidePlace } from '../../../data/types';
import { hangChain } from '../../links';
import { dithered, drawLine } from '../../pixels';
import { brushOn, canvasOf, type Brush } from '../sheet';
import { C } from './colours';
import { FOOT, niche } from './walls';

/** A star that was never finished, on the end of its chain. */
function star({ ctx, rect }: Brush, x: number, from: number, to: number): void {
  hangChain(ctx, [x, from], [x, to - 7], 0, 1);
  for (const [dx, dy] of [[-8, 0], [8, 0], [0, -8], [0, 8], [-5, -5], [5, -5], [-5, 5], [5, 5]] as const) drawLine(ctx, [x, to], [x + dx, to + dy], C.ironLit, 1);
  rect(x - 4, to - 5, 9, 11, C.ironDark);
  rect(x - 5, to - 4, 11, 9, C.ironDark);
  rect(x - 4, to - 4, 9, 9, C.iron);
  rect(x - 3, to - 3, 3, 3, C.ironLit);
}

/** Where the fire is, on the picture. */
export const HEARTH = { x: 214, y: FOOT - 30, half: 30 };

/** The chain forge: a cave with a hearth that has burned down, an anvil, and everything that was made there hung up to cool. One screen, whole. */
export function paintForge({ stand, encounter }: SidePlace): HTMLCanvasElement {
  const ctx = canvasOf(VIEW.width, VIEW.height);
  const b = brushOn(ctx, 83);
  const { rect, poly, rng } = b;
  rect(0, 0, VIEW.width, VIEW.height, C.black);
  const warm = (x: number, y: number) => Math.max(1 - Math.hypot((x - HEARTH.x) / 170, (y - HEARTH.y) / 130), 0.9 - Math.hypot((x - stand.x) / 110, (y - 110) / 120), 0);
  for (let y = 0; y < FOOT + 4; y++) for (let x = 0; x < VIEW.width; x++) {
    const w = warm(x, y);
    rect(x, y, 1, 1, dithered(x, y, w * 1.1 - 0.35) ? C.wallLit : dithered(x, y, w + 0.12) ? C.wall : C.wallDark);
  }
  // Plates of the wall, grown over each other.
  for (let i = 0; i < 64; i++) {
    const [x, y, w, h] = [rng.int(VIEW.width), 14 + rng.int(150), 22 + rng.int(22), 12 + rng.int(16)];
    drawLine(ctx, [x, y + 4], [x + w * 0.4, y], C.wallLit);
    drawLine(ctx, [x + w * 0.4, y], [x + w, y + 3], C.wall);
    drawLine(ctx, [x + w, y + 3], [x + w * 0.5, y + h], C.seam);
    drawLine(ctx, [x + w * 0.5, y + h], [x + 2, y + h * 0.7], C.seam);
  }
  // A roof that hangs low in points.
  for (let x = -10; x < VIEW.width; x += 22 + rng.int(20)) {
    const down = 20 + rng.int(28);
    poly([[x - 16, 0], [x + 18, 0], [x + 4, down], [x - 2, down]], C.ribDark);
    drawLine(ctx, [x - 14, 1], [x - 2, down], C.rib);
  }
  for (const { from, x = 0 } of encounter.waves.flatMap((w) => w.spawns)) if (from === 'bound') niche(b, x);
  // The hearth: an arch of blocks, and embers in it.
  const { x: hx, half } = HEARTH;
  poly([[hx - half - 14, FOOT + 2], [hx - half - 12, FOOT - 54], [hx - 18, FOOT - 82], [hx + 18, FOOT - 82], [hx + half + 12, FOOT - 54], [hx + half + 14, FOOT + 2]], C.rib);
  poly([[hx - half, FOOT - 8], [hx - half, FOOT - 48], [hx - 12, FOOT - 66], [hx + 12, FOOT - 66], [hx + half, FOOT - 48], [hx + half, FOOT - 8]], C.black);
  for (const [dx, up] of [[-half - 13, 18], [-half - 13, 36], [half + 1, 18], [half + 1, 36]] as const) rect(hx + dx, FOOT - up, 12, 1, C.ribDark);
  rect(hx - 17, FOOT - 82, 34, 1, C.ribEdge);
  for (let i = 0; i < 90; i++) {
    const dx = rng.int(half * 2 - 6) - half + 3;
    rect(hx + dx, FOOT - 9 - rng.int(Math.max(2, 9 - Math.abs(dx) / 4)), 2, 2, rng.chance(0.3) ? C.emberHot : rng.chance(0.6) ? C.ember : C.emberDim);
  }
  rect(hx - half - 4, FOOT - 8, half * 2 + 8, 9, C.ribLit);
  rect(hx - half - 4, FOOT - 8, half * 2 + 8, 1, C.ribEdge);
  // The anvil, as wide as a man is tall.
  poly([[272, FOOT - 20], [286, FOOT - 24], [318, FOOT - 24], [318, FOOT - 15], [306, FOOT - 12], [306, FOOT - 4], [312, FOOT + 3], [282, FOOT + 3], [288, FOOT - 4], [288, FOOT - 12]], C.ironDark);
  rect(285, FOOT - 24, 33, 2, C.ironLit);
  rect(289, FOOT - 21, 16, 7, C.iron);
  // What hangs from the roof, and chains from wall to wall.
  hangChain(ctx, [20, 62], [168, 54], 22, 2);
  hangChain(ctx, [262, 52], [372, 60], 18, 2);
  hangChain(ctx, [418, 44], [482, 76], 14, 2);
  for (const [x, to] of [[74, 104], [98, 122], [296, 96], [446, 112], [466, 92]] as const) star(b, x, 20, to);
  // The floor, scorched before the hearth.
  for (let y = FOOT - 1; y < VIEW.height; y++) {
    const z = y - FOOT;
    for (let x = 0; x < VIEW.width; x++) {
      const light = 0.75 * warm(x, FOOT - 20) + 0.3 - z / 120;
      rect(x, y, 1, 1, z > ROAD.depth + 2 ? C.front : dithered(x, y, light - 0.3) ? C.roadLit : dithered(x, y, light + 0.45) ? C.road : C.roadDark);
    }
  }
  for (let i = 0; i < 60; i++) rect(rng.int(VIEW.width), FOOT + 3 + rng.int(ROAD.depth - 4), 3 + rng.int(10), 1, rng.chance(0.4) ? C.roadEdge : C.roadDark);
  // Links that were dropped and never picked up.
  for (let i = 0; i < 16; i++) {
    const [x, y] = [40 + rng.int(400), FOOT + 5 + rng.int(ROAD.depth - 8)];
    rect(x, y, 4, 1, C.iron);
    rect(x, y + 2, 4, 1, C.iron);
    rect(x - 1, y + 1, 1, 1, C.ironLit);
    rect(x + 4, y + 1, 1, 1, C.iron);
  }
  for (let x = 0; x < VIEW.width; x += 5 + rng.int(14)) if (Math.abs(x - hx) > 40) rect(x, FOOT - 1 - rng.int(3), 3 + rng.int(8), 5, rng.chance(0.5) ? C.wallDark : C.ribDark);
  // The way out is where the red of the road comes in.
  for (let y = 40; y < FOOT + 40; y++) for (let x = 0; x < 30; x++) if (dithered(x, y, 0.6 * (1 - x / 30) * Math.min(1, (y - 40) / 60))) rect(x, y, 1, 1, C.emberDim);
  return ctx.canvas;
}
