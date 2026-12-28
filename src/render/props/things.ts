import { things } from '../../data/things';
import type { Thing } from '../../sim/types';
import { drawLine, fillPolygon } from '../pixels';
import { createPlate, show, type Picture } from '../rig/plate';
import { paintStump } from '../rig/timber';
import type { Ctx, RoadFrame } from '../types';
import { project } from '../view';

const W = { line: '#1c1210', dark: '#4a3026', mid: '#74503b', light: '#a67a54', iron: '#38343f', ironLight: '#8a8492' };

type Painter = (rect: (dx: number, up: number, width: number, height: number, colour: string) => void, ctx: Ctx, x: number, y: number, hurt: boolean) => void;

const barrel: Painter = (rect) => {
  // Wider in the middle.
  for (let up = 1; up <= 24; up++) {
    const half = up < 4 || up > 21 ? 7 : up < 8 || up > 17 ? 8 : 9;
    rect(-half - 1, up, half * 2 + 2, 1, W.line);
    rect(-half, up, half * 2, 1, W.mid);
    rect(-half, up, 3, 1, W.light);
    rect(half - 4, up, 4, 1, W.dark);
  }
  for (const dx of [-3, 1]) rect(dx, 23, 1, 21, W.dark);
  for (const up of [20, 7]) {
    rect(-9, up, 18, 3, W.iron);
    rect(-8, up, 6, 1, W.ironLight);
  }
  rect(-7, 25, 14, 1, W.line);
  rect(-6, 24, 12, 1, W.light);
};

const crate: Painter = (rect, ctx, x, y) => {
  rect(-11, 19, 22, 19, W.line);
  rect(-10, 18, 20, 17, W.mid);
  for (const up of [13, 8]) rect(-10, up, 20, 1, W.dark);
  drawLine(ctx, [x - 8, y - 4], [x + 6, y - 15], W.dark, 3);
  drawLine(ctx, [x - 8, y - 5], [x + 6, y - 16], W.light);
  rect(-10, 18, 20, 3, W.light);
  rect(-10, 4, 20, 3, W.dark);
  rect(-10, 18, 3, 17, W.light);
  rect(7, 18, 3, 17, W.dark);
  for (const [dx, up] of [[-9, 17], [8, 17], [-9, 3], [8, 3]]) rect(dx, up, 1, 1, W.ironLight);
};

const cart: Painter = (rect, ctx, x, y, hurt) => {
  // Tipped onto its shafts, one side gone once it has been hit enough.
  drawLine(ctx, [x + 20, y - 15], [x + 42, y - 2], W.line, 4);
  drawLine(ctx, [x + 20, y - 15], [x + 42, y - 2], W.dark, 2);
  rect(-29, 31, 54, 19, W.line);
  for (let row = 0; row < 3; row++) {
    const wide = hurt && row < 2 ? 26 + row * 9 : 52;
    rect(-28, 30 - row * 6, wide, 5, W.mid);
    rect(-28, 30 - row * 6, wide, 1, W.light);
  }
  for (const dx of hurt ? [-28, -10] : [-28, -10, 8, 20]) rect(dx, 34, 4, 22, W.dark);
  // A sack or two still in it.
  rect(-20, 36, 13, 6, '#6e6152');
  rect(-18, 37, 8, 1, '#968873');
  const [cx, cy, r] = [x - 8, y - 12, 12];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    ctx.fillStyle = W.line;
    ctx.fillRect(Math.round(cx + Math.cos(a) * r) - 2, Math.round(cy + Math.sin(a) * r) - 2, 4, 4);
  }
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    ctx.fillStyle = Math.sin(a) < -0.3 ? W.light : W.mid;
    ctx.fillRect(Math.round(cx + Math.cos(a) * r) - 1, Math.round(cy + Math.sin(a) * r) - 1, 2, 2);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + 0.3;
    drawLine(ctx, [cx - Math.cos(a) * r, cy - Math.sin(a) * r], [cx + Math.cos(a) * r, cy + Math.sin(a) * r], W.mid, 2);
  }
  rect(-10, 14, 4, 4, W.iron);
};

