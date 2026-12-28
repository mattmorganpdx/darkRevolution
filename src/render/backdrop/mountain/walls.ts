import { ROAD, VIEW } from '../../../data/tuning';
import type { StageDef } from '../../../data/types';
import { hangChain } from '../../links';
import { dithered, drawLine } from '../../pixels';
import { NEAR_Y } from '../../view';
import { brushOn, canvasOf, onSheet, rim, sheet, type Brush, type Sheet } from '../sheet';
import { C } from './colours';

/** Where the wall stands on the road. */
export const FOOT = NEAR_Y - ROAD.depth;
export const partOf = (stage: StageDef, id: string): number => stage.parts.find((p) => p.id === id)!.from;
/** Where on the road each of those who are bound hangs. */
export const boundIn = (stage: StageDef): number[] => stage.encounters.flatMap((e) => e.waves.flatMap((w) => w.spawns.filter((s) => s.from === 'bound').map((s) => e.at + s.x!)));
/** Where there is a way off the road. */
const splitsIn = (stage: StageDef): number[] => (stage.sides ?? []).map((s) => s.way.x);
/** Where the walls breathe. */
export const mouthsIn = (stage: StageDef): number[] => (stage.hazards ?? []).filter((h) => h.patch === 'breath').map((h) => h.x!);

/** The dark behind everything, redder towards the floor. */
export function paintDeep(): Sheet {
  const ctx = canvasOf(VIEW.width, FOOT);
  const { rect } = brushOn(ctx, 3);
  for (let y = 0; y < FOOT; y++) {
    const at = Math.min(C.deep.length - 1.001, (y / FOOT) ** 1.2 * (C.deep.length - 1));
    const step = Math.floor(at);
    rect(0, y, VIEW.width, 1, C.deep[step]);
    for (let x = 0; x < VIEW.width; x++) if (dithered(x, y, at - step)) rect(x, y, 1, 1, C.deep[step + 1]);
  }
  return { canvas: ctx.canvas, y: 0, speed: 0 };
}

/** Up to here it is the mouth they walked into, as they saw it from outside (`mouth.ts`). */
export const THROAT = 330;

interface Bone {
  x: number;
  /** Half its width at the floor and at the roof, and how far it leans over by then. */
  foot: number;
  top: number;
  bow: number;
  from: number;
  to: number;
}
type Shades = readonly [mid: string, lit: string, dark: string, edge?: string];

/** A rib of stone from the floor up and over. Row by row, so that its edges are clean. */
function bone({ rect }: Brush, { x, foot, top, bow, from, to }: Bone, [mid, lit, dark, edge]: Shades): void {
  for (let y = from; y < to; y++) {
    const up = (to - y) / (to - from);
    const half = foot + (top - foot) * up + 3 * Math.max(0, 1 - up * 9);
    const at = x + bow * up ** 2;
    const [left, wide] = [Math.round(at - half), Math.round(half * 2)];
    rect(left, y, wide, 1, mid);
    rect(left, y, Math.max(1, Math.round(half * 0.4)), 1, lit);
    rect(left + wide - Math.round(half * 0.7), y, Math.round(half * 0.7), 1, dark);
    if (edge) rect(left, y, 1, 1, edge);
  }
}

/** Ribs a long way in, faint. */
export const paintFarRibs = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 0.25, y: 0, height: FOOT, seed: 17 }, (b, width) => {
    for (let x = 20; x < width; x += 64) {
      bone(b, { x, foot: 9, top: 5, bow: -30, from: 0, to: FOOT }, [C.ribFar, C.ribFarLit, C.deep[1]]);
      bone(b, { x: x + 34, foot: 9, top: 5, bow: 30, from: 0, to: FOOT }, [C.ribFar, C.ribFar, C.deep[1]]);
    }
    for (let y = 120; y < FOOT; y++) for (let x = 0; x < width; x++) if (dithered(x, y, (0.7 * (y - 120)) / (FOOT - 120))) b.rect(x, y, 1, 1, C.deep[4]);
  });

