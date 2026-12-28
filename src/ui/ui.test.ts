import { describe, expect, it } from 'vitest';
import { NOTHING_PRESSED, type MenuInput } from '../core/types';
import { classes } from '../data/classes';
import { difficulties } from '../data/difficulties';
import { fighters } from '../data/fighters';
import { gifts } from '../data/gifts';
import { stages } from '../data/stages';
import { measureText } from '../render/font';
import { canForge } from '../render/forge';
import { makeWorld } from '../sim/test-kit';
import { drawWeapon } from './icons';
import { enterName } from './name-entry';
import { bossOf, resultsOf, weaponsOf, strikingOf } from './readout';
import type { Ctx } from '../render/types';

describe('a name', () => {
  const after = (name: string, menu: Partial<MenuInput>) => enterName(name, { ...NOTHING_PRESSED, ...menu }, 10);

  it('is typed, in capitals, and no longer than it may be', () => {
    expect(after('', { typed: 'moss' })).toBe('MOSS');
    expect(after('MOSS', { typed: ' the elder' })).toBe('MOSS THE E');
    expect(after('MOSS', { erased: 2 })).toBe('MO');
    expect(after('', { erased: 3 })).toBe('');
    expect(after('', { typed: '  é' })).toBe('E');
    expect(after('', { typed: 'щa' })).toBe('A');
  });

  it('is spelled with arrows alone', () => {
    let name = after('', { up: true });
    expect(name).toBe('A');
    name = after(name, { up: true });
    name = after(name, { right: true });
    name = after(name, { down: true });
    expect(name).toBe('BZ');
    expect(after(name, { left: true })).toBe('B');
  });
});

it('has a large letter for everything it writes large', () => {
  const words = [...[...classes.all, ...difficulties.all, ...stages.all, ...gifts.all, ...fighters.all.filter((f) => f.boss)].map((d) => d.name), ...fighters.all.flatMap((f) => f.epitaph ?? [])];
  for (const text of [...words, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 ?!:']) expect(canForge(text), text).toBe(true);
});

it('has room for what a gift does, with two choosing side by side', () => {
  for (const { line } of gifts.all) expect(measureText(line).width, line).toBeLessThanOrEqual(216);
});

it('has a picture of every weapon the elf carries', () => {
  for (const weapon of fighters.get('elf').weapons) {
    let drawn = 0;
    const ctx = { fillStyle: '', fillRect: () => drawn++ } as unknown as Ctx;
    drawWeapon(ctx, weapon, 0, 0, 'large');
    drawWeapon(ctx, weapon, 0, 0, 'small');
    expect(drawn).toBeGreaterThan(8);
  }
});

it('reads the weapons, always in their places, and a boss', () => {
  const w = makeWorld();
  expect(strikingOf(w.elf())).toBeNull();
  w.strike('twinhead.sweep');
  expect(strikingOf(w.elf())).toBe('twinhead');
  expect(weaponsOf(w.elf())).toEqual(['sword', 'twinhead']);
  expect(bossOf(w.state)).toBeNull();
  const boss = w.put('grusk', { mind: null });
  boss.health = boss.maxHealth / 2;
  expect(bossOf(w.state)).toMatchObject({ health: 0.5, poise: 1 });
});

it('adds up both players, and what came before the Beacon', () => {
  const { state } = makeWorld({ players: 2 });
  state.step = 100;
  state.sparks = 90;
  state.players[0].tally = { ...state.players[0].tally, falls: 1, hits: { sword: 5, spear: 4 } };
  const card = resultsOf(state, { steps: 50, tallies: [{ falls: 2, combo: 12, hits: { spear: 3 } }], sparks: 60 });
  // Of the Sparks, only what this stage has given.
  expect(card).toMatchObject({ time: 150, falls: 3, combo: 12, sparks: 30 });
  expect(card.players.map((p) => p.weapon)).toEqual(['spear', null]);
});