/** Taller than the elf, leaning a little, with a mark on it older than the Crown. Hit by a charge, it cracks. */
const stone: Painter = (rect, ctx, x, y, hurt) => {
  const S = { line: '#14131a', dark: '#383d47', mid: '#5b6470', light: '#93a0ab', moss: '#4a6152' };
  for (let up = 1; up <= 52; up++) {
    const half = up > 49 ? 7 : up > 45 ? 9 : up > 30 ? 10 : up > 8 ? 11 : 12;
    const lean = Math.round(up / 18);
    rect(lean - half - 1, up, half * 2 + 2, 1, S.line);
    rect(lean - half, up, half * 2, 1, S.mid);
    rect(lean - half, up, 3, 1, S.light);
    rect(lean + half - 5, up, 5, 1, S.dark);
  }
  rect(-4, 53, 13, 1, S.line);
  for (const [dx, up, wide] of [[-9, 12, 6], [-8, 9, 9], [2, 6, 7], [-3, 49, 8]]) rect(dx, up, wide, 2, S.moss);
  // A ring and a stroke through it.
  for (const [dx, up, w, h] of [[-3, 38, 6, 1], [-4, 37, 1, 6], [3, 37, 1, 6], [-3, 31, 6, 1], [0, 41, 1, 14]]) rect(dx + 1, up, w, h, S.dark);
  if (!hurt) return;
  for (const [a, b] of [[[7, 48], [-2, 36]], [[-2, 36], [5, 25]], [[5, 25], [-4, 13]], [[-2, 36], [-9, 31]]]) {
    drawLine(ctx, [x + a[0], y - a[1]], [x + b[0], y - b[1]], S.line, 2);
    drawLine(ctx, [x + a[0] + 1, y - a[1]], [x + b[0] + 1, y - b[1]], S.light);
  }
};

/** Clay, with a lid tied down: what was left with the dead. */
const urn: Painter = (rect, _ctx, _x, _y, hurt) => {
  const U = { line: '#17130f', mid: '#7d6a52', light: '#b39a75', dark: '#4b3e30', band: '#3f5a50' };
  for (let up = 1; up <= 18; up++) {
    const half = up < 3 ? 4 : up < 6 ? 6 : up < 14 ? 8 : up < 16 ? 6 : 4;
    rect(-half - 1, up, half * 2 + 2, 1, U.line);
    rect(-half, up, half * 2, 1, up === 11 || up === 8 ? U.band : U.mid);
    rect(-half, up, 2, 1, U.light);
    rect(half - 3, up, 3, 1, U.dark);
  }
  rect(-7, 22, 14, 4, U.line);
  rect(-6, 21, 12, 2, U.mid);
  rect(-6, 21, 12, 1, U.light);
  if (hurt) for (const [dx, up] of [[0, 16], [1, 14], [0, 12], [2, 10], [1, 7]]) rect(dx, up, 1, 2, U.line);
};

/** A ship's boat on its side, stove in: one row of planks more is gone once it has been hit enough. */
const skiff: Painter = (rect, ctx, x, y, hurt) => {
  for (let up = 1; up <= 22; up++) {
    // Round below, straight along the top.
    const half = Math.round(29 * Math.sin(Math.min(1, 0.36 + up / 26) * Math.PI * 0.5));
    if (hurt && up > 15 && up < 22) {
      rect(-half - 1, up, half - 8, 1, W.mid);
      rect(10, up, half - 9, 1, W.dark);
      continue;
    }
    rect(-half - 1, up, half * 2 + 2, 1, W.line);
    rect(-half, up, half * 2, 1, up % 6 === 0 ? W.dark : W.mid);
    if (up % 6 === 5) rect(-half, up, half * 2, 1, W.light);
  }
  rect(-31, 25, 62, 4, W.line);
  rect(-30, 24, 60, 2, W.light);
  // The hole that sank it, and an oar.
  for (const [dx, up, w, h] of [[-13, 14, 14, 7], [-10, 16, 8, 2], [-10, 7, 9, 2]]) rect(dx, up, w, h, W.line);
  drawLine(ctx, [x + 8, y - 25], [x + 35, y - 3], W.line, 4);
  drawLine(ctx, [x + 8, y - 25], [x + 34, y - 4], W.light, 2);
  drawLine(ctx, [x + 31, y - 7], [x + 37, y - 1], W.mid, 4);
};

