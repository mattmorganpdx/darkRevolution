import { ROAD } from '../../../data/tuning';
import type { StageDef } from '../../../data/types';
import { dithered, drawLine } from '../../pixels';
import { NEAR_Y } from '../../view';
import { haze, onSheet, rim, sheet, type Brush, type Sheet } from '../sheet';
import { M } from './colours';

const FAR = NEAR_Y - ROAD.depth;

/** A lantern, or a light in a door: where it is on its strip, and on the picture. */
export interface Light {
  x: number;
  y: number;
  speed: number;
  size: number;
}

const partOf = (stage: StageDef, id: string) => stage.parts.find((p) => p.id === id)!.from;

function thorn({ ctx, rng }: Brush, x: number, foot: number, high: number, colour: string): void {
  // Bent by the wind, all the same way.
  const lean = high * 0.5;
  drawLine(ctx, [x, foot], [x + lean * 0.3, foot - high * 0.55], colour, 3);
  drawLine(ctx, [x + lean * 0.3, foot - high * 0.55], [x + lean, foot - high], colour, 2);
  for (let i = 0; i < 6; i++) {
    const up = 0.45 + i * 0.09;
    const [bx, by] = [x + lean * (up * 1.1 - 0.15), foot - high * up];
    const long = 7 + rng.int(high * 0.35);
    drawLine(ctx, [bx, by], [bx + long, by - 3 - rng.int(5)], colour);
    drawLine(ctx, [bx + long * 0.6, by - 3], [bx + long * 0.9, by - 8 - rng.int(4)], colour);
  }
}

/** A standing stone, rough and leaning. */
function menhir({ poly, rect, rng }: Brush, x: number, foot: number, wide: number, high: number, lean: number, [mid, lit, dark]: readonly [string, string, string]): void {
  const top = foot - high;
  poly([[x - wide / 2 - 1, foot], [x - wide / 2 + lean * 0.6, top + high * 0.3], [x - wide * 0.3 + lean, top], [x + wide * 0.25 + lean, top + 3], [x + wide / 2 + lean * 0.6, top + high * 0.35], [x + wide / 2 + 2, foot]], mid);
  poly([[x + wide * 0.1 + lean, top + 4], [x + wide * 0.25 + lean, top + 3], [x + wide / 2 + lean * 0.6, top + high * 0.35], [x + wide / 2 + 2, foot], [x + wide * 0.2, foot]], dark);
  for (let i = 0; i < 4; i++) rect(x - wide * 0.3 + rng.int(wide * 0.5), top + 8 + rng.int(high - 14), 2 + rng.int(4), 1, i % 2 ? lit : dark);
}

/** A barrow: a long mound, with a door of three stones. In some a light has been left. */
function barrow({ rect, poly, rng }: Brush, x: number, foot: number, wide: number, high: number): void {
  const half = wide / 2;
  poly(Array.from({ length: 15 }, (_, i): [number, number] => [x - half + (wide * i) / 14, foot - high * Math.sin((i / 14) * Math.PI) ** 0.62]), M.mound);
  for (let i = 0; i < wide / 5; i++) {
    const at = rng.int(wide - 20) + 10;
    const up = high * Math.sin((at / wide) * Math.PI) ** 0.62;
    rect(x - half + at, foot - up * (0.35 + rng.float() * 0.6), 4 + rng.int(8), 1, M.moundLit);
  }
}

/** Painted once the mist is, so that it stands out of it. */
function barrowDoor({ rect, poly }: Brush, lights: Light[], speed: number, top: number, x: number, foot: number, high: number, lit: boolean): void {
  const [dw, dh] = [17, Math.min(34, high * 0.62)];
  rect(x - dw + 6, foot - dh, dw * 2 - 12, dh, M.door);
  if (lit) {
    rect(x - 4, foot - 9, 8, 9, M.lanternDim);
    rect(x - 2, foot - 7, 4, 6, M.lantern);
    lights.push({ x, y: top + foot - 6, speed, size: 0.8 });
  }
  for (const side of [-1, 1]) {
    rect(x + side * (dw - 3) - 4, foot - dh - 1, 8, dh + 1, M.stoneDark);
    rect(x + side * (dw - 3) - 4, foot - dh - 1, 2, dh + 1, M.stone);
  }
  poly([[x - dw - 3, foot - dh], [x - dw - 1, foot - dh - 8], [x + dw + 2, foot - dh - 9], [x + dw + 3, foot - dh]], M.stoneDark);
  rect(x - dw - 1, foot - dh - 8, dw * 2 + 2, 2, M.stone);
}

