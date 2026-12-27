import { describe, expect, it } from 'vitest';
import { missiles } from '../data/missiles';
import { ROAD } from '../data/tuning';
import { worldOf } from './create';
import { beginAttack } from './fighter';
import { throwMissile, type Throw } from './missiles';
import { makeWorld, type TestWorld } from './test-kit';

const world = (w: TestWorld) => worldOf(w.state, w.events);
/** From so far ahead of the elf, at the height of his chest, towards him. */
const loose = (w: TestWorld, id = 'arrow', { ahead = 120, up = 26, ...more }: Partial<Throw> & { ahead?: number; up?: number } = {}) =>
  throwMissile(world(w), id, { from: { x: w.elf().x + ahead, y: up, z: w.elf().z }, dir: -1, ...more });

describe('an arrow', () => {
  it('hits whoever it reaches, once, and is gone', () => {
    const w = makeWorld();
    loose(w);
    const hit = w.until('hit');
    expect(hit).toMatchObject({ who: null, whom: w.elf().id, attack: 'arrow', kind: 'pierce', weapon: null, dir: -1, harm: missiles.get('arrow').harm });
    expect(w.all('missileEnded')).toMatchObject([{ how: 'hit' }]);
    expect(w.state.missiles).toEqual([]);
    w.run(60);
    expect(w.count('hit')).toBe(1);
  });

  it('goes past somebody in another lane', () => {
    const w = makeWorld();
    throwMissile(world(w), 'arrow', { from: { x: w.elf().x + 120, y: 26, z: w.elf().z + 16 }, dir: -1 });
    w.run(200);
    expect(w.count('hit')).toBe(0);
    expect(w.state.missiles).toEqual([]);
  });

  it('is rolled through', () => {
    const w = makeWorld();
    const m = loose(w);
    while (m.x - w.elf().x > 45) w.run(1);
    w.press({ roll: true, moveX: 1 }).run(60);
    expect(w.count('hit')).toBe(0);
  });

  it('is stopped by a rock, and not by a barrel', () => {
    for (const [thing, how] of [['stone', 'rock'], ['barrel', 'hit']] as const) {
      const w = makeWorld();
      w.state.things.push({ id: 900, thing, x: w.elf().x + 60, z: w.elf().z, health: null, holds: null });
      loose(w);
      expect(w.until('missileEnded').how).toBe(how);
      expect(w.count('hit')).toBe(how === 'hit' ? 1 : 0);
    }
  });

  it('is knocked down by the Twinhead, and not by the sword', () => {
    const swing = (weapon: string, early: number) => {
      const w = makeWorld();
      w.elf().weapon = weapon;
      const m = loose(w, 'arrow', { ahead: 200 });
      while (m.x - w.elf().x > early) w.run(1);
      w.press({ light: true }).run(60);
      return w.all('missileEnded')[0].how;
    };
    expect(swing('twinhead', 100)).toBe('hit');
    expect(swing('twinhead', 150)).toBe('struck');
    expect(swing('sword', 50)).toBe('hit');
  });

  it('leaves its own side alone', () => {
    const w = makeWorld();
    w.put('blade', { ahead: 60, mind: null });
    loose(w);
    expect(w.until('hit').whom).toBe(w.elf().id);
  });

  it('is held by a guard from the front', () => {
    const w = makeWorld();
    const foe = w.put('blade', { ahead: 70, action: { kind: 'guard', step: 0 }, memory: { until: 1e9 }, turn: { mine: false, left: 1e6 } });
    throwMissile(world(w), 'arrow', { from: { x: foe.x - 40, y: 26, z: foe.z }, dir: 1, by: w.elf() });
    expect(w.until('guarded')).toMatchObject({ who: w.elf().id, attack: 'arrow' });
    expect(w.count('hit')).toBe(0);
  });
});

describe('a gob of fire', () => {
  it('comes down where its target stood, and burns there', () => {
    const w = makeWorld();
    const { x, z } = w.elf();
    loose(w, 'gob', { ahead: 150, up: 40, to: { x, z } });
    w.elf().z = z > ROAD.depth / 2 ? 4 : ROAD.depth - 4;
    const { how, at } = w.until('missileEnded');
    expect(how).toBe('ground');
    expect(Math.abs(at.x - x)).toBeLessThan(8);
    expect(Math.abs(at.z - z)).toBeLessThan(3);
    expect(w.all('patchLaid')).toMatchObject([{ patch: 'embers' }]);
  });
});

describe('an attack that makes something', () => {
  it('throws it once, at its step, however the wind-up is stretched', () => {
    for (const difficulty of ['knight', 'squire']) {
      const w = makeWorld({ difficulty });
      const foe = w.put('varn', { ahead: 160, mind: null, target: w.elf().id });
      beginAttack(worldOf(w.state, w.events), foe, 'varn.lance', 'own');
      const [{ windup }] = w.all('attackStarted');
      const from = w.state.step;
      const thrown = w.until('missileThrown');
      expect(thrown.who).toBe(foe.id);
      expect(Math.abs(w.state.step - from - windup)).toBeLessThanOrEqual(1);
      w.run(60);
      expect(w.count('missileThrown')).toBe(1);
      expect(JSON.parse(JSON.stringify(w.state))).toEqual(w.state);
    }
  });
});