/** Ribs that are nearer. In the throat they are rings close together, in the hall they stand far apart, and under the spine it hangs over all. */
export const paintNearRibs = (stage: StageDef): Sheet => {
  const speed = 0.6;
  return sheet({ length: stage.length, speed, y: 0, height: FOOT, seed: 29 }, (b, width) => {
    const { rect, poly, rng } = b;
    const on = (id: string) => onSheet(partOf(stage, id), speed);
    const [throat, ribs, spine, furnace] = ['throat', 'ribs', 'spine', 'furnace'].map(on);
    for (let x = 40; x < width; ) {
      const hall = x > ribs && x < furnace;
      const shades: Shades = [C.rib, C.ribLit, C.ribDark, C.ribEdge];
      bone(b, { x, foot: hall ? 15 : 11, top: hall ? 8 : 13, bow: (hall ? 52 : 20) * (x % 2 ? 1 : -1), from: 0, to: FOOT }, shades);
      x += x > throat && x < ribs ? 74 : hall ? 128 + rng.int(16) : 156 + rng.int(40);
    }
    // The spine: one great knuckle after another along the roof.
    for (let x = spine - 60; x < furnace + 60; x += 46) {
      poly([[x - 21, 0], [x + 21, 0], [x + 19, 20], [x + 10, 30], [x - 10, 30], [x - 19, 20]], C.rib);
      poly([[x - 7, 28], [x + 7, 28], [x + 3, 48], [x - 3, 48]], C.ribDark);
      rect(x - 18, 18, 30, 2, C.ribLit);
      rect(x + 12, 0, 6, 22, C.ribDark);
      rect(x - 23, 0, 3, 14, C.black);
    }
    rim(b, C.ribFarLit, 0.4);
  });
};

/** The wall that stands along the road, with all that is let into it. The cracks that glow are in `paintVeins`. */
export const paintWall = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1, y: 0, height: FOOT + 4, seed: 43 }, (b, width) => {
    const { rect, poly, ctx, rng } = b;
    const heart = partOf(stage, 'heart');
    const chamber = stage.length - VIEW.width;
    // Its top goes up and down, and it is lower in the hall so that one sees how large that is.
    const top = (x: number) => {
      const [ribs, furnace] = [partOf(stage, 'ribs'), partOf(stage, 'furnace')];
      const low = x > ribs && x < furnace ? 138 : x > heart ? 148 : 112;
      // As high as whatever is let into it.
      const near = Math.min(...[...mouthsIn(stage)].map((m) => Math.abs(m - x)));
      const held = near < 90 ? Math.min(low, 92 + Math.max(0, near - 50) * 0.5) : low;
      return Math.round(held + 7 * Math.sin(x / 47) + 4 * Math.sin(x / 19 + 2) + 2 * Math.sin(x / 7));
    };
    for (let x = 0; x < width; x++) {
      const y = top(x);
      rect(x, y, 1, FOOT + 4 - y, C.wall);
      rect(x, y, 1, 2, C.wallEdge);
      rect(x, y + 2, 1, 5, C.wallLit);
      for (let row = y + 7; row < FOOT + 4; row++) {
        const down = (row - y) / (FOOT - y);
        if (dithered(x, row, down * 0.8 - 0.1)) rect(x, row, 1, 1, C.wallDark);
        else if (dithered(x + 1, row, 0.22 - down * 0.4)) rect(x, row, 1, 1, C.wallLit);
      }
    }
    // Plates that have grown over each other.
    for (let x = -10; x < width; x += 26 + rng.int(18)) {
      const [y, w, h] = [top(Math.max(0, x)) + 10 + rng.int(34), 20 + rng.int(18), 12 + rng.int(14)];
      poly([[x, y + 4], [x + w * 0.4, y], [x + w, y + 3], [x + w - 3, y + h * 0.7], [x + w * 0.5, y + h], [x + 2, y + h * 0.7]], C.wall);
      drawLine(ctx, [x, y + 4], [x + w * 0.4, y], C.wallLit);
      drawLine(ctx, [x + w * 0.4, y], [x + w, y + 3], C.wallLit);
      drawLine(ctx, [x + w - 3, y + h * 0.7], [x + w * 0.5, y + h], C.seam);
      drawLine(ctx, [x + w * 0.5, y + h], [x + 2, y + h * 0.7], C.seam);
    }
    // Ribs that come right down to the road.
    // The first of them stands where the mouth ends.
    bone(b, { x: THROAT, foot: 20, top: 26, bow: -10, from: 0, to: FOOT + 3 }, [C.rib, C.ribLit, C.ribDark, C.ribEdge]);
    for (let x = THROAT + 190; x < chamber; x += 236 + rng.int(60)) {
      if ([...boundIn(stage), ...mouthsIn(stage), ...splitsIn(stage)].some((at) => Math.abs(at - x) < 70) || stage.signs.some((s) => Math.abs(s.x - x) < 80)) continue;
      bone(b, { x, foot: 13, top: 9, bow: rng.chance(0.5) ? 26 : -26, from: 0, to: FOOT + 3 }, [C.rib, C.ribLit, C.ribDark, C.ribEdge]);
    }
    ctx.clearRect(0, 0, THROAT - 22, FOOT + 4);
    for (const x of boundIn(stage)) niche(b, x);
    for (const x of mouthsIn(stage)) mouth(b, x);
    for (const x of gratesIn(stage)) grate(b, x);
    wallChains(b, stage);
    for (const x of splitsIn(stage)) split(b, x);
    // Loose stone at its foot.
    for (let x = 0; x < width; x += 5 + rng.int(16)) {
      const w = 3 + rng.int(8);
      rect(x, FOOT - 1 - rng.int(3), w, 5, rng.chance(0.5) ? C.wallDark : C.ribDark);
    }
  });

