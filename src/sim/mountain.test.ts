// Stage four: the Marrowbound, and what hangs on a chain.
import { describe, expect, it } from 'vitest';
import { bots } from '../bots';
import { runStage } from '../bots/run';
import { difficulties } from '../data/difficulties';
import { fighters } from '../data/fighters';
import { patches } from '../data/patches';
import { stages } from '../data/stages';
import { HEART_CHAMBER } from '../data/stages/inside-the-mountain';
import { ROAD } from '../data/tuning';
import { heartNow } from '../watch';
import { arrive, hangingOf, holdsRoad, returnToBeacon } from '.';
import { worldOf } from './create';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter } from './types';

const def = fighters.get('marrowbound');
const bound = def.bound!;
const road = stages.get('inside-the-mountain');

/** One in the wall, `ahead` of an elf that can take anything, on a screen that stays where it is. */
function hung(ahead: number): { w: TestWorld; f: Fighter } {
  const w = makeWorld();
  w.state.stage.locked = true;
  Object.assign(w.elf(), { health: 1e6, maxHealth: 1e6 });
  return { w, f: arrive(worldOf(w.state, w.events), { fighter: 'marrowbound', from: 'bound', x: w.elf().x + ahead, z: ROAD.depth }) };
}

describe('a Marrowbound', () => {
  it('hangs in the wall out of reach until somebody comes near, then tears itself free', () => {
    const { w, f } = hung(bound.wakes + 40);
    w.run(100);
    expect(f.action).toMatchObject({ kind: 'enter', step: 0 });
    expect(w.count('enemyEntered')).toBe(0);
    w.hold({ moveX: 1 }, 40);
    expect(w.all('enemyEntered')).toMatchObject([{ who: f.id, from: 'bound' }]);
    w.run(bound.tears);
    expect(f.action.kind).not.toBe('enter');
    expect(f.z).toBeLessThan(ROAD.depth - 10);
  });

  it('comes by itself in the end, so that no fight waits for ever', () => {
    const { w } = hung(bound.wakes + 40);
    w.run(bound.patience + 2);
    expect(w.count('enemyEntered')).toBe(1);
  });

  it('goes no further than its chains', () => {
    const { w, f } = hung(80);
    const { home } = f.memory;
    w.run(120);
    w.elf().x = home - 260 > 14 ? home - 260 : home + 260;
    for (let i = 0; i < 1500; i++) {
      w.run(1);
      expect(Math.abs(f.x - home)).toBeLessThanOrEqual(bound.leash + 0.01);
    }
  });

  it('is pulled back to where it hung when it is felled, leaves no pile, and holds nobody up', () => {
    const { w, f } = hung(80);
    w.run(200);
    Object.assign(f, { health: 1, x: w.elf().x + 26, z: w.elf().z, action: { kind: 'idle', step: 0 }, mind: null });
    w.elf().facing = 1;
    w.press({ light: true }).until('died');
    expect(holdsRoad(f)).toBe(false);
    w.run(def.falls!.steps - 4);
    expect(f.x).toBeCloseTo(f.memory.home, 0);
    expect(f.z).toBeCloseTo(ROAD.depth, 0);
    w.run(10);
    expect(w.state.fighters).not.toContain(f);
    expect(w.count('becamePile')).toBe(0);
  });

  it('brings its chain down along a line, which a step aside is out of, and swings it all round whoever comes close', () => {
    const struck = (attack: string, ahead: number, beside: number, facing: 1 | -1 = -1) => {
      const w = makeWorld();
      const f = w.put('marrowbound', { ahead, beside, mind: null, facing });
      f.action = { kind: 'attack', attack, by: 'own', link: 0, windup: def.attacks.find((a) => a.id === attack)!.windup, struck: [], step: 0 };
      return w.run(90).count('hit') > 0;
    };
    expect([struck('marrowbound.lash', 96, 0), struck('marrowbound.lash', 96, 16), struck('marrowbound.lash', 40, 0, 1)]).toEqual([true, false, false]);
    expect([struck('marrowbound.round', 50, 12), struck('marrowbound.round', 50, 12, 1), struck('marrowbound.round', 90, 0)]).toEqual([true, true, false]);
  });

  it('is seen in the wall before its fight, and after', () => {
    const w = makeWorld({ stage: road.id });
    const here = () => hangingOf(worldOf(w.state, []));
    // Those off the road hang there too.
    const all = [...road.encounters, ...road.sides!.map((e) => e.encounter)].flatMap((e) => e.waves.flatMap((v) => v.spawns.filter((s) => s.from === 'bound')));
    expect(here()).toHaveLength(all.length);
    expect(here().some((h) => h.spent)).toBe(false);
    const [first] = road.encounters;
    Object.assign(w.state.stage, { scroll: first.at });
    Object.assign(w.elf(), { x: first.at + 200, health: 1e6 });
    w.run(1);
    expect(here()).toHaveLength(all.length - 1);
    w.state.fighters = w.state.fighters.filter((f) => f.team === 'elves');
    w.run(1);
    expect(w.state.stage.cleared).toEqual([first.id]);
    expect(here().filter((h) => h.spent)).toMatchObject([{ x: first.at + first.waves[0].spawns[0].x! }]);
  });
});