const MOOR = { speed: 0.55, y: 74, height: 126 };

/** The moor behind the road: mounds, thorn trees, stones that lead nowhere. */
export function paintMoor(stage: StageDef): { sheet: Sheet; lights: Light[] } {
  const { speed, y } = MOOR;
  const lights: Light[] = [];
  const on = (id: string) => onSheet(partOf(stage, id), speed);
  const painted = sheet({ length: stage.length, ...MOOR, seed: 71 }, (b, width) => {
    const { rect, rng } = b;
    const foot = 118;
    for (let x = 0; x < width; x++) {
      const up = Math.round(74 + Math.sin(x / 71) * 4 + Math.sin(x / 29 + 2) * 2);
      rect(x, up, 1, 126 - up, M.moor);
    }
    for (let i = 0; i < width / 3; i++) rect(rng.int(width), 82 + rng.int(40), 6 + rng.int(20), 1, M.moorLit);
    const doors: Array<() => void> = [];
    const [barrows, high, ring] = [on('barrows') - 60, on('high-moor') + 120, on('ring-road')];
    for (let x = 30; x < width; ) {
      const among = x > barrows && x < high;
      if (among || (x < ring && rng.chance(0.24))) {
        const wide = among ? 130 + rng.int(50) : 100 + rng.int(40);
        const [middle, up, lit] = [x + wide / 2, among ? 52 + rng.int(16) : 38 + rng.int(12), rng.chance(among ? 0.6 : 0.3)];
        barrow(b, middle, foot, wide, up);
        doors.push(() => barrowDoor(b, lights, speed, y, middle, foot, up, lit));
        x += wide + 6 + rng.int(30);
      } else {
        const what = rng.int(3);
        if (what === 0) thorn(b, x, foot, 40 + rng.int(34), M.black);
        else for (let i = 0; i < what + 1; i++) menhir(b, x + i * 22, foot - 4 - (i % 2) * 5, 9 + rng.int(4), 26 + rng.int(26), rng.int(7) - 3, [M.moorLit, M.stone, M.moor]);
        x += 60 + rng.int(70);
      }
    }
    rim(b, M.rimFar, 0.75);
    haze(b, 62, 126, M.mist, 0.66);
    for (const door of doors) door();
  });
  return { sheet: painted, lights };
}

function tuft({ rect, rng }: Brush, x: number, foot: number, high: number, colour: string): void {
  for (let i = 0; i < 6; i++) {
    const up = 2 + rng.int(high);
    rect(x + i * 2, foot - up, 1, up, colour);
    if (up > 4) rect(x + i * 2 + 1, foot - up, 1, 2, colour);
  }
}