/** A hollow the shape of whoever was in it, with the two rings that hold them. */
export function niche({ poly, rect }: Brush, x: number): void {
  poly([[x - 26, FOOT - 6], [x - 30, FOOT - 46], [x - 22, FOOT - 78], [x, FOOT - 90], [x + 22, FOOT - 78], [x + 30, FOOT - 46], [x + 26, FOOT - 6], [x, FOOT - 1]], C.wallDark);
  poly([[x - 21, FOOT - 8], [x - 24, FOOT - 46], [x - 17, FOOT - 74], [x, FOOT - 84], [x + 17, FOOT - 74], [x + 24, FOOT - 46], [x + 21, FOOT - 8], [x, FOOT - 3]], C.black);
  for (const side of [-1, 1]) {
    const at = x + side * 27;
    rect(at - 5, FOOT - 90, 10, 11, C.ironDark);
    rect(at - 4, FOOT - 89, 8, 8, C.iron);
    rect(at - 4, FOOT - 89, 8, 1, C.ironLit);
  }
}

/** Torn open from the floor up, and warm a long way in. The chains that ran across it are broken. */
function split({ poly, rect, ctx }: Brush, x: number): void {
  poly([[x - 24, FOOT + 4], [x - 21, FOOT - 24], [x - 25, FOOT - 46], [x - 12, FOOT - 70], [x - 4, FOOT - 98], [x + 6, FOOT - 74], [x + 19, FOOT - 52], [x + 17, FOOT - 26], [x + 25, FOOT + 4]], C.wallDark);
  poly([[x - 17, FOOT + 4], [x - 15, FOOT - 24], [x - 18, FOOT - 44], [x - 8, FOOT - 64], [x - 3, FOOT - 86], [x + 3, FOOT - 68], [x + 13, FOOT - 48], [x + 11, FOOT - 24], [x + 17, FOOT + 4]], C.black);
  for (const [a, c] of [[[x - 25, FOOT - 46], [x - 12, FOOT - 70]], [[x - 12, FOOT - 70], [x - 4, FOOT - 98]], [[x - 24, FOOT + 2], [x - 21, FOOT - 24]]] as const) drawLine(ctx, [...a], [...c], C.wallEdge);
  // The fire of what is behind it, on one edge.
  drawLine(ctx, [x + 10, FOOT - 24], [x + 12, FOOT - 46], C.emberDim);
  drawLine(ctx, [x + 12, FOOT - 46], [x + 3, FOOT - 66], C.emberDim);
  drawLine(ctx, [x + 15, FOOT + 1], [x + 10, FOOT - 24], C.ember);
  for (const [side, up] of [[-1, 66], [1, 60]] as const) {
    rect(x + side * 33 - 4, FOOT - up - 4, 9, 9, C.ironDark);
    rect(x + side * 33 - 3, FOOT - up - 3, 7, 6, C.iron);
    hangChain(ctx, [x + side * 33, FOOT - up], [x + side * 27, FOOT - 22], 0, 1);
  }
}

