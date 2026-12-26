// A small font, drawn in code. All words in the game are drawn with it.
import type { Ctx } from './types';

/** Rows from the top, a bit for each pixel. As wide as they are long. Letters that hang below the line have nine rows. */
const GLYPHS: Record<string, string> = {
  'A': '01110 10001 10001 11111 10001 10001 10001',
  'B': '11110 10001 10001 11110 10001 10001 11110',
  'C': '01110 10001 10000 10000 10000 10001 01110',
  'D': '11110 10001 10001 10001 10001 10001 11110',
  'E': '11111 10000 10000 11110 10000 10000 11111',
  'F': '11111 10000 10000 11110 10000 10000 10000',
  'G': '01110 10001 10000 10111 10001 10001 01110',
  'H': '10001 10001 10001 11111 10001 10001 10001',
  'I': '111 010 010 010 010 010 111',
  'J': '00111 00010 00010 00010 00010 10010 01100',
  'K': '10001 10010 10100 11000 10100 10010 10001',
  'L': '10000 10000 10000 10000 10000 10000 11111',
  'M': '10001 11011 10101 10101 10001 10001 10001',
  'N': '10001 11001 11001 10101 10011 10011 10001',
  'O': '01110 10001 10001 10001 10001 10001 01110',
  'P': '11110 10001 10001 11110 10000 10000 10000',
  'Q': '01110 10001 10001 10001 10101 10010 01101',
  'R': '11110 10001 10001 11110 10100 10010 10001',
  'S': '01111 10000 10000 01110 00001 00001 11110',
  'T': '11111 00100 00100 00100 00100 00100 00100',
  'U': '10001 10001 10001 10001 10001 10001 01110',
  'V': '10001 10001 10001 10001 10001 01010 00100',
  'W': '10001 10001 10001 10101 10101 11011 10001',
  'X': '10001 10001 01010 00100 01010 10001 10001',
  'Y': '10001 10001 01010 00100 00100 00100 00100',
  'Z': '11111 00001 00010 00100 01000 10000 11111',
  'a': '00000 00000 01110 00001 01111 10001 01111',
  'b': '10000 10000 11110 10001 10001 10001 11110',
  'c': '0000 0000 0111 1000 1000 1000 0111',
  'd': '00001 00001 01111 10001 10001 10001 01111',
  'e': '00000 00000 01110 10001 11111 10000 01110',
  'f': '0011 0100 1110 0100 0100 0100 0100',
  'g': '00000 00000 01111 10001 10001 10001 01111 00001 01110',
  'h': '10000 10000 11110 10001 10001 10001 10001',
  'i': '1 0 1 1 1 1 1',
  'j': '01 00 01 01 01 01 01 01 10',
  'k': '1000 1000 1001 1010 1100 1010 1001',
  'l': '10 10 10 10 10 10 01',
  'm': '00000 00000 11010 10101 10101 10101 10101',
  'n': '00000 00000 11110 10001 10001 10001 10001',
  'o': '00000 00000 01110 10001 10001 10001 01110',
  'p': '00000 00000 11110 10001 10001 10001 11110 10000 10000',
  'q': '00000 00000 01111 10001 10001 10001 01111 00001 00001',
  'r': '0000 0000 1011 1100 1000 1000 1000',
  's': '0000 0000 0111 1000 0110 0001 1110',
  't': '0100 0100 1110 0100 0100 0100 0011',
  'u': '00000 00000 10001 10001 10001 10001 01111',
  'v': '00000 00000 10001 10001 10001 01010 00100',
  'w': '00000 00000 10001 10001 10101 10101 01010',
  'x': '00000 00000 10001 01010 00100 01010 10001',
  'y': '00000 00000 10001 10001 10001 10001 01111 00001 01110',
  'z': '00000 00000 11111 00010 00100 01000 11111',
  '0': '01110 10001 10011 10101 11001 10001 01110',
  '1': '010 110 010 010 010 010 111',
  '2': '01110 10001 00001 00110 01000 10000 11111',
  '3': '11110 00001 00001 01110 00001 00001 11110',
  '4': '00010 00110 01010 10010 11111 00010 00010',
  '5': '11111 10000 11110 00001 00001 10001 01110',
  '6': '00110 01000 10000 11110 10001 10001 01110',
  '7': '11111 00001 00010 00100 01000 01000 01000',
  '8': '01110 10001 10001 01110 10001 10001 01110',
  '9': '01110 10001 10001 01111 00001 00010 01100',
  ' ': '000 000 000 000 000 000 000',
  '.': '0 0 0 0 0 0 1',
  ',': '00 00 00 00 00 01 10',
  '!': '1 1 1 1 1 0 1',
  '?': '01110 10001 00001 00110 00100 00000 00100',
  "'": '1 1 0 0 0 0 0',
  '"': '101 101 000 000 000 000 000',
  ':': '0 0 1 0 0 1 0',
  ';': '00 00 01 00 00 01 10',
  '-': '000 000 000 111 000 000 000',
  '+': '00000 00100 00100 11111 00100 00100 00000',
  '/': '001 001 010 010 010 100 100',
  '(': '01 10 10 10 10 10 01',
  ')': '10 01 01 01 01 01 10',
  '%': '11001 11001 00010 00100 01000 10011 10011',
  '=': '000 000 111 000 111 000 000',
  '*': '00000 10101 01110 11111 01110 10101 00000',
  '&': '01100 10010 10100 01000 10101 10010 01101',
  '[': '11 10 10 10 10 10 11',
  ']': '11 01 01 01 01 01 11',
  '<': '001 010 100 100 100 010 001',
  '>': '100 010 001 001 001 010 100',
  '_': '00000 00000 00000 00000 00000 00000 11111',
  '×': '000 000 101 010 101 000 000',
  '←': '00000 00100 01000 11111 01000 00100 00000',
  '→': '00000 00100 00010 11111 00010 00100 00000',
  '↑': '00100 01110 10101 00100 00100 00100 00000',
  '↓': '00000 00100 00100 00100 10101 01110 00100',
};

