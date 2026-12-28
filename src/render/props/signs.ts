import type { Button, PromptAction } from '../../core/types';
import { classes } from '../../data/classes';
import type { ClassDef, SignPlace } from '../../data/types';
import { ROAD, SIGNS, VIEW } from '../../data/tuning';
import { elfOf, isAlive } from '../../sim';
import type { SimState } from '../../sim/types';
import { drawText, GLYPH_HEIGHT, measureText } from '../font';
import { drawTouchKey } from '../touch-key';
import type { RoadFrame } from '../types';
import { project } from '../view';

const WOOD = { board: '#6a4a38', light: '#8f6a4c', dark: '#33221d', post: '#2a1c1a', ink: '#f3e6c8', key: '#f0d596', keyInk: '#1a1013' };
/** The top of a key: for one player, and by colour where two share a sign. */
const KEYS = { alone: [WOOD.key, '#a98a52'], two: [['#a5dc9c', '#4f8a5b'], ['#f2a88a', '#a8452f']] } as const;
const WIDEST = 124;
const LINE = 13;

interface Spelled {
  text: string;
  /** Drawn as a key, of the reader who is so many in the list. Null for a plain word. */
  key: number | null;
  /** On a line of its own from here: where the second reader's keys for the same move begin. */
  breaks?: boolean;
}
interface Word extends Spelled {
  width: number;
}

/** `{meter}` and `{great}` are the reader's own: what his class calls its meter, and its great spell. With two readers of two classes, both. */
export function wordsFor(text: string, readers: ReadonlyArray<string>): string {
  const own = (of: (cls: ClassDef) => string) => [...new Set(readers.map((id) => of(classes.get(id))))].join(' OR ').toUpperCase();
  return text.replace('{meter}', own((c) => c.meter.name)).replace('{great}', own((c) => c.spells.great.name));
}

/** Puts each reader's keys into a sign's words: all of a move's for one reader, then for the other. Punctuation after a key is dropped: the key's own box is enough. */
export function spellSign(text: string, readers: ReadonlyArray<(action: PromptAction) => string>): Spelled[] {
  const spelled: Spelled[] = [];
  let run: Array<Button | 'move'> = [];
  const spell = () => {
    readers.forEach((label, key) => run.forEach((action, i) => spelled.push({ text: label(action), key, ...(run.length > 1 && key > 0 && i === 0 ? { breaks: true } : {}) })));
    run = [];
  };
  for (const word of text.split(' ')) {
    const found = word.match(/^\{(\w+)\}/);
    if (found) run.push(found[1] as Button | 'move');
    else spell(), spelled.push({ text: word, key: null });
  }
  spell();
  return spelled;
}

function layOut(words: readonly Spelled[]): Word[][] {
  const lines: Word[][] = [];
  let width = Infinity;
  for (const { text, key, breaks } of words) {
    const word = { text, key, width: measureText(text).width + (key === null ? 0 : 8) };
    if (breaks || width + 5 + word.width > WIDEST) {
      lines.push([]);
      width = -5;
    }
    lines.at(-1)!.push(word);
    width += 5 + word.width;
  }
  return lines;
}

const widthOf = (line: readonly Word[]) => line.reduce((sum, w) => sum + w.width + 5, -5);

/** Whoever is nearest a place, to be told what to press there. */
export function readerOf(state: SimState, x: number): number {
  const far = state.players.map((_, player) => {
    const elf = elfOf(state, player);
    return elf && isAlive(elf) ? Math.abs(elf.x - x) : Infinity;
  });
  return Math.max(0, far.indexOf(Math.min(...far)));
}

/** A board on two posts at the far side of the road. It fades once it has been heeded. */
export function drawSign({ ctx, state, camera, label }: RoadFrame, sign: SignPlace, heeded: number | null): void {
  const { x, y } = project(camera, sign.x, 0, ROAD.depth);
  const gone = heeded === null ? 0 : (state.step - heeded) / SIGNS.fade;
  if (gone >= 1 || x < -80 || x > VIEW.width + 80) return;
  const readers = state.players.flatMap((p, player) => (p.joined ? [player] : []));
  const lines = layOut(spellSign(wordsFor(sign.text, readers.map((player) => state.players[player].cls)), readers.map((player) => (action) => label(action, player))));
  const wide = Math.max(...lines.map(widthOf)) + 14;
  const high = lines.length * LINE + 7;
  const [left, top] = [Math.round(x - wide / 2), y - 58 - high];
  ctx.globalAlpha = 1 - gone;
  const rect = (rx: number, ry: number, w: number, h: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(rx, ry, w, h);
  };
  for (const post of [left + 9, left + wide - 14]) {
    rect(post, top + 4, 5, y - top - 4, WOOD.post);
    rect(post, top + 4, 1, y - top - 4, WOOD.dark);
  }
  rect(left - 1, top - 1, wide + 2, high + 2, WOOD.post);
  rect(left, top, wide, high, WOOD.board);
  rect(left, top, wide, 1, WOOD.light);
  // Two planks, with a nail at each corner.
  rect(left, top + Math.round(high / 2), wide, 1, WOOD.dark);
  for (const nx of [left + 2, left + wide - 4]) for (const ny of [top + 2, top + high - 4]) rect(nx, ny, 2, 2, WOOD.post);
  lines.forEach((line, i) => {
    let at = Math.round(x - widthOf(line) / 2);
    const ty = top + 7 + i * LINE;
    for (const word of line) {
      if (word.key !== null && !drawTouchKey(ctx, word.text, at, ty, word.width)) {
        const [face, foot] = readers.length > 1 ? KEYS.two[state.players[readers[word.key]].colour] : KEYS.alone;
        rect(at, ty - 3, word.width, GLYPH_HEIGHT + 6, WOOD.keyInk);
        rect(at + 1, ty - 2, word.width - 2, GLYPH_HEIGHT + 3, face);
        rect(at + 1, ty + GLYPH_HEIGHT + 1, word.width - 2, 1, foot);
        drawText(ctx, word.text, at + 4, ty, { colour: WOOD.keyInk });
      } else if (word.key === null) drawText(ctx, word.text, at, ty, { colour: WOOD.ink, shadow: WOOD.dark });
      at += word.width + 5;
    }
  });
  ctx.globalAlpha = 1;
}
