import { OAK } from '../../../data/stages/thornwood';
import { ROAD, VIEW } from '../../../data/tuning';
import type { StageDef } from '../../../data/types';
import type { Rng } from '../../../core/rng';
import { dithered, drawLine, type Vec } from '../../pixels';
import { NEAR_Y } from '../../view';
import { brushOn, canvasOf, haze, onSheet, rim, sheet, type Brush, type Sheet } from '../sheet';
import { T } from './colours';

export const FAR = NEAR_Y - ROAD.depth;

/** A lamp of rot: where it is on its strip, and on the picture. */
export interface Lamp {
  x: number;
  y: number;
  speed: number;
  size: number;
}

/** No sky: only a light behind the trees, as if the mist itself were rotting. */
export function paintSky(): Sheet {
  const ctx = canvasOf(VIEW.width, FAR + 8);
  const { rect } = brushOn(ctx, 3);
  for (let y = 0; y < ctx.canvas.height; y++) {
    for (let x = 0; x < VIEW.width; x++) {
      const at = Math.min(T.sky.length - 1.001, (Math.min(1, y / 176) ** 1.15 * 0.96 + Math.sin(x / 83 + y / 60) * 0.05) * (T.sky.length - 1));
      const step = Math.max(0, Math.floor(at));
      rect(x, y, 1, 1, T.sky[step + (dithered(x, y, at - step) ? 1 : 0)]);
    }
  }
  return { canvas: ctx.canvas, y: 0, speed: 0 };
}

interface Trunk {
  x: number;
  foot: number;
  wide: number;
  lean: number;
  colour: string;
}
/** From its roots up out of the picture, a little crooked, wider where it goes into the ground. */
function trunk({ poly }: Brush, { x, foot, wide, lean, colour }: Trunk, rng: Rng): (y: number) => number {
  const bend = (rng.float() - 0.5) * wide * 0.9;
  const at = (y: number) => {
    const t = 1 - y / foot;
    return x + lean * t + Math.sin(t * 3.4) * bend;
  };
  const half = (y: number) => {
    const low = Math.max(0, 1 - (foot - y) / 24);
    return (wide / 2) * (1 - 0.22 * (1 - y / foot)) + wide * 0.55 * low * low;
  };
  const ys = Array.from({ length: 13 }, (_, i) => (foot * i) / 12);
  poly([...ys.map((y): Vec => [at(y) - half(y), y]), ...ys.toReversed().map((y): Vec => [at(y) + half(y), y])], colour);
  return at;
}

/** A bare bough, and what forks from it. */
function bough({ ctx, rng }: Brush, x: number, y: number, side: 1 | -1, long: number, thick: number, colour: string): Vec {
  let at: Vec = [x, y];
  let rise = -0.1 - rng.float() * 0.5;
  for (let i = 0; i < 4; i++) {
    const next: Vec = [at[0] + (side * long) / 4, at[1] + (rise * long) / 4];
    drawLine(ctx, at, next, colour, Math.max(1, Math.round(thick * (1 - i * 0.22))));
    if (i > 0) drawLine(ctx, next, [next[0] + side * long * 0.14, next[1] + (rng.chance(0.5) ? -1 : 1) * long * 0.2], colour, 1);
    // They droop at the ends, all of them.
    rise += 0.3 + rng.float() * 0.2;
    at = next;
  }
  return at;
}

/** Shelves of fungus up a trunk, that light themselves. */
function shelves({ rect, rng }: Brush, lamps: Lamp[], x: number, y: number, side: 1 | -1, many: number, speed: number, top: number): void {
  for (let i = 0; i < many; i++) {
    const [wide, up] = [6 + rng.int(6), y - i * (6 + rng.int(3))];
    const left = side > 0 ? x - 1 : x - wide + 1;
    rect(left, up, wide, 2, T.cap);
    rect(left + 1, up - 1, wide - 2, 1, T.lampHot);
    rect(left + 1, up + 2, wide - 2, 1, T.lamp);
    rect(left + 2, up + 3, Math.max(1, wide - 5), 1, T.lampDim);
  }
  lamps.push({ x: x + side * 4, y: top + y - many * 3, speed, size: 0.5 + many * 0.13 });
}

