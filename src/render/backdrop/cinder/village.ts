import type { StageDef } from '../../../data/types';
import { drawLine, type Vec } from '../../pixels';
import { haze, onSheet, rim, sheet, type Brush, type Sheet } from '../sheet';
import { C } from './colours';
import { HORIZON } from './sky';

/** A fire still going in a house, for the glow and the embers that rise from it. In pixels of its strip and of the picture. */
export interface Fire {
  x: number;
  y: number;
  speed: number;
  size: number;
}

const partOf = (stage: StageDef, id: string) => stage.parts.find((p) => p.id === id)!.from;

/** Tall and bare, with a few broken branches. */
function tree({ ctx, rng, poly }: Brush, x: number, foot: number, high: number, thick: number, colour: string): void {
  const lean = (rng.float() - 0.5) * high * 0.18;
  const top = foot - high;
  poly([[x - thick, foot], [x - thick / 2, foot - high * 0.5], [x + lean - 1, top], [x + lean + 1, top], [x + thick / 2 + 1, foot - high * 0.5], [x + thick + 1, foot]], colour);
  const branches = 5 + rng.int(4);
  for (let i = 0; i < branches; i++) {
    const up = 0.35 + 0.6 * (i / branches);
    const side = i % 2 ? 1 : -1;
    const from: Vec = [x + lean * up, foot - high * up];
    const long = high * (0.3 - 0.2 * up) * (0.7 + rng.float() * 0.7);
    const elbow: Vec = [from[0] + side * long * 0.7, from[1] - long * 0.35];
    drawLine(ctx, from, elbow, colour, high > 90 ? 2 : 1);
    drawLine(ctx, elbow, [elbow[0] + side * long * 0.3, elbow[1] - long * 0.6], colour);
    drawLine(ctx, elbow, [elbow[0] + side * long * 0.5, elbow[1] - long * 0.05], colour);
  }
}

/** Fields and far roofs, all one dark shape. */
export const paintFarVillage = (stage: StageDef): Sheet =>
  sheet({ length: stage.length, speed: 0.32, y: 70, height: 130, seed: 55 }, (b, width) => {
    const { rect, poly, rng } = b;
    const foot = HORIZON - 70 + 14;
    rect(0, foot, width, 130 - foot, C.field);
    const [houses, road] = [onSheet(partOf(stage, 'houses'), 0.32), onSheet(partOf(stage, 'toll-road'), 0.32)];
    for (let x = -10; x < width; ) {
      if (x < houses - 40) {
        tree(b, x, foot + 6, 46 + rng.int(34), 2, C.roofs);
        x += 9 + rng.int(16);
      } else if (x < road - 30) {
        const [wide, high, peak] = [26 + rng.int(30), 14 + rng.int(14), 10 + rng.int(14)];
        rect(x, foot - high, wide, high + 6, C.roofs);
        // Some roofs have fallen in.
        if (rng.chance(0.6)) poly([[x - 3, foot - high], [x + wide / 2, foot - high - peak], [x + wide + 3, foot - high]], C.roofs);
        else poly([[x - 2, foot - high], [x + wide * 0.3, foot - high - peak * 0.8], [x + wide * 0.42, foot - high - 1], [x + wide, foot - high - peak * 0.5], [x + wide, foot - high]], C.roofs);
        if (rng.chance(0.5)) rect(x + wide * 0.7, foot - high - peak - 3, 4, peak + 4, C.roofs);
        for (let i = 0; i < 3; i++) if (rng.chance(0.35)) rect(x + 5 + i * 9, foot - high + 5, 2, 3, rng.chance(0.4) ? C.ember : C.emberDim);
        x += wide + rng.int(16);
      } else {
        if (rng.chance(0.4)) tree(b, x, foot + 3, 12 + rng.int(16), 1, C.roofs);
        x += 26 + rng.int(50);
      }
    }
    rim(b, C.rim, 0.5);
    // Furrows, so that open land is not one flat shape.
    for (let y = foot + 5; y < 130; y += 5 + ((y - foot) >> 3)) for (let x = rng.int(30); x < width; x += 20 + rng.int(60)) rect(x, y, 10 + rng.int(36), 1, C.fieldLit);
    haze(b, foot - 20, foot + 14, '#5a2a44', 0.35);
  });

