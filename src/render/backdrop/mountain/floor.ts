import { HEART_CHAMBER } from '../../../data/stages/inside-the-mountain';
import { patches } from '../../../data/patches';
import { ROAD, VIEW } from '../../../data/tuning';
import type { StageDef } from '../../../data/types';
import { hangChain } from '../../links';
import { dithered, drawLine, type Vec } from '../../pixels';
import { NEAR_Y } from '../../view';
import { rim, sheet, type Brush, type Sheet } from '../sheet';
import { C } from './colours';
import { boundIn, FOOT, gratesIn, mouthsIn, partOf, THROAT } from './walls';

const TOP = FOOT - 8;
const at = (y: number) => y - TOP;

/** The floor: ridges of worn stone across it, as in a throat, flatter towards the heart. Quiet, for the fighters to show on. */
export const paintFloor = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1, y: TOP, height: VIEW.height - TOP, seed: 67 }, (b, width) => {
    const { rect, ctx, rng } = b;
    rect(0, 8, width, VIEW.height - TOP, C.black);
    for (let y = at(FOOT) - 1; y < at(NEAR_Y) + 3; y++) {
      const light = 1 - ((y - at(FOOT)) / ROAD.depth) * 1.7;
      for (let x = 0; x < width; x++) rect(x, y, 1, 1, light > 0 ? (dithered(x, y, light * 0.6) ? C.roadLit : C.road) : dithered(x, y, -light) ? C.roadDark : C.road);
    }
    const ribs = partOf(stage, 'ribs');
    // Ridges, bowed towards the way in.
    for (let x = 30; x < width - VIEW.width; x += x < ribs ? 38 : 92 + rng.int(50)) {
      let was: Vec | null = null;
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const is: Vec = [x - 13 * Math.sin(t * Math.PI) + rng.int(2), at(FOOT) + t * (ROAD.depth + 1)];
        if (was) {
          drawLine(ctx, [was[0] + 2, was[1]], [is[0] + 2, is[1]], C.roadDark, 2);
          drawLine(ctx, was, is, C.roadLit);
        }
        was = is;
      }
    }
    for (let i = 0; i < width / 30; i++) {
      const [x, y, size] = [rng.int(width), at(FOOT) + rng.int(ROAD.depth), 1 + rng.int(3)];
      rect(x, y, size + 2, size, C.roadDark);
      rect(x, y - 1, size + 1, 1, C.roadEdge);
    }
    // Chains that were let fall. They hold nothing.
    // And links, one after another, to where one can leave the road.
    for (const { way } of stage.sides ?? []) for (const [dx, z] of [[-46, 42], [-36, 33], [-25, 25], [-16, 16], [-8, 8], [-3, 1]]) {
      rect(way.x + dx, at(FOOT) + z, 7, 4, C.black);
      rect(way.x + dx, at(FOOT) + z, 7, 1, C.ironLit);
      rect(way.x + dx, at(FOOT) + z + 1, 1, 2, C.iron);
      rect(way.x + dx + 6, at(FOOT) + z + 1, 1, 2, C.iron);
      rect(way.x + dx, at(FOOT) + z + 3, 7, 1, C.iron);
    }
    for (const x of [1330, 2560, 3700, 6780]) hangChain(ctx, [x, at(FOOT) + 6], [x + 46, at(NEAR_Y) - 8], 10);
    for (const { patch, x, z } of stage.hazards ?? []) if (patch === 'vent') vent(b, x!, at(NEAR_Y - z!));
    // Scorched where the walls breathe.
    for (const { patch, x } of stage.hazards ?? []) {
      const { shape } = patches.get(patch);
      if (patch !== 'breath' || shape.is !== 'strip') continue;
      const half = shape.width / 2;
      for (let y = at(FOOT); y < at(NEAR_Y) + 2; y++) for (let dx = -half; dx < half; dx++) if (dithered(x! + dx, y, 0.75 * (1 - (Math.abs(dx) / half) ** 4))) rect(x! + dx, y, 1, 1, '#17101a');
    }
    chamber(b, at);
    for (let x = 0; x < width; x += 3) {
      rect(x, at(FOOT) - 2, 3, 1 + rng.int(3), C.black);
      rect(x, at(NEAR_Y) + 3 - rng.int(4), 3, 5, C.black);
    }
    rim(b, C.roadEdge, 0.4);
    // His tongue gives way to it.
    ctx.clearRect(0, 0, THROAT - 90, VIEW.height);
    for (let y = 0; y < VIEW.height - TOP; y++) for (let x = THROAT - 90; x < THROAT; x++) if (!dithered(x, y, (x - THROAT + 90) / 90)) ctx.clearRect(x, y, 1, 1);
  });