/** And one that hangs from a bough on a stalk, as large as a head. */
function lamp({ rect, ctx }: Brush, lamps: Lamp[], x: number, y: number, drop: number, speed: number, top: number): void {
  drawLine(ctx, [x, y], [x, y + drop], T.near, 1);
  const at = y + drop;
  for (const [dy, half, colour] of [[0, 2, T.cap], [1, 4, T.cap], [2, 5, T.cap], [3, 5, T.lampDim], [4, 5, T.lamp], [5, 4, T.lampHot], [6, 4, T.lampHot], [7, 3, T.lamp], [8, 2, T.lampDim]] as const) rect(x - half, at + dy, half * 2 + 1, 1, colour);
  for (const dx of [-3, 0, 2]) rect(x + dx, at + 9, 1, 2 + ((dx + 3) % 3), T.lampDim);
  lamps.push({ x, y: top + at + 5, speed, size: 1 });
}

/** Whether a place on a strip is in front of the Old Oak: nothing stands before him. */
const isClearing = (x: number, speed: number, by = 250): boolean => Math.abs(x - onSheet(OAK + VIEW.width / 2, speed)) < by;

export const paintFarTrees = (length: number): Sheet =>
  sheet({ length, speed: 0.1, y: 0, height: FAR, seed: 12 }, (b, width) => {
    for (let x = 4; x < width; x += 9 + b.rng.int(17)) trunk(b, { x, foot: 172 + b.rng.int(14), wide: 3 + b.rng.int(6), lean: b.rng.int(9) - 4, colour: b.rng.chance(0.5) ? T.far : T.farDark }, b.rng);
    haze(b, 70, FAR, T.mist, 0.72);
  });

export function paintMidTrees(length: number): { sheet: Sheet; lamps: Lamp[] } {
  const lamps: Lamp[] = [];
  const speed = 0.3;
  const painted = sheet({ length, speed, y: 0, height: FAR, seed: 31 }, (b, width) => {
    const { rng } = b;
    const later: Array<() => void> = [];
    for (let x = 14; x < width; x += 30 + rng.int(44)) {
      if (isClearing(x, speed, 210)) continue;
      const wide = 8 + rng.int(8);
      const at = trunk(b, { x, foot: 182 + rng.int(8), wide, lean: rng.int(15) - 7, colour: T.mid }, rng);
      if (rng.chance(0.7)) bough(b, at(50 + rng.int(40)), 50 + rng.int(40), rng.chance(0.5) ? 1 : -1, 20 + rng.int(26), 3, T.mid);
      if (rng.chance(0.16)) later.push(() => shelves(b, lamps, at(130) + wide * 0.4, 132 + rng.int(20), 1, 2, speed, 0));
    }
    rim(b, T.rimFar, 0.3);
    haze(b, 104, FAR, T.mist, 0.6);
    for (const each of later) each();
  });
  return { sheet: painted, lamps };
}

