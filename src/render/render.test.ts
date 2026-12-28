import { describe, expect, it } from 'vitest';
import { KEYS, keyName, labelFor } from '../core/bindings';
import { stages } from '../data/stages';
import { canDraw, measureText, wrapText } from './font';
import { fillPolygon } from './pixels';
import { spellSign, wordsFor } from './props/signs';
import { classes } from '../data/classes';
import type { Ctx } from './types';
import { fitScreen } from './view';

describe('the picture on the screen', () => {
  it('is as many whole steps larger as fit, and centred', () => {
    expect(fitScreen(1920, 1080, 1)).toEqual({ left: 0, top: 0, width: 1920, height: 1080 });
    expect(fitScreen(1366, 700, 1)).toEqual({ left: 203, top: 80, width: 960, height: 540 });
  });

  it('counts the pixels of the screen, not of the page', () => {
    const { width } = fitScreen(1280, 720, 1.5);
    expect((width * 1.5) / 480).toBe(4);
  });

  it('is made smaller only when it must be', () => expect(fitScreen(240, 400, 1).width).toBe(240));
});

describe('the font', () => {
  it('has every key a prompt may name', () => {
    for (const code of Object.values(KEYS).flatMap((t) => Object.values(t).flat())) expect(canDraw(keyName(code))).toBe(true);
    expect(canDraw('ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 .,!?\'":;-+/()%×←→↑↓')).toBe(true);
  });

  it('measures what it draws', () => {
    expect(measureText('AB')).toEqual({ width: 11, height: 7 });
    expect(measureText('AB', { scale: 3 })).toEqual({ width: 33, height: 21 });
    expect(measureText('').width).toBe(0);
  });

  it('breaks lines at words', () => {
    const lines = wrapText('the road goes on and on', 60);
    expect(lines.join(' ')).toBe('the road goes on and on');
    for (const line of lines) expect(measureText(line).width).toBeLessThanOrEqual(60);
  });
});

it('spells every sign with the keys of whoever reads it, in letters there are', () => {
  for (const { text } of stages.all.flatMap((s) => s.signs)) {
    const words = spellSign(wordsFor(text, classes.all.map((c) => c.id)), [(action) => labelFor(action, 'left'), (action) => labelFor(action, 'right')]);
    const keys = (key: number) => words.filter((w) => w.key === key).length;
    expect(keys(0)).toBeGreaterThan(0);
    expect(keys(1)).toBe(keys(0));
    for (const word of words) expect(word.text !== '' && canDraw(word.text) && !word.text.includes('{')).toBe(true);
  }
});

it('fills a polygon with whole pixels', () => {
  const rows: number[][] = [];
  const ctx = { fillStyle: '', fillRect: (...r: number[]) => rows.push(r) } as unknown as Ctx;
  fillPolygon(ctx, [[1, 1], [4, 1], [4, 3], [1, 3]], '#fff');
  expect(rows).toEqual([[1, 1, 3, 1], [1, 2, 3, 1]]);
});