export const GLYPH_HEIGHT = 7;
const LINE_HEIGHT = 10;

export interface TextOptions {
  colour?: string;
  /** Whole. 1 if left out. */
  scale?: number;
  /** Which part of the text `x` is. */
  align?: 'left' | 'center' | 'right';
  /** Colour of a shadow one pixel down and right. */
  shadow?: string;
  /** Pixels between letters, before scaling. 1 if left out. */
  spacing?: number;
}

interface Glyph {
  width: number;
  /** Runs of pixels: x, y, length. */
  runs: Array<[number, number, number]>;
}

const glyphs = new Map<string, Glyph>(
  Object.entries(GLYPHS).map(([letter, art]) => {
    const rows = art.split(' ');
    const runs = rows.flatMap((row, y) => [...row.matchAll(/1+/g)].map((m): [number, number, number] => [m.index, y, m[0].length]));
    return [letter, { width: rows[0].length, runs }];
  }),
);

/** Accents are dropped, and what there is no glyph for is a question mark. */
const spelled = new Map<string, Glyph[]>();
function spell(text: string): Glyph[] {
  const known = spelled.get(text);
  if (known) return known;
  // Numbers that climb would fill it for ever.
  if (spelled.size > 500) spelled.clear();
  const plain = text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...');
  const letters = [...plain.normalize('NFD').replace(/\p{M}/gu, '')].map((letter) => glyphs.get(letter) ?? glyphs.get('?')!);
  spelled.set(text, letters);
  return letters;
}

export const canDraw = (text: string): boolean => [...text].every((letter) => glyphs.has(letter));

/** The size of one line, in pixels. */
export function measureText(text: string, { scale = 1, spacing = 1 }: TextOptions = {}): { width: number; height: number } {
  const letters = spell(text);
  const width = letters.reduce((sum, g) => sum + g.width + spacing, 0) - (letters.length ? spacing : 0);
  return { width: width * scale, height: GLYPH_HEIGHT * scale };
}

/** Draws one line. `y` is its top. */
export function drawText(ctx: Ctx, text: string, x: number, y: number, options: TextOptions = {}): void {
  const { colour = '#d9d0bd', scale = 1, align = 'left', shadow, spacing = 1 } = options;
  const { width } = measureText(text, options);
  const left = Math.round(align === 'left' ? x : align === 'center' ? x - width / 2 : x - width);
  const letters = spell(text);
  const pass = (dx: number, fill: string) => {
    ctx.fillStyle = fill;
    let at = left + dx;
    for (const { width: wide, runs } of letters) {
      for (const [rx, ry, length] of runs) ctx.fillRect(at + rx * scale, Math.round(y) + dx + ry * scale, length * scale, scale);
      at += (wide + spacing) * scale;
    }
  };
  if (shadow) pass(scale, shadow);
  pass(0, colour);
}

/** Breaks text into lines no wider than this. */
export function wrapText(text: string, width: number, options: TextOptions = {}): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && measureText(longer, options).width <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** Draws text over as many lines as it needs. Gives back the y below the last. */
export function drawParagraph(ctx: Ctx, text: string, x: number, y: number, width: number, options: TextOptions = {}): number {
  const step = LINE_HEIGHT * (options.scale ?? 1);
  wrapText(text, width, options).forEach((line, i) => drawText(ctx, line, x, y + i * step, options));
  return y + wrapText(text, width, options).length * step;
}