export function paintNearTrees(length: number): { sheet: Sheet; lamps: Lamp[] } {
  const lamps: Lamp[] = [];
  const speed = 0.62;
  const painted = sheet({ length, speed, y: 0, height: FAR + 2, seed: 47 }, (b, width) => {
    const { rng, rect } = b;
    const later: Array<() => void> = [];
    for (let x = 40; x < width; x += 92 + rng.int(86)) {
      if (isClearing(x, speed)) continue;
      const wide = 17 + rng.int(14);
      const at = trunk(b, { x, foot: FAR, wide, lean: rng.int(25) - 12, colour: T.near }, rng);
      for (let i = 0; i < 26; i++) {
        const y = 20 + rng.int(150);
        rect(at(y) - wide * 0.34 + rng.int(wide * 0.6), y, 1, 4 + rng.int(9), T.nearLit);
      }
      const side = rng.chance(0.5) ? 1 : -1;
      const from = 34 + rng.int(34);
      const end = bough(b, at(from) + side * wide * 0.3, from, side, 40 + rng.int(30), 5, T.near);
      const what = rng.int(4);
      if (what < 2) later.push(() => lamp(b, lamps, Math.round(end[0]), Math.round(end[1]), 10 + rng.int(26), speed, 0));
      else if (what === 2) later.push(() => shelves(b, lamps, Math.round(at(120) + side * wide * 0.42), 118 + rng.int(26), side as 1 | -1, 3 + rng.int(2), speed, 0));
    }
    // Leaves shut it in from above, in rags, with moss that hangs from them.
    for (let x = 0; x < width; x++) {
      const open = isClearing(x, speed, 170) ? 0.45 : 1;
      const deep = (15 + Math.sin(x / 23) * 6 + Math.sin(x / 7.3) * 3 + Math.sin(x / 61 + 2) * 8) * open;
      rect(x, 0, 1, Math.max(3, Math.round(deep)), T.leaf);
      if (rng.chance(0.1)) rect(x, 0, 1, Math.round(deep + 5 + rng.int(20) * open), T.leaf);
      if (rng.chance(0.3)) rect(x, Math.round(deep * rng.float()), 2, 1, T.leafLit);
    }
    rim(b, T.rim, 0.22);
    for (const each of later) each();
  });
  return { sheet: painted, lamps };
}

/** Earth under old leaves, with roots across it. Quiet, for the fighters to show on. */
function paintGround(b: Brush, width: number): void {
  const { rect, ctx, rng } = b;
  const at = (z: number) => 14 + z;
  rect(0, 10, width, 270 - FAR, T.verge);
  // One dot of the pattern is as good as another a little further on, so it is painted once and laid down again and again.
  const tile = 240;
  for (let y = at(0) - 1; y < at(ROAD.depth) + 3; y++) {
    const light = 1 - ((y - at(0)) / ROAD.depth) * 1.7;
    for (let x = 0; x < tile; x++) rect(x, y, 1, 1, light > 0 ? (dithered(x, y, light * 0.6) ? T.roadLit : T.road) : dithered(x, y, -light) ? T.roadDark : T.road);
  }
  for (let x = tile; x < width; x += tile) ctx.drawImage(ctx.canvas, 0, at(0) - 1, Math.min(tile, width - x), ROAD.depth + 4, x, at(0) - 1, Math.min(tile, width - x), ROAD.depth + 4);
  // Roots that come in from the far side and go under again.
  for (let x = 40; x < width; x += 90 + rng.int(150)) {
    let [px, pz] = [x, -2];
    const way = rng.chance(0.5) ? 1 : -1;
    const long = 3 + rng.int(4);
    for (let i = 0; i < long; i++) {
      const [nx, nz] = [px + way * (8 + rng.int(14)), pz + 4 + rng.int(7)];
      const thick = Math.max(1, 4 - Math.floor((i * 4) / long));
      drawLine(ctx, [px, at(pz) + 1], [nx, at(nz) + 1], T.roadDark, thick + 1);
      drawLine(ctx, [px, at(pz)], [nx, at(nz)], T.root, thick);
      drawLine(ctx, [px, at(pz) - Math.floor(thick / 2)], [nx, at(nz) - Math.floor(thick / 2)], T.rootLit, 1);
      [px, pz] = [nx, nz];
    }
  }
  for (let i = 0; i < width / 5; i++) {
    const [x, z] = [rng.int(width), rng.int(ROAD.depth)];
    rect(x, at(z), 2 + rng.int(2), 1, rng.pick(T.litter));
    if (rng.chance(0.3)) rect(x + 1, at(z) - 1, 1, 1, rng.pick(T.litter));
  }
  // Small bones, trodden in.
  for (let i = 0; i < width / 150; i++) {
    const [x, z, long] = [rng.int(width), 6 + rng.int(52), 4 + rng.int(6)];
    rect(x, at(z), long, 1, T.boneDim);
    rect(x - 1, at(z) - 1, 2, 2, T.boneDim);
  }
  for (let x = 0; x < width; x += 3) {
    rect(x, at(0) - 2, 3, 1 + rng.int(4), T.verge);
    rect(x, at(ROAD.depth) + 3 - rng.int(4), 3, 5, T.verge);
  }
}
export const paintRoad = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1, y: FAR - 14, height: 270 - FAR + 14, seed: 19 }, (b, width) => {
    paintGround(b, width);
    // Pale caps across the road to where one can leave it, the only ones that grow in a line.
    for (const { way } of stage.sides ?? []) for (const [dx, z] of [[34, 40], [25, 30], [18, 21], [10, 13], [5, 5]]) {
      b.rect(way.x + dx, 14 + z, 1, 2, T.boneDim);
      b.rect(way.x + dx - 1, 13 + z, 3, 1, T.cap);
      b.rect(way.x + dx, 12 + z, 1, 1, T.lampHot);
    }
  });

