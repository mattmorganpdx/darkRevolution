// The beach itself: the dunes and the wrecks behind the road, the black sand, the footprints, and what is nearest.
import { ROAD } from '../../../data/tuning';
import type { StageDef } from '../../../data/types';
import { rngOf } from '../../../core/rng';
import { dithered, drawLine, type Vec } from '../../pixels';
import { NEAR_Y } from '../../view';
import { brushOn, haze, onSheet, rim, sheet, type Brush, type Sheet } from '../sheet';
import { S } from './colours';
import { pixelsOf } from './sky';

const FAR = NEAR_Y - ROAD.depth;
const partOf = (stage: StageDef, id: string) => stage.parts.find((p) => p.id === id)!.from;

/** A spike of glass, with the light coming through one side of it. */
function spire({ poly, ctx }: Brush, x: number, foot: number, high: number, wide: number, lean: number): void {
  const top: Vec = [x + lean, foot - high];
  poly([[x - wide, foot], [x - wide * 0.7 + lean * 0.4, foot - high * 0.55], top, [x + wide * 0.9 + lean * 0.5, foot - high * 0.48], [x + wide, foot]], S.glass);
  poly([[x + wide * 0.1, foot], [x + lean * 0.5, foot - high * 0.6], top, [x + wide * 0.9 + lean * 0.5, foot - high * 0.48], [x + wide * 0.8, foot]], S.glassMid);
  drawLine(ctx, [x + wide * 0.8 + lean * 0.5, foot - high * 0.48], top, S.glassLit);
}

/** Ribs of a ship standing out of the sand, and its stem. */
function hull({ rect, ctx, rng }: Brush, x: number, foot: number, long: number, high: number): void {
  const ribs = Math.round(long / 15);
  for (let i = 0; i <= ribs; i++) {
    const t = i / ribs;
    const up = high * (0.45 + 0.55 * Math.sin(Math.PI * (0.2 + t * 0.75))) * (rng.chance(0.25) ? 0.5 : 1);
    const at = x + t * long;
    const elbow: Vec = [at - 5, foot - up * 0.55];
    drawLine(ctx, [at + 3, foot], elbow, S.wood, 4);
    drawLine(ctx, elbow, [at + 2, foot - up], S.wood, 3);
  }
  // The planks that are left.
  for (const up of [0.16, 0.34, 0.5]) for (let at = 0; at < long; at += 28) if (rng.chance(0.75)) drawLine(ctx, [x + at - 4, foot - high * up], [x + at + 26, foot - high * up - 1], S.wood, 5);
  drawLine(ctx, [x + long - 4, foot], [x + long + 18, foot - high * 1.05], S.wood, 6);
  drawLine(ctx, [x + long + 18, foot - high * 1.05], [x + long + 26, foot - high * 1.2], S.wood, 4);
  rect(x - 10, foot - 5, long + 24, 6, S.wood);
}

/** A mast with a yard across it, a rag of sail, and ropes that hold nothing. */
function mast({ poly, ctx }: Brush, x: number, foot: number, high: number, lean: number): void {
  const top: Vec = [x + lean, foot - high];
  const at = (t: number): Vec => [x + lean * t, foot - high * t];
  const [left, right] = [[at(0.72)[0] - 27, at(0.72)[1] + 8] as Vec, [at(0.72)[0] + 25, at(0.72)[1] - 7] as Vec];
  poly([[left[0] + 5, left[1]], [at(0.72)[0] + 3, at(0.72)[1]], [at(0.72)[0] + 4, at(0.5)[1]], [at(0.5)[0] - 6, at(0.42)[1]], [left[0] + 13, at(0.5)[1]], [left[0] + 8, at(0.6)[1]]], S.sail);
  drawLine(ctx, [x, foot], top, S.wood, 4);
  drawLine(ctx, left, right, S.wood, 3);
  for (const end of [left, right, at(0.98)]) drawLine(ctx, end, [x + (end[0] < x + lean ? -46 : 44), foot], S.rope);
}

