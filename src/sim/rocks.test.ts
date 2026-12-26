import { describe, expect, it } from 'vitest';
import { runStage } from '../bots/run';
import { bots } from '../bots';
import { things } from '../data/things';
import { ROAD } from '../data/tuning';
import { returnToBeacon } from '.';
import { worldOf } from './create';
import { beginAttack } from './fighter';
import { hurtBox, overlap } from './boxes';
import { boxOfThing, rocksOf } from './rocks';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter } from './types';

const stone = (w: TestWorld, ahead: number, beside = 0) => {
  const rock = { id: w.state.nextId++, thing: 'stone', x: w.elf().x + ahead, z: Math.max(6, Math.min(58, w.elf().z + beside)), health: null, holds: null, rams: 0 };
  w.state.things.push(rock);
  return rock;
};
const inRock = (w: TestWorld, f: Fighter) => rocksOf(w.state).some((r) => {
  const [a, b] = [boxOfThing(r), hurtBox(f)];
  return overlap(a, { ...b, x0: b.x0 + 0.1, x1: b.x1 - 0.1, z0: b.z0 + 0.1, z1: b.z1 - 0.1 });
});

describe('a rock', () => {
  it('stops whoever walks or rolls into it, from every side, and lets them slide along', () => {
    for (const [moveX, moveZ] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]] as const) {
      const w = makeWorld();
      Object.assign(w.elf(), { z: 32 });
      const rock = stone(w, 0);
      Object.assign(w.elf(), { x: rock.x - moveX * 40, z: 32 - moveZ * 22 });
      for (let i = 0; i < 80; i++) {
        w.hold({ moveX, moveZ, roll: i === 20 }, 1);
        expect(inRock(w, w.elf())).toBe(false);
      }
      const slid = moveX && moveZ ? w.elf().x > rock.x + 20 || w.elf().z > rock.z + 9 : true;
      expect(slid).toBe(true);
    }
  });

  it('is not harmed by weapons, and does not stop them', () => {
    const w = makeWorld();
    const rock = stone(w, 24);
    const foe = w.put('knifer', { ahead: 46, mind: null });
    w.elf().weapon = 'spear';
    w.press({ light: true }).run(30);
    expect([w.count('thingHit'), w.count('hit')]).toEqual([0, 1]);
    expect(foe.health).toBeLessThan(foe.maxHealth);
    expect(w.state.things).toContain(rock);
  });

  it('lets out somebody who is thrown or put inside it', () => {
    const w = makeWorld();
    const rock = stone(w, 60);
    const foe = w.put('knifer', { x: rock.x + 2, z: rock.z, mind: null });
    w.run(30);
    expect(inRock(w, foe)).toBe(false);
  });
});

describe('a charge into a rock', () => {
  const ram = (difficulty: string) => {
    const w = makeWorld({ difficulty });
    Object.assign(w.elf(), { x: 330, z: 32 });
    const rock = stone(w, -60);
    const grusk = w.put('grusk', { x: 160, z: 32, facing: 1, mind: null });
    const charge = () => {
      Object.assign(grusk, { x: 160, facing: 1, action: { kind: 'idle', step: 0 } });
      beginAttack(worldOf(w.state, w.events), grusk, 'grusk.charge', 'own');
    };
    return { w, rock, grusk, charge };
  };

  it('ends there, staggers him, and is told of once', () => {
    const { w, rock, grusk, charge } = ram('knight');
    charge();
    expect(w.until('rammed')).toMatchObject({ who: grusk.id, thing: rock.id, broken: false, dir: 1 });
    expect(grusk.action.kind).toBe('stagger');
    w.run(30);
    expect(w.count('rammed')).toBe(1);
    expect(w.count('hit')).toBe(0);
    expect(grusk.x).toBeLessThan(rock.x);
  });

  it('breaks it in the end on Knight and never on Squire, and a fall sets it up again', () => {
    for (const [difficulty, breaks] of [['knight', true], ['squire', false]] as const) {
      const { w, rock, charge } = ram(difficulty);
      for (let i = 0; i < things.get('stone').rams!; i++) {
        charge();
        w.until('rammed');
      }
      expect(w.state.things.includes(rock)).toBe(!breaks);
      expect(w.count('thingBroken')).toBe(breaks ? 1 : 0);
    }
    const w = makeWorld({ stage: 'barrow-moor' });
    const stones = rocksOf(w.state).length;
    w.state.things = w.state.things.filter((t) => t !== rocksOf(w.state)[0]);
    w.state.outcome = 'fallen';
    returnToBeacon(w.state);
    expect(rocksOf(w.state)).toHaveLength(stones);
  });
});

describe('nobody is stuck behind a rock', () => {
  it('an enemy gets round it to a player who stands still, wherever the two are', { timeout: 60_000 }, () => {
    for (const def of ['knifer', 'blade', 'varn', 'grusk']) {
      for (const [mine, theirs, side] of [[32, 32, 1], [20, 44, -1], [50, 32, 1], [8, 32, -1], [32, 10, 1]] as const) {
        for (const z of [16, 32, 46]) {
          const w = makeWorld({ difficulty: 'squire' });
          w.state.stage.locked = true;
          Object.assign(w.elf(), { x: 240, z: mine, health: 1e6, maxHealth: 1e6 });
          Object.assign(stone(w, side * 70), { z });
          w.put(def, { x: 240 + side * 160, z: theirs });
          expect(() => w.until('hit', 2400), `${def} from ${theirs} to ${mine} past ${z}`).not.toThrow();
        }
      }
    }
  });

  it('nobody ever stands in one, in a fight among stones', { timeout: 60_000 }, () => {
    const w = makeWorld({ stage: 'barrow-moor', difficulty: 'knight' });
    Object.assign(w.state.stage, { scroll: 1580, cleared: ['crossing', 'bowman'] });
    Object.assign(w.elf(), { x: 1800, z: 32, health: 1e6, maxHealth: 1e6 });
    for (let i = 0; i < 1500; i++) {
      w.both([bots.get('swapper').play(w.state, 0)], 1);
      for (const f of w.state.fighters) if (!['enter', 'dead', 'pile'].includes(f.action.kind) && f.action.step > 60) expect(inRock(w, f)).toBe(false);
      expect(w.elf().z).toBeLessThanOrEqual(ROAD.depth);
    }
  });

  it('every bot walks a stage of stones to its end', { timeout: 240_000 }, () => {
    for (const { id } of bots.all) for (const difficulty of ['squire', 'knight']) for (let seed = 1; seed <= 2; seed++) {
      const run = runStage({ stage: 'barrow-moor', difficulty, seed, players: [{ name: 'BOT', cls: 'cleric' }] }, id, { tries: 3, most: 60 * 60 * 20 });
      expect(run.end, `${id}, ${difficulty}, seed ${seed}, at ${Math.round(run.reached)}`).not.toBe('stuck');
    }
  });
});
