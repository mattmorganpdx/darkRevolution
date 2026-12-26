import { describe, expect, it } from 'vitest';
import { PILES } from '../data/crowd';
import { attacks } from '../data/attacks';
import { fighters } from '../data/fighters';
import { ROAD, VIEW } from '../data/tuning';
import type { EntryWay } from '../data/types';
import { arrive, dustPiles, isAlive, raiseAllPiles, willRise } from '.';
import { worldOf } from './create';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter } from './types';

const rules = (w: TestWorld) => worldOf(w.state, w.events);

/** Has the elf strike once with this attack, whatever its weapon and its chain. */
function strike(w: TestWorld, id: string): TestWorld {
  const def = attacks.get(id);
  w.elf().action = { kind: 'attack', attack: id, by: 'light', link: 0, windup: def.windup, step: 0, struck: [] };
  return w.run(def.steps);
}
const CRUSH = 'twinhead.heavy';

describe('a guard', () => {
  function guarding(facing: 1 | -1 = -1) {
    const w = makeWorld();
    const foe = w.put('blade', { ahead: 28, mind: null, facing });
    Object.assign(foe, { action: { kind: 'guard', step: 0 }, mind: 'blade', memory: { until: 1e6 }, turn: { mine: false, left: 1e6 } });
    w.state.pace[0].quiet = -1e6;
    return { w, foe };
  }

  it('takes a quarter of a cut and of a thrust from the front, and does not move', () => {
    for (const id of ['sword.light1', 'spear.light1']) {
      const { w, foe } = guarding();
      const { x, health } = foe;
      strike(w, id);
      expect(w.count('hit')).toBe(0);
      expect(w.all('guarded')).toMatchObject([{ whom: foe.id, attack: id, dir: 1 }]);
      expect(foe.health).toBe(health - Math.round(Math.round(attacks.get(id).harm * (fighters.get('blade').takes[attacks.get(id).kind] ?? 1)) / 4));
      expect(foe).toMatchObject({ x, action: { kind: 'guard' } });
    }
  });

  it('is broken by a hit from behind, and by a crushing one from the front', () => {
    for (const [facing, id] of [[1, 'sword.light1'], [-1, CRUSH]] as const) {
      const { w, foe } = guarding(facing);
      const def = attacks.get(id);
      strike(w, id);
      expect(w.count('guarded')).toBe(0);
      expect(w.count('hit')).toBe(1);
      expect(foe.health).toBeLessThanOrEqual(foe.maxHealth - def.harm);
      expect(foe.action.kind).not.toBe('guard');
      if (!def.knocksDown) expect(w.count('staggered')).toBe(1);
    }
  });

  it('cannot be what fells it', () => {
    const { w, foe } = guarding();
    foe.health = 1;
    strike(w, 'sword.light1');
    expect(foe.health).toBe(1);
  });
});