/** Timber and plaster, burned: beams, dark windows, and what is left of a roof. */
function house(b: Brush, fires: Fire[], speed: number, top: number, x: number, foot: number, wide: number, high: number): void {
  const { rect, poly, ctx, rng } = b;
  const eaves = foot - high;
  const peak = 26 + rng.int(20);
  const burned = rng.chance(0.65);
  // The walls end in a broken line where they burned through.
  if (burned) {
    const points: Vec[] = [[x, foot], [x, eaves + 2]];
    for (let at = 0; at <= wide; at += 7) points.push([x + at, eaves + rng.int(12) + (at > wide * 0.35 && at < wide * 0.8 ? 10 : 0)]);
    points.push([x + wide, eaves + 6], [x + wide, foot]);
    poly(points, C.wall);
    // Rafters with nothing on them.
    const slope = 9;
    const pairs = Math.floor(wide / 15);
    const gone = 1 + rng.int(pairs - 2);
    for (let i = 0; i <= pairs; i++) {
      const at = x + (wide * i) / pairs;
      const lean = slope * (1 - (2 * i) / pairs);
      const left = i === gone ? 0.35 : rng.chance(0.25) ? 0.7 : 1;
      drawLine(ctx, [at, eaves + 8], [at + lean * left, eaves + 8 - (peak + 8) * left], C.beam, i === 0 || i === pairs ? 3 : 2);
    }
    // The ridge beam sags to where it broke.
    const broken = x + (wide * gone) / pairs;
    drawLine(ctx, [x + slope, eaves - peak], [broken - 4, eaves - peak + 5], C.beam, 3);
    if (gone < pairs - 1) drawLine(ctx, [broken + 14, eaves - peak + 1], [x + wide - slope, eaves - peak], C.beam, 3);
    // Tiles still hold on at one end.
    poly([[x - 6, eaves + 5], [x + slope - 2, eaves - peak - 1], [x + wide * 0.27, eaves - peak], [x + wide * 0.22, eaves - peak * 0.55], [x + wide * 0.34, eaves - peak * 0.4], [x + wide * 0.26, eaves + 5]], C.roof);
  } else {
    rect(x, eaves, wide, high, C.wall);
    poly([[x - 7, eaves + 5], [x + 6, eaves - peak], [x + wide - 8, eaves - peak + 2], [x + wide + 7, eaves + 5]], C.roof);
    for (let row = 0; row < peak; row += 5) for (let at = rng.int(8); at < wide - 6; at += 7 + rng.int(6)) rect(x + 4 + at, eaves - row, 3, 1, '#241a29');
    for (let i = 0; i < 2; i++) if (rng.chance(0.7)) poly([[x + 14 + i * 34, eaves - 4], [x + 18 + i * 34, eaves - 16], [x + 32 + i * 34, eaves - 13], [x + 28 + i * 34, eaves - 2]], C.inside);
  }
  if (rng.chance(0.7)) {
    const at = x + (rng.chance(0.5) ? 8 : wide - 18);
    rect(at, eaves - peak - 12, 11, peak + 14, C.roof);
    rect(at - 1, eaves - peak - 12, 13, 3, C.beam);
  }
  // Plaster a shade lighter between the beams, high up: lower down is where the fighters are.
  for (let at = 5; at < wide - 12; at += 22) rect(x + at, eaves + 16, 15, 16, C.wallLit);
  for (let at = 0; at < wide; at += 22) rect(x + at, eaves + (burned ? 12 : 0), 3, high, C.beam);
  rect(x, eaves + 34, wide, 3, C.beam);
  const openings = Math.floor(wide / 34);
  for (let i = 0; i < openings; i++) {
    const [wx, wy] = [x + 9 + i * 34 + rng.int(6), eaves + 17];
    rect(wx - 1, wy - 1, 13, 15, C.beam);
    rect(wx, wy, 11, 13, C.inside);
    if (rng.chance(0.42)) {
      rect(wx, wy + 8, 11, 5, C.emberDim);
      rect(wx + 2, wy + 10, 7, 3, C.ember);
      rect(wx + 4, wy + 11, 3, 2, C.emberHot);
      fires.push({ x: wx + 5, y: top + wy + 8, speed, size: 1 });
    }
    rect(wx + 5, wy, 1, 13, C.beam);
  }
  // A door, hanging.
  const door = x + wide * (0.35 + rng.float() * 0.3);
  rect(door, foot - 38, 17, 38, C.inside);
  poly([[door + 12, foot - 36], [door + 20, foot - 33], [door + 20, foot], [door + 13, foot]], C.beam);
}