/** A round iron grate, as large as the fire that comes out of it. */
function vent({ rect }: Brush, x: number, y: number): void {
  const { shape } = patches.get('vent');
  const r = shape.is === 'spot' ? shape.radius : 0;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    rect(x - half, y + dy, half * 2, 1, Math.abs(dy) > r - 3 ? C.iron : C.black);
    for (const side of [-half, half - 3]) rect(x + side, y + dy, 3, 1, C.iron);
    if (dy < 0) rect(x - half, y + dy, 1, 1, C.ironLit);
  }
  for (let dx = -r + 5; dx < r - 3; dx += 6) {
    const high = Math.round(Math.sqrt(r * r - dx * dx)) - 1;
    rect(x + dx, y - high, 2, high * 2, C.iron);
    rect(x + dx, y - high, 1, high * 2, C.ironLit);
  }
}

/** The heart's own floor: laid flat, with a ring cut in it. The iron that the King's reins come down to is his own. */
function chamber({ rect }: Brush, at: (y: number) => number): void {
  const { from } = HEART_CHAMBER;
  const [cx, cy] = [from + 240, at(FOOT + ROAD.depth / 2)];
  for (const [r, colour] of [[208, C.roadDark], [205, C.roadEdge], [150, C.roadDark]] as const) {
    for (let i = 0; i < 1400; i++) {
      const a = (i / 1400) * Math.PI * 2;
      const [x, y] = [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.14)];
      rect(x, y, 2, 1, colour);
    }
  }
}

/** Cracks in the wall and the floor with fire under them, all by themselves, so that they can glow as the heart beats. */
export const paintVeins = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1, y: FOOT - 76, height: 76 + ROAD.depth, seed: 71 }, (b, width) => {
    const { ctx, rng } = b;
    const holes = [...boundIn(stage), ...mouthsIn(stage), ...gratesIn(stage), ...(stage.sides ?? []).map((s) => s.way.x)];
    const crack = (from: Vec, steps: number, down: number, colour: string) => {
      let was = from;
      for (let i = 0; i < steps; i++) {
        const is: Vec = [was[0] + rng.int(17) - 8, was[1] + down * (4 + rng.int(9))];
        drawLine(ctx, was, is, colour, rng.chance(0.3) ? 2 : 1);
        if (rng.chance(0.4)) drawLine(ctx, is, [is[0] + rng.int(21) - 10, is[1] + down * rng.int(8)], C.emberDim);
        was = is;
      }
    };
    for (let x = 320; x < width; ) {
      // More of them the nearer the heart.
      if (!holes.some((h) => Math.abs(h - x) < 50)) crack([x, 70], 3 + rng.int(4), -1, C.ember);
      if (rng.chance(0.6)) crack([x + rng.int(60), 78], 1 + rng.int(3), 1, C.emberDim);
      x += Math.max(26, 130 - (x / width) * 96) + rng.int(40);
    }
  });

/** Nearer than the fighters, and going by faster: stumps of stone and slack chain, low enough to hide no more than feet. */
export const paintFront = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1.4, y: 232, height: 38, seed: 12 }, (b, width) => {
    const { rect, poly, ctx, rng } = b;
    for (let x = THROAT * 1.4 - 60; x < width; x += 3) rect(x, 34 + rng.int(3), 3, 6, C.front);
    for (let x = THROAT * 1.4; x < width - VIEW.width; x += 120 + rng.int(200)) {
      const what = rng.int(3);
      if (what === 0) poly([[x, 38], [x + 3, 22], [x + 9, 13], [x + 13, 24], [x + 22, 29], [x + 26, 38]], C.front);
      else if (what === 1) hangChain(ctx, [x, 24], [x + 70, 26], 12, 2);
      else poly([[x, 38], [x + 8, 29], [x + 24, 26], [x + 40, 31], [x + 48, 38]], C.front);
      if (what === 1) for (const dx of [-4, 66]) poly([[x + dx, 38], [x + dx + 1, 21], [x + dx + 8, 19], [x + dx + 10, 38]], C.front);
    }
    rim(b, C.frontLit, 0.6);
  });
