// Small pictures: the weapons, a flask, a Spark, an elf's face.
import { gifts as giftDefs } from '../data/gifts';
import { PALETTE } from '../render/palette';
import type { Ctx } from '../render/types';

/** Rects as x, y, width, height, by colour. `y` is from the middle of the weapon's shaft. */
type Rects = ReadonlyArray<readonly [colour: 'light' | 'steel' | 'deep' | 'wood' | 'gold' | 'grip', x: number, y: number, width: number, height: number]>;

const BRIGHT = { light: '#ffffff', steel: '#c3ccd6', deep: '#76808f', wood: '#8a5a35', gold: '#f0d596', grip: '#5a2f2a' };
const DULL = { light: '#8f8894', steel: '#6d6673', deep: '#4a4450', wood: '#4d3a30', gold: '#7d6d52', grip: '#38262a' };

const WEAPONS: Record<string, { large: Rects; small: Rects }> = {
  sword: {
    large: [
      ['gold', 0, -1, 3, 3], ['gold', 1, -2, 1, 5], ['grip', 3, -1, 7, 3], ['wood', 4, -1, 1, 3], ['wood', 6, -1, 1, 3], ['wood', 8, -1, 1, 3],
      ['gold', 10, -5, 2, 11], ['gold', 9, -6, 2, 2], ['gold', 9, 5, 2, 2],
      ['steel', 12, -2, 30, 5], ['steel', 42, -1, 3, 3], ['steel', 45, 0, 2, 1], ['light', 12, -2, 30, 1], ['light', 42, -1, 3, 1], ['deep', 12, 2, 30, 1], ['deep', 42, 1, 3, 1], ['deep', 13, 0, 22, 1],
    ],
    small: [['gold', 0, -1, 2, 2], ['grip', 2, -1, 4, 2], ['gold', 6, -3, 1, 6], ['steel', 7, -1, 16, 2], ['light', 7, -1, 16, 1], ['light', 23, 0, 2, 1]],
  },
  twinhead: {
    large: [
      ['wood', 0, 0, 46, 2], ['grip', 3, 0, 9, 2], ['gold', 0, -1, 2, 4], ['gold', 45, -1, 2, 4],
      // The axe, its edge up and its beard back along the haft.
      ['deep', 33, -2, 9, 2], ['steel', 32, -4, 11, 2], ['steel', 30, -6, 15, 2], ['steel', 27, -8, 20, 2], ['light', 26, -9, 21, 1], ['light', 28, -10, 17, 1], ['steel', 26, -7, 3, 4], ['light', 25, -8, 1, 5],
      // The hammer.
      ['deep', 34, 2, 7, 2], ['steel', 32, 4, 11, 3], ['deep', 31, 7, 13, 2], ['light', 32, 4, 11, 1],
    ],
    small: [['wood', 0, 0, 24, 1], ['steel', 16, -2, 6, 2], ['steel', 14, -4, 10, 2], ['light', 13, -5, 11, 1], ['deep', 17, 1, 4, 1], ['steel', 15, 2, 8, 3], ['deep', 15, 4, 8, 1]],
  },
  spear: {
    large: [
      ['wood', 0, 0, 33, 2], ['gold', 0, 0, 2, 2], ['grip', 12, 0, 8, 2], ['deep', 28, -1, 6, 4], ['gold', 33, -2, 2, 6],
      ['steel', 35, -1, 1, 4], ['steel', 36, -2, 3, 6], ['steel', 39, -2, 2, 5], ['steel', 41, -1, 3, 4], ['steel', 44, 0, 2, 2], ['light', 46, 0, 2, 1], ['light', 36, -2, 5, 1], ['light', 41, -1, 3, 1], ['deep', 36, 0, 8, 1],
    ],
    small: [['wood', 0, 0, 17, 1], ['gold', 17, -1, 1, 3], ['steel', 18, -1, 5, 3], ['light', 18, -1, 4, 1], ['light', 23, 0, 3, 1]],
  },
  fangs: {
    // One over the other, the points apart.
    large: [
      ['gold', 2, -7, 2, 5], ['grip', 4, -6, 7, 3], ['gold', 11, -8, 2, 7], ['steel', 13, -6, 16, 4], ['steel', 29, -7, 7, 4], ['steel', 36, -8, 4, 3], ['steel', 40, -9, 3, 2], ['light', 13, -3, 17, 1], ['light', 30, -4, 6, 1], ['light', 36, -6, 4, 1], ['light', 40, -8, 3, 1], ['light', 43, -9, 2, 1], ['deep', 14, -6, 13, 1],
      ['gold', 2, 3, 2, 5], ['grip', 4, 4, 7, 3], ['gold', 11, 2, 2, 7], ['steel', 13, 3, 16, 4], ['steel', 29, 4, 7, 4], ['steel', 36, 6, 4, 3], ['steel', 40, 8, 3, 1], ['light', 13, 3, 17, 1], ['light', 30, 4, 6, 1], ['light', 36, 6, 4, 1], ['light', 40, 8, 5, 1], ['deep', 14, 6, 13, 1],
    ],
    small: [['grip', 0, -4, 4, 2], ['gold', 4, -5, 1, 4], ['steel', 5, -4, 11, 2], ['steel', 16, -5, 5, 2], ['light', 5, -3, 11, 1], ['light', 16, -4, 5, 1], ['light', 21, -5, 2, 1], ['grip', 0, 2, 4, 2], ['gold', 4, 1, 1, 4], ['steel', 5, 2, 11, 2], ['steel', 16, 3, 5, 2], ['light', 5, 2, 11, 1], ['light', 16, 3, 5, 1], ['light', 21, 4, 2, 1]],
  },
  reaper: {
    // The shaft along the foot, and the blade back over it.
    large: [
      ['wood', 0, 5, 42, 2], ['grip', 8, 5, 7, 2], ['grip', 20, 5, 5, 2], ['deep', 36, 4, 7, 4], ['gold', 0, 5, 2, 2],
      ['steel', 41, -2, 5, 7], ['steel', 38, -5, 7, 4], ['steel', 33, -7, 9, 3], ['steel', 27, -9, 11, 3], ['steel', 20, -9, 8, 2], ['steel', 15, -9, 6, 1],
      ['light', 40, 0, 1, 4], ['light', 38, -2, 2, 1], ['light', 35, -4, 4, 1], ['light', 29, -6, 5, 1], ['light', 22, -7, 6, 1], ['light', 14, -8, 7, 1], ['deep', 44, -2, 2, 6], ['deep', 30, -9, 8, 1],
    ],
    small: [['wood', 0, 3, 21, 1], ['grip', 5, 3, 4, 1], ['deep', 19, 2, 3, 3], ['steel', 21, -1, 3, 4], ['steel', 18, -3, 5, 2], ['steel', 12, -5, 8, 2], ['steel', 8, -5, 5, 1], ['light', 20, 0, 1, 2], ['light', 17, -1, 3, 1], ['light', 13, -3, 5, 1], ['light', 7, -4, 6, 1]],
  },
  chainstar: {
    large: [
      ['wood', 0, 1, 19, 3], ['grip', 3, 1, 9, 3], ['gold', 0, 0, 2, 5], ['gold', 18, 0, 2, 5],
      ['steel', 21, 1, 2, 2], ['deep', 23, 0, 2, 2], ['steel', 25, -1, 2, 2], ['deep', 27, -2, 2, 2], ['steel', 29, -2, 2, 2],
      ['steel', 38, -9, 2, 18], ['steel', 30, -1, 18, 2], ['steel', 33, -6, 2, 2], ['steel', 43, -6, 2, 2], ['steel', 33, 4, 2, 2], ['steel', 43, 4, 2, 2],
      ['deep', 34, -5, 10, 10], ['deep', 35, -6, 8, 12], ['deep', 33, -4, 12, 8], ['steel', 35, -5, 7, 7], ['steel', 34, -3, 9, 4], ['light', 36, -4, 3, 3], ['light', 38, -9, 1, 3], ['light', 30, -1, 3, 1],
    ],
    small: [['wood', 0, 1, 9, 2], ['gold', 9, 0, 1, 4], ['steel', 11, 0, 1, 1], ['deep', 12, -1, 1, 1], ['steel', 13, -1, 1, 1], ['deep', 14, -1, 1, 1], ['steel', 19, -5, 1, 10], ['steel', 15, -1, 10, 1], ['deep', 17, -3, 6, 6], ['steel', 17, -3, 5, 4], ['light', 18, -2, 2, 2], ['steel', 16, -4, 1, 1], ['steel', 23, -4, 1, 1], ['steel', 16, 3, 1, 1], ['steel', 23, 3, 1, 1]],
  },
};

