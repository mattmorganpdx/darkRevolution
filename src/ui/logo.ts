// DARK REVOLUTION, as a smith would make it: uneven letters of dark iron, still hot at the foot.
import { Mask, measureForged, shade, stampOf, strike, type Metal, type Runs } from '../render/forge';
import { PALETTE } from '../render/palette';
import type { Ctx } from '../render/types';
import { drawWeapon } from './icons';

const IRON: Metal = {
  face: ['#e4e2e6', '#b9b7c0', '#96929f', '#77727f', '#5d5763', '#54434c', '#7c3b38', '#b8452f', '#e8783c', '#f7b25a'],
  lit: '#fffaf0', deep: '#ffe2a0', edge: '#0b0508',
};
const GLOW = 7;
const ROOM = GLOW + 3;

interface Word {
  text: string;
  height: number;
  /** How far each letter is off the line and off its size, in pixels. */
  uneven: ReadonlyArray<readonly [dy: number, dh: number]>;
}
const DARK: Word = { text: 'DARK', height: 46, uneven: [[0, 3], [2, 0], [1, 1], [-1, 6]] };
const REVOLUTION: Word = { text: 'REVOLUTION', height: 36, uneven: [[-1, 5], [1, 0], [2, 1], [0, 0], [1, 1], [2, -1], [-1, 3], [1, 0], [0, 1], [-1, 5]] };

interface Made {
  width: number;
  metal: ReturnType<typeof stampOf>;
  /** Rings around the letters, by how far out they are. */
  glow: Array<ReturnType<typeof stampOf>>;
}

function make({ text, height, uneven }: Word): Made {
  const spacing = 1.2;
  const widths = [...text].map((letter, i) => measureForged(letter, { height: height + uneven[i][1] }) + Math.round((spacing * height) / 14));
  const width = widths.reduce((a, b) => a + b, 0);
  const mask = new Mask(width + ROOM * 2, height + 10 + ROOM * 2);
  let x = ROOM;
  [...text].forEach((letter, i) => {
    strike(mask, letter, height + uneven[i][1], 0, x, ROOM + uneven[i][0]);
    x += widths[i];
  });
  const metal = shade(mask, IRON, ROOM, height + 3);
  dent(metal);
  const far = mask.distances(GLOW);
  const glow = Array.from({ length: GLOW - 1 }, (_, i) => stampOf(runsWhere(mask, (at) => far[at] === i + 2), mask.width, mask.height));
  return { width, metal: stampOf(metal, mask.width, mask.height), glow };
}

function runsWhere(mask: Mask, test: (at: number) => boolean): Runs {
  const list: Array<[number, number, number]> = [];
  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      if (!test(y * mask.width + x)) continue;
      const from = x;
      while (x < mask.width && test(y * mask.width + x)) x++;
      list.push([from, y, x - from]);
    }
  }
  return new Map([[PALETTE.ember, list]]);
}

/** Hammer marks: a few short darker strokes in the cold part of the metal. */
function dent(runs: Runs): void {
  const marks: Array<[number, number, number]> = [];
  for (const colour of IRON.face.slice(1, 5)) {
    for (const [x, y, length] of runs.get(colour) ?? []) if (length > 4 && (x * 7 + y * 13) % 11 === 0) marks.push([x + 1 + ((x + y) % 3), y, Math.min(3, length - 3)]);
  }
  runs.set('#4a4450', marks);
}

let made: [Made, Made] | null = null;

/** `y` is the top. `heat` is 0 to 1. */
export function drawLogo(ctx: Ctx, x: number, y: number, heat: number): void {
  made ??= [make(DARK), make(REVOLUTION)];
  const [dark, revolution] = made;
  const place = (word: Made, top: number) => [Math.round(x - word.width / 2) - ROOM, top - ROOM] as const;
  const at = [place(dark, y), place(revolution, y + 56)] as const;
  made.forEach((word, i) => {
    word.glow.forEach((ring, far) => {
      ctx.globalAlpha = (0.5 + 0.3 * heat) * (1 - far / word.glow.length) ** 1.5;
      ring(ctx, ...at[i]);
    });
  });
  ctx.globalAlpha = 1;
  made.forEach((word, i) => word.metal(ctx, ...at[i]));
  // The sword on one side of DARK and the spear on the other.
  const half = dark.width / 2;
  drawWeapon(ctx, 'sword', Math.round(x - half - 104), y + 2, 'large', { flip: true, scale: 2 });
  drawWeapon(ctx, 'spear', Math.round(x + half + 8), y + 2, 'large', { scale: 2 });
}