/** A round tower of stone, its sails burned to ribs. */
function mill(b: Brush, fires: Fire[], speed: number, top: number, x: number, foot: number): void {
  const { rect, poly, ctx } = b;
  poly([[x - 44, foot], [x - 33, foot - 96], [x + 33, foot - 96], [x + 44, foot]], C.wall);
  for (let y = 8; y < 94; y += 9) for (let at = (y % 18) - 34; at < 32; at += 17) rect(x + at, foot - y, 9, 1, C.wallLit);
  // The cap has burned away on one side.
  poly([[x - 38, foot - 95], [x - 26, foot - 118], [x - 4, foot - 128], [x + 4, foot - 112], [x + 12, foot - 116], [x + 18, foot - 101], [x + 38, foot - 95]], C.roof);
  const hub: Vec = [x - 6, foot - 100];
  for (const [turn, long] of [[24, 66], [112, 44], [203, 62], [291, 58]]) {
    const a = (turn * Math.PI) / 180;
    const [dx, dy] = [Math.cos(a), -Math.sin(a)];
    drawLine(ctx, hub, [hub[0] + dx * long, hub[1] + dy * long], C.beam, 3);
    drawLine(ctx, [hub[0] + dx * 14 - dy * 11, hub[1] + dy * 14 + dx * 11], [hub[0] + dx * long * 0.9 - dy * 11, hub[1] + dy * long * 0.9 + dx * 11], C.beam);
    for (let at = 14; at < long; at += 8) drawLine(ctx, [hub[0] + dx * at, hub[1] + dy * at], [hub[0] + dx * at - dy * 11, hub[1] + dy * at + dx * 11], C.beam);
  }
  rect(hub[0] - 4, hub[1] - 4, 8, 8, C.beam);
  for (const [wx, wy, hot] of [[-16, 74, 1], [12, 68, 1], [-4, 46, 0]]) {
    rect(x + wx - 1, foot - wy - 1, 11, 16, C.beam);
    rect(x + wx, foot - wy, 9, 14, hot ? C.emberDim : C.inside);
    if (!hot) continue;
    rect(x + wx + 1, foot - wy + 6, 7, 8, C.ember);
    rect(x + wx + 3, foot - wy + 9, 3, 5, C.emberHot);
    fires.push({ x: x + wx + 4, y: top + foot - wy + 6, speed, size: 2 });
  }
  rect(x - 9, foot - 34, 19, 34, C.inside);
  // The mill house.
  rect(x + 40, foot - 50, 74, 50, C.wall);
  poly([[x + 36, foot - 48], [x + 52, foot - 74], [x + 84, foot - 70], [x + 96, foot - 54], [x + 120, foot - 47]], C.roof);
}