/** Sand the fire has made into glass: three spikes that the light goes through. */
const glass: Painter = (_, ctx, x, y, hurt) => {
  const spike = (dx: number, high: number, half: number, lean: number) => {
    fillPolygon(ctx, [[x + dx - half - 1, y], [x + dx + lean, y - high - 2], [x + dx + half + 1, y]], '#0d1416');
    fillPolygon(ctx, [[x + dx - half, y], [x + dx + lean, y - high], [x + dx + half, y]], '#35585a');
    fillPolygon(ctx, [[x + dx + 1, y], [x + dx + lean, y - high], [x + dx + half, y]], '#7fbcae');
    drawLine(ctx, [x + dx + lean, y - high], [x + dx + half - 1, y - 3], '#dcfff0');
  };
  if (!hurt) spike(-4, 31, 5, -3);
  spike(5, 23, 5, 4);
  spike(-1, 14, 6, 1);
};

/** Brambles over what is left of somebody's pack. */
const bramble: Painter = (rect, ctx, x, y, hurt) => {
  const B = { line: '#160b10', cane: '#6b2f45', lit: '#a8596c', hip: '#d0443c', bone: '#a39c80' };
  rect(-9, 8, 18, 8, B.line);
  rect(-8, 7, 16, 6, '#5c4a34');
  rect(-8, 7, 16, 1, '#8c7450');
  const canes = hurt ? [[-12, 10, 13], [2, 11, 10]] : [[-13, 13, 18], [-7, 15, 21], [-2, 14, 17], [-12, 24, 12]];
  for (const [from, wide, high] of canes) {
    const line = Array.from({ length: 7 }, (_, i): [number, number] => [x + from + (wide * i) / 6, y - Math.sin((i / 6) * Math.PI) ** 0.8 * high]);
    for (let i = 0; i < 6; i++) drawLine(ctx, line[i], line[i + 1], B.line, 4);
    for (let i = 0; i < 6; i++) drawLine(ctx, line[i], line[i + 1], i < 3 ? B.lit : B.cane, 2);
    for (const i of [2, 4]) drawLine(ctx, line[i], [line[i][0] + (i === 2 ? -2 : 2), line[i][1] - 4], B.lit);
  }
  for (const [dx, up] of hurt ? [[4, 10]] : [[-6, 18], [5, 15], [9, 7]]) rect(dx, up, 3, 3, B.hip);
  rect(-3, 5, 7, 2, B.bone);
};

/** Drawn once, by the same hand as the one that gets up. */
const stumps = new Map<boolean, Picture>();
function drawStump(ctx: Ctx, x: number, y: number, hurt: boolean): void {
  let picture = stumps.get(hurt);
  if (!picture) {
    const plate = createPlate();
    plate.begin(-1);
    plate.floor(0);
    paintStump(plate, [0, 0], 0, { hurt });
    const kept = plate.keep(null);
    if (!kept) return plate.print(ctx, x, y);
    stumps.set(hurt, (picture = kept));
  }
  show(ctx, picture, x, y);
}
const stump: Painter = (_, ctx, x, y, hurt) => drawStump(ctx, x, y, hurt);

const painters: Record<string, Painter> = { barrel, crate, cart, stone, skiff, glass, urn, bramble, stump };

export function drawThing({ ctx, camera }: RoadFrame, thing: Thing): void {
  const { x, y } = project(camera, thing.x, 0, thing.z);
  if (x < -60 || x > 540) return;
  const def = things.get(thing.thing);
  const { width } = def.size;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(Math.round(x - width / 2) - 3, y - 2, width + 6, 4);
  const rect = (dx: number, up: number, w: number, h: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x + dx, y - up, w, h);
  };
  painters[def.id]?.(rect, ctx, x, y, (thing.rams ?? 0) > 0 || (thing.health ?? 0) < (def.health ?? 0));
}