export const WEAPON_SIZE = { large: { width: 48, height: 20 }, small: { width: 26, height: 12 } };

/** A weapon lying along the picture, its point to the right, or to the left if flipped. `x`, `y` is the top left corner of `WEAPON_SIZE`. */
export function drawWeapon(ctx: Ctx, id: string, x: number, y: number, size: 'large' | 'small', { dull = false, flip = false, scale = 1, gifts = [] }: { dull?: boolean; flip?: boolean; scale?: number; gifts?: readonly string[] } = {}): void {
  const middle = size === 'large' ? 10 : 6;
  // What it holds shows along its edge, and as a stone under it for each.
  const held = gifts.map((id) => giftDefs.get(id).colour);
  const colours = dull ? DULL : held.length ? { ...BRIGHT, light: held.at(-1)!, gold: held[0] } : BRIGHT;
  for (const [colour, rx, ry, width, height] of WEAPONS[id]?.[size] ?? []) {
    ctx.fillStyle = colours[colour];
    ctx.fillRect(x + (flip ? WEAPON_SIZE[size].width - rx - width : rx) * scale, y + (middle + ry) * scale, width * scale, height * scale);
  }
  held.forEach((colour, i) => {
    const at = x + (flip ? WEAPON_SIZE[size].width - 5 - i * 5 : 1 + i * 5) * scale;
    const foot = y + (WEAPON_SIZE[size].height - 4) * scale;
    ctx.fillStyle = PALETTE.soot;
    ctx.fillRect(at - 1, foot - 1, 3 * scale + 2, 3 * scale + 2);
    ctx.fillStyle = colour;
    ctx.fillRect(at, foot, 3 * scale, 3 * scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(at, foot, scale, scale);
  });
}

type Run = readonly [letter: string, x: number, y: number, length: number];
/** The runs of one letter in each picture, found once: they are drawn in every frame. */
const runs = new Map<readonly string[], readonly Run[]>();
function runsOf(rows: readonly string[]): readonly Run[] {
  let found = runs.get(rows);
  if (!found) runs.set(rows, (found = rows.flatMap((row, y) => [...row.matchAll(/([a-z])\1*/g)].map(({ 0: run, index }): Run => [run[0], index, y, run.length]))));
  return found;
}

/** Draws rows of letters as pixels: each letter is a colour, and a dot is nothing. */
function drawRows(ctx: Ctx, rows: readonly string[], colours: Record<string, string>, x: number, y: number, flip = false): void {
  for (const [letter, from, dy, length] of runsOf(rows)) {
    ctx.fillStyle = colours[letter];
    ctx.fillRect(x + (flip ? rows[dy].length - from - length : from), y + dy, length, 1);
  }
}

const FLASK = ['..gg..', '..gg..', '.oooo.', 'owlllo', 'owlllo', 'ollllo', '.oooo.'];
export const drawFlask = (ctx: Ctx, x: number, y: number, full: boolean): void =>
  drawRows(ctx, FLASK, full ? { g: PALETTE.gold, o: '#8fd6e8', l: '#3f9fc4', w: '#ffffff' } : { g: '#4a4450', o: '#4a4450', l: '#15111a', w: '#15111a' }, x, y);

const SPARK = ['...g...', '...g...', '..www..', 'ggwwwgg', '..www..', '...g...', '...g...'];
export const drawSpark = (ctx: Ctx, x: number, y: number): void => drawRows(ctx, SPARK, { g: PALETTE.ember, w: '#ffe2a0' }, x, y);

/** A rising flame, for a get-up left. */
const FLAME = ['..e..', '.ee..', '.eee.', 'eegee', 'egwge', 'egwge', '.ege.'];
export const drawGetUp = (ctx: Ctx, x: number, y: number, left: boolean): void => drawRows(ctx, FLAME, left ? { e: PALETTE.ember, g: PALETTE.gold, w: '#ffffff' } : { e: '#3a3541', g: '#262129', w: '#262129' }, x, y);

/** The elf's head as his rig has it (`src/render/rig/elf.ts`), looking right: fair hair, a silver circlet with a green stone, a long ear, the hood down round his neck. */
const FACE = [
  '......oooooooooo....',
  '.....oyyyyyyyyyyo...',
  'oo..oyhhhhhhhhhyyo..',
  'oloooohhhhhhhhhhhyo.',
  'olllooohhhhhhhhhhho.',
  '.olllloccccccccccgo.',
  '..otlllloaaaaaaaago.',
  '...otlllllsssssslo..',
  '....ottllllssssssso.',
  '.....ottllssssweslo.',
  '.....odttlssssweslo.',
  '.....oddttssssssslso',
  '.....oddhssssssssslo',
  '.....oddhsssssstsso.',
  '.....odhhtsssttsso..',
  '....omommttssssso...',
  '...ommkkmmmttooo....',
  '..opppkkkkkmmmo.....',
  '.oppaapnkkkkkkmo....',
  '.opaaapnnnkkkkko....',
];
/** By `PlayerSlot.colour`: the hood, light, as it is and in shadow. */
const HOODS = [['#6fd08a', '#3f7d4e', '#25492f'], ['#ff7a55', '#a8452f', '#64291c']] as const;
const LIVING = { y: '#ffe08a', h: '#dcb345', d: '#94702a', c: '#d5dfde', a: '#7d898c', g: '#7df0b0', l: '#ffdcb4', s: '#e2b48c', t: '#b27f5d', w: '#fdf6ea', e: '#173b36', p: '#bcc7c6' };
const FELLED = { y: '#8f8894', h: '#6d6673', d: '#4a4450', c: '#8f8894', a: '#5d5763', g: '#6d6673', l: '#7d7684', s: '#5d5763', t: '#4a4450', w: '#4a4450', e: '#262129', p: '#6d6673', m: '#5d5763', k: '#3a3541', n: '#262129' };
export function drawFace(ctx: Ctx, colour: number, x: number, y: number, flip = false, dull = false): void {
  const [m, k, n] = HOODS[colour] ?? HOODS[0];
  drawRows(ctx, FACE, { o: PALETTE.soot, ...(dull ? FELLED : { ...LIVING, m, k, n }) }, x, y, flip);
}
export const FACE_SIZE = 20;