describe('a Blackbone that falls', () => {
  function fell({ difficulty = 'knight', with: id = 'sword.light1', ...rest }: Partial<Fighter> & { difficulty?: string; with?: string } = {}) {
    const w = makeWorld({ difficulty });
    const foe = w.put('knifer', { ahead: 26, mind: null, health: 1, ...rest });
    strike(w, id);
    expect(w.count('died')).toBe(1);
    return { w, foe };
  }

  it('is a pile, and gets up once with half its health', () => {
    const { w, foe } = fell();
    expect(w.all('becamePile')).toMatchObject([{ who: foe.id, rises: true }]);
    expect(willRise(foe)).toBe(true);
    w.until('roseAgain', PILES.knits);
    expect(foe).toMatchObject({ health: foe.maxHealth / 2, hasRisen: true });
    w.run(PILES.rise);
    expect(foe.action.kind).toBe('idle');

    Object.assign(foe, { health: 1, x: w.elf().x + 26 });
    strike(w, 'sword.light1');
    expect(w.all('becamePile')[1]).toMatchObject({ rises: false });
    w.run(PILES.lies);
    expect(w.state.fighters).toEqual([w.elf()]);
    expect(w.count('roseAgain')).toBe(1);
  });

  it('stays down on Squire', () => {
    const { w } = fell({ difficulty: 'squire' });
    w.run(PILES.knits + PILES.lies);
    expect(w.count('roseAgain')).toBe(0);
    expect(w.state.fighters).toHaveLength(1);
  });

  it('stays down if it was crushed', () => {
    const { w } = fell({ with: CRUSH });
    w.run(PILES.knits + PILES.lies);
    expect(w.all('becamePile')).toMatchObject([{ rises: false }]);
    expect(w.count('roseAgain')).toBe(0);
  });

  it('stays down if its pile is hit, but not by the blow that felled it', () => {
    const { w, foe } = fell();
    expect(w.count('pileDestroyed')).toBe(0);
    w.run(PILES.settles);
    foe.x = w.elf().x + 26;
    strike(w, 'sword.light1');
    expect(w.all('pileDestroyed')).toMatchObject([{ who: foe.id, dust: false }]);
    expect(w.count('hit')).toBe(1);
    expect(willRise(foe)).toBe(false);
    w.run(PILES.lies);
    expect(w.count('roseAgain')).toBe(0);
    expect(w.state.fighters).toHaveLength(1);
  });

  it('is dust if something holy reaches its pile', () => {
    const { w, foe } = fell();
    expect(dustPiles(rules(w), { x: foe.x + 100, z: foe.z }, 60)).toBe(0);
    expect(dustPiles(rules(w), { x: foe.x + 40, z: foe.z }, 60)).toBe(1);
    expect(w.all('pileDestroyed')).toMatchObject([{ who: foe.id, dust: true }]);
    expect(raiseAllPiles(rules(w))).toBe(0);
    expect(w.run(PILES.knits).count('roseAgain')).toBe(0);
  });

  it('is dust, not staggered, when a Dawnburst reaches its pile', () => {
    const { w, foe } = fell();
    w.run(PILES.settles);
    w.state.players[0].faith = 100;
    w.press({ power: true });
    expect(w.until('pileDestroyed')).toMatchObject({ who: foe.id, dust: true });
    expect(w.count('staggered')).toBe(0);
    expect(w.state.fighters).toEqual([w.elf()]);
  });

  it('gets up for a boss however it fell, on any difficulty', () => {
    for (const how of [{ difficulty: 'squire' }, { with: CRUSH }, { hasRisen: true }]) {
      const { w, foe } = fell(how);
      expect(willRise(foe)).toBe(false);
      expect(raiseAllPiles(rules(w))).toBe(1);
      w.run(PILES.rise);
      expect(isAlive(foe)).toBe(true);
      expect(w.count('roseAgain')).toBe(1);
    }
  });
});

describe('arriving', () => {
  it.each(['left', 'right', 'ground', 'wall'] as EntryWay[])('by way of %s, it is out of reach until it is there', (from) => {
    const w = makeWorld();
    w.state.stage.locked = true;
    const foe = arrive(rules(w), { fighter: 'knifer', from, x: 200, z: w.elf().z });
    expect(w.all('enemyEntered')).toMatchObject([{ who: foe.id, from }]);
    let steps = 0;
    while (foe.action.kind === 'enter' && steps++ < 200) {
      // Wherever it is, the elf is beside it, striking.
      Object.assign(w.elf(), { x: foe.x - 20, facing: 1 });
      if (w.elf().action.kind !== 'attack') w.elf().action = { kind: 'attack', attack: 'sword.light1', by: 'light', link: 0, windup: 5, step: 0, struck: [] };
      expect(w.count('hit')).toBe(0);
      expect(foe.turn.mine).toBe(false);
      w.run(1);
    }
    expect(steps).toBeLessThan(120);
    expect(foe.y).toBe(0);
    expect(foe.x).toBeGreaterThan(w.state.stage.scroll + ROAD.margin);
    expect(foe.x).toBeLessThan(w.state.stage.scroll + VIEW.width - ROAD.margin);
  });

  it('never comes up on top of a player', () => {
    const w = makeWorld();
    const { x, z } = w.elf();
    expect(Math.abs(arrive(rules(w), { fighter: 'knifer', from: 'ground', x: x + 5, z }).x - x)).toBeGreaterThan(40);
  });
});