describe('a chain that holds something open', () => {
  const chain = road.things.find((t) => t.id)!;
  const mouth = road.hazards!.find((h) => h.until === chain.id)!;
  const beside = () => {
    const w = makeWorld({ stage: road.id, beacon: 'furnace' });
    Object.assign(w.state.stage, { scroll: chain.x - 200, cleared: road.encounters.filter((e) => e.at < chain.x - 200).map((e) => e.id) });
    Object.assign(w.elf(), { x: chain.x - 26, z: 8, health: 1e6, maxHealth: 1e6 });
    return w;
  };
  const breaths = (w: TestWorld) => w.all('patchLaid').filter((e) => e.patch === 'breath').length;

  it('is cut from anywhere across the road, and what it held is over at once and for good', () => {
    const w = beside();
    w.until('patchLit', mouth.every * 2);
    expect(w.state.patches.some((p) => p.patch === 'breath')).toBe(true);
    for (let i = 0; i < 12 && !w.count('thingBroken'); i++) w.press({ light: true }).run(14);
    expect(w.all('thingBroken')).toMatchObject([{ thing: 'chain' }]);
    w.run(1);
    expect(w.state.patches.some((p) => p.patch === 'breath')).toBe(false);
    const before = breaths(w);
    w.run(mouth.every * 3);
    expect(breaths(w)).toBe(before);
    returnToBeacon(w.state);
    expect(w.state.things.some((t) => t.place === chain.id)).toBe(false);
  });

  it('is seen to breathe before anybody who walks straight up to the chain has cut it', () => {
    for (const { id: difficulty } of difficulties.all) {
      const w = makeWorld({ stage: road.id, beacon: 'furnace', difficulty });
      const from = mouth.between![0] - 40;
      Object.assign(w.state.stage, { scroll: from, cleared: road.encounters.filter((e) => e.at < from).map((e) => e.id) });
      Object.assign(w.elf(), { x: from + 230, z: 32, health: 1e6, maxHealth: 1e6 });
      const { play } = bots.get('learner');
      for (let i = 0; i < 1500 && !w.count('thingBroken'); i++) w.both([play(w.state, 0)], 1);
      expect(w.count('thingBroken')).toBe(1);
      expect(w.all('patchLit').filter((e) => e.patch === 'breath').length, difficulty).toBeGreaterThan(0);
    }
  });

  it('takes three quick cuts of the sword, no more', () => {
    const w = beside();
    for (let i = 0; i < 3; i++) w.press({ light: true }).run(12);
    expect(w.count('thingBroken')).toBe(1);
  });

  it('need not be cut: there is time to go by between two breaths, on Squire too', () => {
    const { shape, lives, warns } = patches.get('breath');
    const wide = shape.is === 'strip' ? shape.width + fighters.get('elf').size.width : 0;
    const steps = wide / fighters.get('elf').speed.along;
    for (const h of road.hazards!.filter((each) => each.patch === 'breath')) for (const { enemyWindup } of difficulties.all) expect(h.every - lives, `${warns * enemyWindup}`).toBeGreaterThan(steps * 1.5);
  });
});

it('the heart beats, faster and faster, until the last boss has fallen', () => {
  const w = makeWorld({ stage: road.id });
  const beats = road.parts.map((p) => {
    w.state.stage.scroll = p.from;
    return heartNow(w.state)!.every;
  });
  expect(beats).toEqual(beats.toSorted((a, b) => b - a));
  expect(beats.at(-1)).toBeLessThan(beats[0] / 2);
  w.state.stage.cleared = road.encounters.map((e) => e.id);
  expect(heartNow(w.state)).toBeNull();
  expect(heartNow(makeWorld().state)).toBeNull();
});

it('the last screen is empty for the King', () => {
  const { from, reins } = HEART_CHAMBER;
  expect(from).toBe(road.encounters.at(-1)!.at);
  for (const { x } of [...road.things, ...road.beacons, ...road.signs, ...road.hazards!]) expect(x! < from).toBe(true);
  for (const x of reins) expect(x > 60 && x < 420).toBe(true);
});

it('nobody is ever stuck in it: every bot, alone and in twos', { timeout: 240_000 }, () => {
  bots.all.forEach(({ id }, i) => {
    for (const { id: difficulty } of difficulties.all) {
      const players = Array.from({ length: 1 + (i % 2) }, () => ({ name: 'BOT', cls: 'cleric' }));
      const run = runStage({ stage: road.id, difficulty, seed: 40 + i, players }, id, { tries: 1 });
      expect(run.end, `${id}, ${difficulty}, at ${Math.round(run.reached)}`).not.toBe('stuck');
    }
  });
});