/** Behind the road: black dunes, wrecks, and then glass. */
export const paintDunes = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 0.5, y: 60, height: 136, seed: 41 }, (b, width) => {
    const { rect, rng } = b;
    const foot = 134;
    const [wrecks, dunes, tracks, smoke] = ['wrecks', 'dunes', 'tracks', 'smoke'].map((id) => onSheet(partOf(stage, id), 0.5));
    const ridge = (base: number, high: number, turn: number, from: number, colour: string) => {
      for (let x = 0; x < width; x++) {
        // Steep on one side, as the wind leaves them.
        const t = ((x * turn) / 100 + from) % 1;
        const wave = t < 0.72 ? (t / 0.72) ** 1.6 : ((1 - t) / 0.28) ** 1.1;
        const flat = x > smoke ? Math.max(0.12, 1 - (x - smoke) / 160) : 1;
        const y = Math.round(base - wave * high * (0.7 + 0.3 * Math.sin(x / 131 + from * 9)) * flat);
        rect(x, y, 1, foot + 4 - y, colour);
      }
    };
    ridge(106, 20, 0.52, 0.3, S.duneFar);
    // Far spires, all one colour.
    for (let x = dunes - 40; x < tracks + 260; x += 16 + rng.int(40)) {
      const high = 18 + rng.int(36);
      b.poly([[x - 5, 108], [x + rng.int(9) - 4, 104 - high], [x + 5, 108]], S.duneFar);
    }
    haze(b, 74, 116, S.smoke, 0.5);
    for (const [x, long, high] of [[wrecks + 30, 118, 50], [wrecks + 330, 92, 40], [dunes - 150, 70, 34]]) hull(b, x, 118, long, high);
    mast(b, wrecks + 84, 116, 84, 17);
    mast(b, wrecks + 250, 118, 66, -13);
    mast(b, dunes - 60, 118, 58, 20);
    for (const x of [90, 250, tracks + 330, tracks + 560]) hull(b, x, 119, 44, 20);
    ridge(124, 15, 0.83, 0.62, S.dune);
    for (let x = dunes + 10; x < tracks + 130; x += 40 + rng.int(60)) for (let i = 0, n = 1 + rng.int(3); i < n; i++) spire(b, x + i * 11, 128, 22 + rng.int(40), 4 + rng.int(4), rng.int(21) - 10);
    rim(b, S.duneLit, 0.75);
    haze(b, 104, 134, '#2a1d26', 0.6);
  });

