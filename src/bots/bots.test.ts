import { describe, expect, it } from 'vitest';
import { difficulties } from '../data/difficulties';
import { stages } from '../data/stages';
import { bots } from '.';
import { makeWorld } from '../sim/test-kit';
import { attackTimes, flowTimes, harmTable } from './harm';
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

describe('the claims of the fight, measured', () => {
  const rows = Object.fromEntries(harmTable().map((r) => [r.name, r]));
  const hit = rows['Hit'];

  it('mashing Hit fights well, and cuts that end in Big fight better by a fifth', () => {
    expect(rows['Hit Hit Hit, Big'].one).toBeGreaterThan(1.2 * hit.one);
    expect(rows['Hit Hit Hit, Big'].one).toBeLessThan(1.6 * hit.one);
  });

  it('against three side by side the sweep is worth far more than cuts', () => {
    expect(rows['Hit, Big'].three).toBeGreaterThan(1.4 * hit.three);
  });

  it('three cuts and the slam can go on for ever, and a sweep after every cut cannot', () => {
    expect(rows['Hit Hit Hit, Big'].stamina).toBeGreaterThan(40);
    expect(rows['Hit, Big'].stamina).toBe(0);
  });

  it('holding Hit is no way to fight somebody who stands beside him', () => {
    expect(rows['hold Hit'].one).toBeLessThan(rows['Hit Hit Hit, Big'].one);
  });

  it('the moves take the time they are meant to', () => {
    const times = Object.fromEntries(attackTimes().map((a) => [a.id, a]));
    for (const [id, impact, reach] of [['sword.light1', 0.1, 26], ['twinhead.sweep', 0.2, 34], ['twinhead.slam', 0.2, 70], ['twinhead.heavy', 0.6, 70], ['spear.lunge', 0.1, 60], ['spear.thrust', 0.1, 68]] as const) {
      expect(times[id].impact, id).toBeCloseTo(impact, 1);
      expect(times[id].reach, id).toBe(reach);
    }
    // Cuts, a blow, and cuts again: under a second, and no longer than the four cuts.
    const [cuts, ...ended] = flowTimes();
    for (const { flow, seconds } of ended) expect(seconds, flow).toBeLessThan(cuts.seconds);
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