/** Roots as thick as a man that stand up out of the verge and go down again. */
function arch({ ctx }: Brush, x: number, foot: number, wide: number, high: number): void {
  const line = Array.from({ length: 13 }, (_, i): Vec => [x - wide / 2 + (wide * i) / 12, foot - Math.sin((i / 12) * Math.PI) ** 0.7 * high]);
  for (let i = 0; i < 12; i++) drawLine(ctx, line[i], line[i + 1], T.near, 6 - Math.round(Math.abs(i - 5.5) * 0.3));
}

/** Somebody large lay down here once, and the wood grew through them. */
function ribs({ ctx, rng }: Brush, x: number, foot: number): void {
  for (let i = 0; i < 5; i++) {
    const [rx, high] = [x + i * 7, 17 - Math.abs(i - 2) * 3 + rng.int(3)];
    const line: Vec[] = [[rx, foot], [rx - 3, foot - high * 0.6], [rx + 1, foot - high], [rx + 5, foot - high * 0.9]];
    for (let k = 0; k < 3; k++) drawLine(ctx, line[k], line[k + 1], k < 2 ? T.boneDim : T.bone, k < 2 ? 2 : 1);
  }
}

/** What they fought with: a spear that still stands, a shield, a blade in a trunk. */
function arms({ rect, ctx, rng }: Brush, x: number, foot: number): void {
  const lean = rng.int(15) - 7;
  drawLine(ctx, [x, foot], [x + lean, foot - 48], T.iron, 2);
  drawLine(ctx, [x + lean, foot - 48], [x + lean * 1.2, foot - 57], T.ironLit, 2);
  rect(x + lean - 2, foot - 49, 5, 2, T.rust);
  if (rng.chance(0.6)) {
    const [sx, r] = [x + 13, 8];
    for (let y = -r; y <= r; y++) {
      const half = Math.round(Math.sqrt(r * r - y * y));
      rect(sx - half, foot - 7 + y, half * 2, 1, Math.abs(y) === r || y === 0 ? T.ironLit : T.iron);
    }
    rect(sx - 2, foot - 9, 4, 4, T.rust);
  }
}

function brambles({ ctx, rect, rng }: Brush, x: number, foot: number, wide: number): void {
  for (let i = 0; i < wide / 7; i++) {
    const [bx, high, long] = [x + rng.int(wide), 8 + rng.int(14), 14 + rng.int(16)];
    const line = Array.from({ length: 7 }, (_, k): Vec => [bx + (long * k) / 6, foot - Math.sin((k / 6) * Math.PI) * high]);
    for (let k = 0; k < 6; k++) {
      drawLine(ctx, line[k], line[k + 1], T.thorn, 2);
      rect(line[k][0], line[k][1] - 2, 1, 2, T.thorn);
    }
  }
}

