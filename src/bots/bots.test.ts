import { describe, expect, it } from 'vitest';
import { difficulties } from '../data/difficulties';
import { stages } from '../data/stages';
import { bots } from '.';
import { PLAYERS } from '../data/tuning';
import { makeWorld } from '../sim/test-kit';
import { attackTimes, chainTimes, harmTable } from './harm';
import { runStage } from './run';

const players = [{ name: 'BOT', cls: 'cleric' }];

it('a bot plays the empty yard to its end', () => {
  expect(runStage({ stage: 'yard', difficulty: 'knight', seed: 1, players }, 'masher')).toMatchObject({ end: 'cleared', falls: 0 });
});

it('every bot gets somewhere on the road, on either difficulty', () => {
  for (const { id: bot } of bots.all) {
    for (const { id: difficulty } of difficulties.all) {
      const run = runStage({ stage: 'cinder-road', difficulty, seed: 1, players }, bot, { most: 60 * 120 });
      expect(run.reached).toBeGreaterThan(0);
      expect(['cleared', 'fallen', 'stuck']).toContain(run.end);
    }
  }
});

describe('the claims of the weapons, measured', () => {
  const rows = Object.fromEntries(harmTable().map((r) => [r.name, r]));
  const { sword, spear, twinhead, swapper } = rows;

  it('against one: the sword, then the spear, then the Twinhead', () => {
    expect(sword.one).toBeGreaterThan(spear.one);
    expect(spear.one).toBeGreaterThan(twinhead.one);
  });

  it('against three side by side: the Twinhead, by far', () => {
    expect(twinhead.three).toBeGreaterThan(1.5 * Math.max(sword.three, spear.three));
  });

  it('a swap strike at the end of every chain is worth a quarter more than the best weapon alone, and costs no stamina', () => {
    expect(swapper.one).toBeGreaterThanOrEqual(1.25 * Math.max(sword.one, spear.one, twinhead.one));
    expect(swapper.stamina).toBe(PLAYERS.stamina);
  });

  it('the attacks take the time they are meant to', () => {
    const times = Object.fromEntries(attackTimes().map((a) => [a.id, a]));
    for (const [weapon, light, heavy, reach] of [['sword', 0.1, 0.3, 26], ['twinhead', 0.35, 0.6, 34], ['spear', 0.2, 0.4, 52]] as const) {
      expect(times[`${weapon}.light1`].impact).toBeCloseTo(light, 1);
      expect(times[`${weapon}.heavy`].impact).toBeCloseTo(heavy, 1);
      expect(times[`${weapon}.light1`].reach).toBe(reach);
    }
    for (const [i, seconds] of [1, 1.3, 1.1].entries()) expect(chainTimes()[i].seconds).toBeCloseTo(seconds, 1);
  });
});

it('the careful one rolls when a blow is about to land, and is hit less for it', () => {
  const taken = (bot: string) => {
    const w = makeWorld();
    w.put('grusk', { ahead: 60, health: 1e6, maxHealth: 1e6 });
    w.elf().health = 1e6;
    for (let i = 0; i < 3600; i++) w.both([bots.get(bot).play(w.state, 0)], 1);
    return { hits: w.all('hit').filter((e) => e.whom === w.elf().id).length, rolls: w.count('rolled') };
  };
  const [masher, careful] = [taken('masher'), taken('careful')];
  expect(masher.rolls).toBe(0);
  expect(careful.rolls).toBeGreaterThan(0);
  expect(careful.hits).toBeLessThan(masher.hits * 0.6);
});

it.each([1, 2])('a bot plays the whole Cinder Road, with %i playing', (many) => {
  const setup = { stage: 'cinder-road', difficulty: 'squire', seed: 3, players: Array.from({ length: many }, () => players[0]) };
  const { end, met, parts, state } = runStage(setup, 'masher', { tries: 10 });
  expect(end).toBe('cleared');
  expect(met! / 60).toBeLessThan(40);
  expect(Object.values(parts).every((steps) => steps > 0)).toBe(true);
  expect(state.stage.lit).toEqual(stages.get('cinder-road').beacons.map((b) => b.id));
  expect(state.sparks).toBeGreaterThan(0);
});