/** Trodden peat with old slabs let into it. Quiet, for the fighters to show on. */
export const paintRoad = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1, y: FAR - 14, height: 270 - FAR + 14, seed: 19 }, (b, width) => {
    const { rect, ctx, rng } = b;
    const at = (z: number) => 14 + z;
    rect(0, 10, width, 270 - FAR, M.verge);
    // One dot of the pattern is as good as another a little further on, so it is painted once and laid down again and again.
    const tile = 240;
    for (let y = at(0) - 1; y < at(ROAD.depth) + 3; y++) {
      const light = 1 - ((y - at(0)) / ROAD.depth) * 1.7;
      for (let x = 0; x < tile; x++) rect(x, y, 1, 1, light > 0 ? (dithered(x, y, light * 0.65) ? M.roadLit : M.road) : dithered(x, y, -light) ? M.roadDark : M.road);
    }
    for (let x = tile; x < width; x += tile) ctx.drawImage(ctx.canvas, 0, at(0) - 1, tile, ROAD.depth + 4, x, at(0) - 1, tile, ROAD.depth + 4);
    // The slabs keep to the middle, and more of them are left the nearer the ring is.
    const ring = partOf(stage, 'ring-road');
    for (let x = 10; x < width; x += 30 + rng.int(26)) {
      if (!rng.chance(x > ring ? 0.95 : 0.55)) continue;
      const [z, wide, deep] = [16 + rng.int(30), 16 + rng.int(18), 5 + rng.int(4)];
      rect(x, at(z), wide, deep, M.slab);
      rect(x + 1, at(z), wide - 3, 1, M.slabLit);
      rect(x, at(z) + deep, wide + 1, 1, M.roadDark);
      rect(x + wide, at(z) + 1, 1, deep, M.roadDark);
      if (rng.chance(0.4)) drawLine(ctx, [x + wide * 0.4, at(z) + 1], [x + wide * 0.55, at(z) + deep - 1], M.roadDark);
    }
    // Puddles that hold the sky.
    for (let i = 0; i < width / 130; i++) {
      const [x, z, long] = [rng.int(width), 6 + rng.int(52), 14 + rng.int(24)];
      for (let row = 0; row < 4; row++) {
        const inset = row === 0 || row === 3 ? long * 0.25 : row === 1 ? 2 : 0;
        rect(x + inset, at(z) + row, long - inset * 2, 1, row === 0 ? M.roadDark : row === 1 ? M.mistDim : '#34495a');
      }
    }
    for (let i = 0; i < width / 24; i++) {
      const [x, z, size] = [rng.int(width), rng.int(ROAD.depth), 1 + rng.int(3)];
      rect(x, at(z), size + 1, size, M.roadDark);
      rect(x, at(z) - 1, size, 1, M.slab);
    }
    for (let x = 0; x < width; x += 3) {
      rect(x, at(0) - 2, 3, 1 + rng.int(4), M.verge);
      rect(x, at(ROAD.depth) + 3 - rng.int(4), 3, 5, M.verge);
    }
    // Small flat stones across the road to where one can leave it.
    for (const { way } of stage.sides ?? []) for (const [dx, z] of [[-40, 40], [-27, 29], [-15, 19], [-6, 9], [-2, 1]]) {
      rect(way.x + dx, at(z), 10, 4, M.slab);
      rect(way.x + dx, at(z), 10, 1, M.slabLit);
      rect(way.x + dx, at(z) + 4, 11, 1, M.roadDark);
    }
    for (let x = 0; x < width; x += 6 + rng.int(16)) tuft(b, x, at(0) + 1, 8, rng.chance(0.3) ? M.heather : M.verge);
    rim(b, '#2d4050', 0.4);
  });

/** What stands along the far side of the road: crooks with green lanterns, small stones, and at the end the back of the ring. */
export function paintRoadside(stage: StageDef): { sheet: Sheet; lights: Light[] } {
  const lights: Light[] = [];
  const [top, foot] = [FAR - 118, 116];
  const painted = sheet({ length: stage.length, speed: 1, y: top, height: 124, seed: 23 }, (b) => {
    const { rng } = b;
    const ring = stage.length - 480;
    const ways = (stage.sides ?? []).map((s) => s.way.x);
    const taken = [...stage.signs.map((s) => s.x), ...stage.beacons.map((s) => s.x), ...ways];
    const free = (x: number, by: number) => taken.every((t) => Math.abs(t - x) > by);
    for (const x of ways) openBarrow(b, x, foot + 3);
    for (let x = 90; x < ring - 60; x += 250 + rng.int(60)) if (free(x, 80)) crook(b, lights, top, x, foot, rng.chance(0.5) ? 1 : -1);
    for (let x = 200; x < ring - 60; x += 130 + rng.int(190)) if (free(x, 80)) menhir(b, x, foot + 2, 10 + rng.int(5), 16 + rng.int(20), rng.int(7) - 3, [M.stoneDark, M.stone, M.black]);
    // Behind the ring: taller ones, two of them with a third across their tops, and lanterns between.
    for (const [x, high, wide] of [[28, 78, 19], [130, 92, 22], [350, 92, 22], [452, 78, 19]]) menhir(b, ring + x, foot + 2, wide, high, x < 240 ? 3 : -3, [M.stoneDark, M.stone, M.black]);
    for (const x of [212, 268]) menhir(b, ring + x, foot + 2, 20, 88, 0, [M.stoneDark, M.stone, M.black]);
    b.poly([[ring + 192, foot - 84], [ring + 195, foot - 98], [ring + 286, foot - 100], [ring + 289, foot - 85]], M.stoneDark);
    b.rect(ring + 196, foot - 98, 90, 2, M.stone);
    for (const [x, side] of [[80, 1], [400, -1]] as const) crook(b, lights, top, ring + x, foot, side);
    rim(b, M.rim, 0.85);
  });
  return { sheet: painted, lights };
}