/** Two trunks that lean together, and between them nothing: no light, and no far side. A few pale caps lead there, and that is all that is said. */
function gap(b: Brush, x: number, foot: number, half: number): void {
  const { rect, poly, rng } = b;
  poly([[x - half - 3, foot + 3], [x - half + 3, foot - 60], [x - 4, foot - 78], [x + 6, foot - 78], [x + half - 2, foot - 58], [x + half + 4, foot + 3]], T.dark);
  for (const side of [-1, 1] as const) {
    const out = (by: number) => x + side * (half + by);
    // Both broke off long ago, and lean on each other.
    const top = side > 0 ? 112 : 98;
    poly([[out(-2), foot + 3], [out(-5), foot - 36], [out(-12), foot - 66], [out(-24), foot - top + 8], [out(-21), foot - top], [out(-16), foot - top + 9], [out(-9), foot - top + 4], [out(1), foot - 70], [out(6), foot - 34], [out(17), foot + 3]], T.near);
    for (let i = 0; i < 9; i++) {
      const up = 10 + rng.int(56);
      rect(out(-1 - up / 12 + rng.int(5)), foot - up - 6, 1, 4 + rng.int(6), T.nearLit);
    }
  }
  for (const [dx, up, size] of [[-half + 2, 1, 2], [half - 5, 2, 3], [-3, 0, 2]] as const) {
    rect(x + dx, foot - up - size, 1, size, T.boneDim);
    rect(x + dx - 1, foot - up - size - 1, 3, 1, T.cap);
  }
}

/** What stands along the far side of the road. */
export function paintRoadside(stage: StageDef): { sheet: Sheet; lamps: Lamp[] } {
  const lamps: Lamp[] = [];
  const [top, foot] = [FAR - 118, 116];
  const painted = sheet({ length: stage.length, speed: 1, y: top, height: 124, seed: 23 }, (b) => {
    const { rng, rect } = b;
    const ways = (stage.sides ?? []).map((s) => s.way);
    const taken = [...stage.signs.map((s) => [s.x, 84]), ...stage.beacons.map((s) => [s.x, 60]), ...ways.map((w) => [w.x, 70])];
    const free = (x: number) => x < OAK - 20 && taken.every(([t, by]) => Math.abs(t - x) > by);
    const later: Array<() => void> = [];
    const field = stage.parts.find((p) => p.id === 'field')!.from - 200;
    for (let x = 110; x < stage.length; x += 66 + rng.int(84)) {
      const on = rng.float();
      if (!free(x)) continue;
      const old = x > field && x < OAK;
      if (on < (old ? 0.3 : 0.12)) ribs(b, x, foot + 2);
      else if (on < (old ? 0.7 : 0.26)) arms(b, x, foot + 2);
      else if (on < 0.5 || (old && on < 0.8)) arch(b, x, foot + 3, 44 + rng.int(40), 14 + rng.int(16));
      else if (on < 0.72) brambles(b, x - 20, foot + 2, 50 + rng.int(30));
      else {
        // A dead sapling with a lamp on it.
        const side = rng.chance(0.5) ? 1 : -1;
        drawLine(b.ctx, [x, foot + 3], [x - side * 3, foot - 50], T.near, 4);
        const end = bough(b, x - side * 3, foot - 50, side, 26, 3, T.near);
        later.push(() => lamp(b, lamps, Math.round(end[0]), Math.round(end[1]), 5, 1, top));
      }
    }
    for (let x = 0; x < stage.length; x += 5 + rng.int(12)) {
      const up = 3 + rng.int(7);
      for (let i = 0; i < 3; i++) rect(x + i * 2, foot + 3 - up + i, 1, up, T.near);
    }
    rim(b, T.rim, 0.5);
    for (const { x, half } of ways) gap(b, x, foot, half);
    for (const each of later) each();
  });
  return { sheet: painted, lamps };
}

/** Nearer than the fighters: ferns and roots, no higher than a shin. */
export const paintFront = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1.4, y: 234, height: 36, seed: 12 }, (b, width) => {
    const { rect, ctx, rng } = b;
    for (let x = 0; x < width; x += 3) rect(x, 32 + rng.int(3), 3, 6, T.front);
    for (let x = 30; x < width; x += 90 + rng.int(180)) {
      if (rng.chance(0.5)) for (let i = 0; i < 7; i++) {
        const long = 12 + rng.int(9);
        const way = (i - 3) * 0.32;
        for (let k = 0; k < long; k++) rect(x + Math.sin(way) * k * 1.4, 36 - k + (k * k * Math.abs(way)) / 26, k % 3 ? 1 : 3, 1, T.front);
      } else arch({ ...b, ctx }, x, 38, 40 + rng.int(20), 9 + rng.int(5));
    }
    rim(b, '#263320', 0.5);
  });