/** A footprint as long as a cart and its horse: a heel, three toes that end in claws, and the sea in it. */
function footprint(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, seed: number): void {
  // Each from its root to its point, and how thick at both.
  const bars: Array<readonly [x0: number, y0: number, x1: number, y1: number, r0: number, r1: number]> = [[-26, 0, -9, 0, 10, 13], [-2, -9, 36, -15, 6.5, 4.5], [0, 0, 46, 0, 7, 5], [-2, 9, 34, 16, 6.5, 4.5], [38, -15.4, 50, -18, 3.4, 0.4], [49, 0, 62, 0, 3.6, 0.4], [36, 16.4, 47, 19, 3.4, 0.4]];
  const inside = (px: number, py: number) => Math.max(...bars.map(([x0, y0, x1, y1, r0, r1]) => {
    // The road is seen from low down: a print is half as deep as it is.
    const [ax, ay, bx, by, qx, qy] = [x0, y0 * 1.3, x1, y1 * 1.3, px / size, (py / size) * 1.3];
    const t = Math.min(1, Math.max(0, ((qx - ax) * (bx - ax) + (qy - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    return (r0 + (r1 - r0) * t - Math.hypot(qx - ax - (bx - ax) * t, qy - ay - (by - ay) * t)) / 10;
  }));
  const { width, height } = ctx.canvas;
  for (let py = -Math.ceil(23 * size); py <= 23 * size; py++) for (let px = -Math.ceil(42 * size); px <= 66 * size; px++) {
    const [at, on] = [x + px, y + py];
    if (at < 0 || at >= width || on < 9 || on >= height) continue;
    const deep = inside(px, py);
    if (deep <= -0.13) continue;
    if (deep <= 0) {
      // The sand it pushed up, lit from behind.
      if (py < 0 ? dithered(at, on, 0.75) : dithered(at, on, 0.3)) (ctx.fillStyle = py < 0 ? S.grit : S.sandLit), ctx.fillRect(at, on, 1, 1);
      continue;
    }
    // The sky lies in the far side of the water.
    ctx.fillStyle = deep < 0.2 ? S.print : dithered(at, on, 0.42 - (py / size + 16) / 42 + Math.sin(on * 1.9 + seed) * 0.12) ? S.waterLit : S.water;
    ctx.fillRect(at, on, 1, 1);
  }
}

/** Where whatever it is has walked: along the beach, the way the road goes, and more and more often. */
export function footprintsOf(stage: StageDef): Array<{ x: number; z: number; size: number }> {
  const rng = rngOf({ rng: 17 });
  const prints: Array<{ x: number; z: number; size: number }> = [];
  const [tracks, smoke] = [partOf(stage, 'tracks'), partOf(stage, 'smoke')];
  for (let x = 330, left = true; x < stage.length - 1000; left = !left) {
    prints.push({ x, z: left ? 45 + rng.int(6) : 17 + rng.int(6), size: 1 });
    x += x > tracks - 60 && x < smoke ? 150 + rng.int(40) : 420 + rng.int(200);
  }
  return prints;
}

const TOP = FAR - 14;

/** Black sand, wet and hard, in ripples. Lightest at its far side. Quiet, for the fighters to show on. */
export function paintRoad(stage: StageDef): Sheet {
  const width = stage.length;
  const far = FAR - TOP;
  const height = 270 - TOP;
  const flats = partOf(stage, 'flats');
  const ctx = pixelsOf(width, height, (x, y) => {
    if (y < far - 1) return y < 10 ? null : S.verge;
    if (y >= far + ROAD.depth + 3) return S.verge;
    const share = (y - far) / ROAD.depth;
    const ripple = Math.sin(y * 1.15 + Math.sin(x / 46) * 2.2 + Math.sin(x / 17 + y / 5) * 0.8);
    if (ripple > 0.86 && Math.sin(x / 71 + y * 2.1) > -0.2) return S.ripple;
    const light = 0.85 - share * 1.5 + ripple * 0.12;
    // Fused where the fire has been: darker, and it shines.
    const burnt = x > flats && Math.sin(x / 83) + Math.sin(y / 9 + x / 140) > 1.1;
    if (burnt) return dithered(x, y, 0.12) ? S.glassMid : S.sandDark;
    return light > 0 ? (dithered(x, y, light * 0.75) ? S.sandLit : S.sand) : dithered(x, y, -light * 1.1) ? S.sandDark : S.sand;
  });
  const b = brushOn(ctx, 29);
  const { rect, rng } = b;
  for (let i = 0; i < width / 22; i++) {
    const [x, y] = [rng.int(width), far + 2 + rng.int(ROAD.depth - 4)];
    rect(x, y, 2 + rng.int(3), 1, S.sandDark);
    rect(x, y - 1, 1 + rng.int(2), 1, rng.chance(0.16) ? S.glassLit : S.grit);
  }
  for (const { x, z, size } of footprintsOf(stage)) footprint(ctx, x, NEAR_Y - z - TOP, size, x);
  for (let x = 0; x < width; x += 3) rect(x, far + ROAD.depth + 3 - rng.int(4), 3, 5, S.verge);
  return { canvas: ctx.canvas, y: TOP, speed: 1 };
}

/** What stands or lies at the far side of the road. */
export const paintRoadside = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1, y: FAR - 60, height: 66, seed: 52 }, (b) => {
    const { rect, poly, ctx, rng } = b;
    const foot = 62;
    const [wrecks, dunes, flats, smoke] = ['wrecks', 'dunes', 'flats', 'smoke'].map((id) => partOf(stage, id));
    const free = (x: number, wide: number) => !stage.signs.some((s) => Math.abs(s.x - x) < 80 + wide) && !stage.beacons.some((s) => Math.abs(s.x - x) < 60 + wide);
    for (let x = 140; x < smoke - 100; x += 110 + rng.int(150)) {
      if (!free(x, 30)) continue;
      const what = x > dunes && x < flats ? 'glass' : x > wrecks - 200 && x < dunes ? 'wreck' : rng.chance(0.4) ? 'wreck' : 'rock';
      if (what === 'glass') for (let i = 0, n = 2 + rng.int(3); i < n; i++) spire(b, x + i * 10, foot - rng.int(3), 12 + rng.int(28), 4 + rng.int(3), rng.int(15) - 7);
      else if (what === 'rock') poly([[x - 16, foot], [x - 11, foot - 9], [x - 2, foot - 13], [x + 9, foot - 7], [x + 19, foot]], S.dune);
      else {
        const kind = rng.int(3);
        if (kind === 0) for (const [dx, up] of [[0, 34], [13, 27], [27, 38]]) drawLine(ctx, [x + dx, foot + 2], [x + dx - 6, foot - up], S.wood, 4);
        else if (kind === 1) {
          drawLine(ctx, [x - 24, foot - 1], [x + 26, foot - 11], S.wood, 4);
          drawLine(ctx, [x - 8, foot], [x + 6, foot - 17], S.wood, 3);
        } else anchor(b, x, foot);
      }
    }
    // The last of the wrecks lies half across the way in.
    if (free(wrecks + 400, 40)) for (const dx of [0, 24, 48, 72]) drawLine(ctx, [wrecks + 380 + dx, foot + 2], [wrecks + 372 + dx, foot - 46 + Math.abs(dx - 36) * 0.4], S.wood, 5);
    rect(0, 64, stage.length, 2, S.verge);
    rim(b, S.woodLit, 0.7);
  });

function anchor({ ctx, rect }: Brush, x: number, foot: number): void {
  drawLine(ctx, [x - 4, foot - 2], [x + 12, foot - 38], S.wood, 4);
  drawLine(ctx, [x + 2, foot - 32], [x + 20, foot - 26], S.wood, 3);
  drawLine(ctx, [x - 20, foot - 12], [x - 4, foot - 2], S.wood, 4);
  drawLine(ctx, [x - 4, foot - 2], [x + 14, foot - 4], S.wood, 4);
  rect(x + 11, foot - 43, 5, 5, S.wood);
  for (let i = 0; i < 6; i++) rect(x + 18 + i * 5, foot - 24 + i * 4, 4, 2, S.rope);
}

/** Nearest of all, and quicker than the road: weed, ribs, splinters of glass. None of it higher than a knee, and none on the last screen. */
export const paintFront = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1.4, y: 234, height: 36, seed: 12 }, (b, width) => {
    const { rect, poly, ctx, rng } = b;
    const at = (id: string) => onSheet(partOf(stage, id), 1.4);
    for (let x = 0; x < width; x += 3) rect(x, 33 + rng.int(3), 3, 6, S.front);
    for (let x = 60; x < at('smoke'); x += 110 + rng.int(210)) {
      const glass = x > at('dunes') && x < at('flats');
      if (glass) for (let i = 0; i < 3; i++) poly([[x + i * 9 - 4, 36], [x + i * 9 + rng.int(9) - 4, 12 + rng.int(12)], [x + i * 9 + 5, 36]], S.front);
      else if (rng.chance(0.5)) for (const dx of [0, 15, 31]) drawLine(ctx, [x + dx, 36], [x + dx - 5, 15 + rng.int(9)], S.front, 4);
      else for (let i = 0; i < 7; i++) drawLine(ctx, [x + i * 4, 36], [x + i * 4 + rng.int(9) - 4, 22 + rng.int(9)], S.front);
    }
    rim(b, '#33202a', 0.6);
  });