/** The mill's water wheel, with a third of it gone. In front of the dust, or it would be lost in it. */
function millWheel({ rect, ctx }: Brush, x: number, foot: number): void {
  const wheel: Vec = [x + 116, foot - 30];
  for (let i = 0; i < 16; i++) {
    if (i > 1 && i < 6) continue;
    const spot = (turn: number, r: number): Vec => [wheel[0] + Math.cos((turn * Math.PI) / 8) * r, wheel[1] - Math.sin((turn * Math.PI) / 8) * r];
    for (const r of [38, 30]) drawLine(ctx, spot(i, r), spot(i + 1, r), C.beam, 3);
    drawLine(ctx, spot(i, 28), spot(i, 44), C.beam, 2);
    if (i % 2 === 0) drawLine(ctx, wheel, spot(i, 30), C.beam, 2);
  }
  rect(wheel[0] - 4, wheel[1] - 4, 8, 8, C.stoneDark);
}

/** The chapel on the square: a gable with an empty round window that the sky shows through. */
function chapel({ rect, poly, ctx }: Brush, x: number, foot: number): void {
  rect(x - 52, foot - 74, 104, 74, C.wall);
  poly([[x - 58, foot - 72], [x, foot - 132], [x + 34, foot - 98], [x + 40, foot - 84], [x + 58, foot - 72]], C.wall);
  rect(x + 50, foot - 60, 60, 60, C.wall);
  for (const at of [-52, 46, 104]) poly([[x + at - 4, foot], [x + at, foot - 66], [x + at + 6, foot - 66], [x + at + 10, foot]], C.beam);
  for (const at of [-34, 18]) {
    rect(x + at, foot - 60, 15, 34, C.inside);
    poly([[x + at, foot - 60], [x + at + 7, foot - 71], [x + at + 15, foot - 60]], C.inside);
  }
  for (const at of [62, 84]) rect(x + at, foot - 48, 10, 22, C.inside);
  rect(x - 10, foot - 40, 20, 40, C.inside);
  for (let y = -11; y <= 11; y++) {
    const half = Math.round(Math.sqrt(121 - y * y));
    ctx.clearRect(x - half, foot - 92 + y, half * 2, 1);
  }
  rect(x - 1, foot - 104, 2, 24, C.wall);
  rect(x - 12, foot - 93, 24, 2, C.wall);
}

const HOUSES = { speed: 0.72, y: 40, height: 160 };

/** The row of houses behind the road, and the trees before them. */
export function paintHouses(stage: StageDef): { sheet: Sheet; fires: Fire[] } {
  const { speed, y } = HOUSES;
  const fires: Fire[] = [];
  const on = (x: number) => onSheet(x, speed);
  const painted = sheet({ length: stage.length, ...HOUSES, seed: 77 }, (b) => {
    const { rng } = b;
    const foot = 156;
    const start = on(partOf(stage, 'houses'));
    for (let x = -14; x < start - 10; x += 26 + rng.int(34)) tree(b, x, foot, 104 + rng.int(46), 4 + rng.int(3), C.roof);
    const [square, millAt, open] = [on(partOf(stage, 'beacon') + 240), on(4780), on(partOf(stage, 'toll-road') + 60)];
    const well = on(partOf(stage, 'well') + 260);
    for (let x = start; x < open - 90; ) {
      const wide = 72 + rng.int(48);
      const clear = (at: number, left: number, right: number) => x + wide < at - left || x > at + right;
      if (clear(square, 80, 130) && clear(millAt, 90, 180) && clear(well, 50, 60)) house(b, fires, speed, y, x, foot, wide, 58 + rng.int(20));
      else if (rng.chance(0.3)) tree(b, x, foot, 50 + rng.int(30), 3, C.roof);
      x += wide + 14 + rng.int(34);
    }
    chapel(b, square + 14, foot);
    mill(b, fires, speed, y, millAt, foot);
    rim(b, C.rim);
    // Dust hangs over the road: black bones have to show against it.
    haze(b, 92, 158, C.dust, 0.85);
    millWheel(b, millAt, foot);
  });
  return { sheet: painted, fires };
}