/** A bank of mist, to be drawn twice side by side as it drifts: its two ends fit. */
export const paintMist = (seed: number, height: number, thick: number): Sheet =>
  sheet({ length: 480 + 480, speed: 1, y: 0, height, seed }, ({ rect, rng }, width) => {
    const waves = [1, 2, 3, 5].map((n) => ({ turn: (n * 2 * Math.PI) / width, from: rng.float() * 7 }));
    for (let x = 0; x < width; x++) {
      const much = 0.5 + waves.reduce((sum, w, i) => sum + Math.sin(x * w.turn + w.from) / (i + 2), 0) * 0.5;
      for (let y = 0; y < height; y++) if (dithered(x, y, thick * much * Math.sin(((y + 0.5) / height) * Math.PI))) rect(x, y, 1, 1, T.mist);
    }
  });

/** The hollow: a ring of trunks so close that there is only the one way out, on the left, and a little daylight on the stand. One screen, whole. */
export function paintHollow(stand: { x: number; z: number }): { canvas: HTMLCanvasElement; lamps: Lamp[] } {
  const ctx = canvasOf(VIEW.width, VIEW.height);
  const b = brushOn(ctx, 77);
  const { rng, rect } = b;
  const lamps: Lamp[] = [];
  rect(0, 0, VIEW.width, VIEW.height, T.verge);
  for (let y = 0; y < FAR; y++) for (let x = 0; x < VIEW.width; x++) {
    const near = Math.max(0, 1 - Math.hypot((x - stand.x) / 150, (y - 120) / 190));
    const at = Math.min(T.sky.length - 1.001, (0.12 + 0.62 * near) * (T.sky.length - 1));
    const step = Math.floor(at);
    rect(x, y, 1, 1, T.sky[step + (dithered(x, y, at - step) ? 1 : 0)]);
  }
  for (let x = 2; x < VIEW.width; x += 12 + rng.int(12)) trunk(b, { x, foot: 186, wide: 6 + rng.int(7), lean: rng.int(9) - 4, colour: T.mid }, rng);
  for (let x = -6; x < VIEW.width + 20; x += 30 + rng.int(16)) {
    const open = Math.abs(x - stand.x) < 34;
    if (open) continue;
    const at = trunk(b, { x, foot: FAR + 2, wide: 24 + rng.int(12), lean: rng.int(17) - 8, colour: T.near }, rng);
    for (let i = 0; i < 14; i++) rect(at(100) - 8 + rng.int(16), 24 + rng.int(150), 1, 5 + rng.int(9), T.nearLit);
    if (rng.chance(0.3)) shelves(b, lamps, Math.round(at(120)), 116 + rng.int(30), rng.chance(0.5) ? 1 : -1, 3, 0, 0);
  }
  for (let x = 0; x < VIEW.width; x++) {
    const open = Math.min(1, Math.abs(x - stand.x) / 60);
    rect(x, 0, 1, Math.round((26 + Math.sin(x / 19) * 7 + Math.sin(x / 6.1) * 3) * (0.25 + 0.75 * open)), T.leaf);
  }
  const floor = canvasOf(VIEW.width, VIEW.height - FAR + 14);
  paintGround(brushOn(floor, 91), VIEW.width);
  ctx.drawImage(floor.canvas, 0, FAR - 14);
  // Many came for what is here.
  for (const [x, what] of [[60, 0], [140, 1], [232, 0], [300, 1], [456, 1]] as const) (what ? arms : ribs)(b, x, FAR + 2);
  // The way out is where the light of the road comes in.
  for (let y = 40; y < FAR + 40; y++) for (let x = 0; x < 30; x++) if (dithered(x, y, 0.55 * (1 - x / 30) * Math.min(1, (y - 40) / 60))) rect(x, y, 1, 1, T.mist);
  return { canvas: ctx.canvas, lamps };
}