/** One that stands right by the road, with its door open: the stone that shut it lies beside it, and there is no light inside. */
function openBarrow(b: Brush, x: number, foot: number): void {
  const { rect, poly, rng } = b;
  barrow(b, x, foot, 150, 66);
  poly([[x - 27, foot], [x - 25, foot - 44], [x - 16, foot - 50], [x + 18, foot - 50], [x + 26, foot - 43], [x + 27, foot]], M.stoneDark);
  rect(x - 16, foot - 40, 32, 41, M.door);
  for (const side of [-1, 1]) {
    rect(x + side * 20 - 5, foot - 41, 10, 42, M.stone);
    rect(x + side * 20 - 5, foot - 41, 2, 41, M.stoneLit);
    rect(x + side * 20 + 3, foot - 41, 2, 42, M.stoneDark);
  }
  poly([[x - 31, foot - 41], [x - 28, foot - 51], [x + 27, foot - 53], [x + 32, foot - 42]], M.stone);
  rect(x - 28, foot - 51, 56, 2, M.stoneLit);
  // The door, thrown down.
  poly([[x + 34, foot + 1], [x + 38, foot - 9], [x + 70, foot - 7], [x + 74, foot + 1]], M.stone);
  rect(x + 39, foot - 9, 30, 1, M.stoneLit);
  for (let i = 0; i < 14; i++) rect(x - 70 + rng.int(46), foot - 3 - rng.int(5), 1, 4 + rng.int(4), M.moundLit);
}

/** A shepherd's crook as tall as two men, and what hangs from it. */
function crook({ rect, ctx, poly }: Brush, lights: Light[], top: number, x: number, foot: number, side: 1 | -1): void {
  drawLine(ctx, [x, foot + 3], [x - side, foot - 62], M.iron, 3);
  for (const [a, b] of [[[-1, 62], [2, 70]], [[2, 70], [9, 73]], [[9, 73], [15, 69]], [[15, 69], [16, 64]]]) drawLine(ctx, [x + side * a[0], foot - a[1]], [x + side * b[0], foot - b[1]], M.iron, 2);
  const lx = x + side * 16;
  rect(lx, foot - 64, 1, 5, M.iron);
  poly([[lx - 5, foot - 55], [lx, foot - 60], [lx + 6, foot - 55]], M.iron);
  rect(lx - 4, foot - 55, 9, 12, M.iron);
  rect(lx - 3, foot - 54, 7, 9, M.lanternDim);
  rect(lx - 2, foot - 53, 5, 7, M.lantern);
  rect(lx - 1, foot - 51, 3, 4, M.lanternHot);
  rect(lx, foot - 54, 1, 9, M.lanternDim);
  lights.push({ x: lx, y: top + foot - 49, speed: 1, size: 1 });
}

/** Nearer than the fighters: rushes and low stones, no higher than a shin. */
export const paintFront = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 1.4, y: 234, height: 36, seed: 12 }, (b, width) => {
    const { rect, poly, rng } = b;
    for (let x = 0; x < width; x += 3) rect(x, 32 + rng.int(3), 3, 6, M.front);
    for (let x = 30; x < width; x += 80 + rng.int(180)) {
      const what = rng.int(3);
      if (what === 0) for (let i = 0; i < 6; i++) tuft(b, x + i * 8, 36, 16, M.front);
      else if (what === 1) poly([[x, 36], [x + 4, 24], [x + 14, 20], [x + 24, 25], [x + 30, 36]], M.front);
      else for (let i = 0; i < 3; i++) tuft(b, x + i * 9, 36, 11, M.front);
    }
    rim(b, '#1c2b36', 0.6);
  });

/** A bank of mist, to be drawn twice side by side as it drifts: its two ends fit. */
export const paintMist = (seed: number, height: number, thick: number): Sheet =>
  sheet({ length: 480 + 480, speed: 1, y: 0, height, seed }, ({ rect, rng }, width) => {
    const waves = [1, 2, 3, 5].map((n) => ({ turn: (n * 2 * Math.PI) / width, from: rng.float() * 7 }));
    for (let x = 0; x < width; x++) {
      const much = 0.5 + waves.reduce((sum, w, i) => sum + Math.sin(x * w.turn + w.from) / (i + 2), 0) * 0.5;
      for (let y = 0; y < height; y++) {
        const share = thick * much * Math.sin(((y + 0.5) / height) * Math.PI);
        if (dithered(x, y, share)) rect(x, y, 1, 1, M.mist);
      }
    }
  });