/** Half open, with a lip of iron: what comes out of it is drawn as it happens. */
export const MOUTH = { width: 58, top: 88, foot: 26 };
function mouth({ poly, rect }: Brush, x: number): void {
  const { width, top, foot } = MOUTH;
  const w = width / 2;
  poly([[x - w - 9, FOOT - foot + 8], [x - w - 13, FOOT - 60], [x - w + 4, FOOT - top - 11], [x + w - 4, FOOT - top - 11], [x + w + 13, FOOT - 60], [x + w + 9, FOOT - foot + 8]], C.rib);
  poly([[x - w, FOOT - foot], [x - w - 4, FOOT - 60], [x - w + 9, FOOT - top], [x + w - 9, FOOT - top], [x + w + 4, FOOT - 60], [x + w, FOOT - foot]], C.black);
  // Teeth of stone, above and below.
  for (let i = 0; i < 4; i++) {
    const at = x - w + 10 + i * 13;
    poly([[at - 6, FOOT - top - 1], [at + 6, FOOT - top - 1], [at, FOOT - top + 15]], C.ribLit);
    poly([[at - 6, FOOT - foot + 1], [at + 6, FOOT - foot + 1], [at, FOOT - foot - 11]], C.rib);
  }
  rect(x - w + 4, FOOT - top - 11, width - 8, 2, C.ribEdge);
}

/** An iron grate over the furnace. The fire behind it is drawn as it burns. */
export const GRATE = { half: 20, top: 58, foot: 12 };
function grate({ poly, rect }: Brush, x: number): void {
  const { half, top, foot } = GRATE;
  poly([[x - half - 6, FOOT - foot + 4], [x - half - 6, FOOT - top + 8], [x - 10, FOOT - top - 8], [x + 10, FOOT - top - 8], [x + half + 6, FOOT - top + 8], [x + half + 6, FOOT - foot + 4]], C.iron);
  poly([[x - half, FOOT - foot], [x - half, FOOT - top + 10], [x - 8, FOOT - top], [x + 8, FOOT - top], [x + half, FOOT - top + 10], [x + half, FOOT - foot]], '#0a1024');
  rect(x - half - 5, FOOT - top + 8, 1, top - foot - 6, C.ironLit);
}
export const gratesIn = (stage: StageDef): number[] => {
  const all: number[] = [];
  const taken = [...mouthsIn(stage), ...boundIn(stage), ...splitsIn(stage), ...stage.signs.map((s) => s.x)];
  for (let x = partOf(stage, 'furnace') + 90; x < partOf(stage, 'vein'); x += 190) if (!taken.some((at) => Math.abs(at - x) < 84)) all.push(x);
  return all;
};

/** Black chains along every wall, from ring to ring, and more of them the nearer the heart. */
function wallChains({ ctx, rect, rng }: Brush, stage: StageDef): void {
  const chamber = stage.length - VIEW.width;
  const free = (x: number) => ![...boundIn(stage), ...mouthsIn(stage), ...splitsIn(stage)].some((at) => Math.abs(at - x) < 48);
  const lines = [[84, 0], [60, 2160], [106, 4240], [40, 6420]] as const;
  for (const [up, from] of lines) {
    for (let x = Math.max(300, from); x < chamber - 40; ) {
      const to = x + 80 + rng.int(60);
      const [y0, y1] = [FOOT - up - rng.int(8), FOOT - up - rng.int(8)];
      if (free(x) && free(to) && free((x + to) / 2)) hangChain(ctx, [x, y0], [to, y1], 12 + rng.int(12), up === 84 ? 2 : 1);
      for (const [at, y] of [[x, y0], [to, y1]]) if (free(at)) {
        rect(at - 4, y - 4, 9, 9, C.ironDark);
        rect(at - 3, y - 3, 7, 6, C.iron);
        rect(at - 3, y - 3, 7, 1, C.ironLit);
      }
      x = to;
    }
  }
}
