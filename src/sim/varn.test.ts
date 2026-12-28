import { FIRST_HANDS, movesOf } from '../data/weapons';
import { describe, expect, it } from 'vitest';
import { bots } from '../bots';
import { rngOf } from '../core/rng';
import { attacks } from '../data/attacks';
import { fighters } from '../data/fighters';
import { RIDING } from '../data/fighters/varn';
import { ENTRANCE } from '../data/crowd';
import { stages } from '../data/stages';
import { things } from '../data/things';
import { ROAD, ROLL, VIEW } from '../data/tuning';
import { attackOf, isAlive, rocksOf } from '.';
import { worldOf } from './create';
import { beginAttack } from './fighter';
import { boxOfThing } from './rocks';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter } from './types';
import { findWay, zAt } from './ways';

const road = stages.get('stone-ring');
const left = road.encounters[0].at;
const STONES = road.things.map((t) => ({ x: t.x - left, z: t.z }));
const varnOf = (w: TestWorld): Fighter => w.state.fighters.find((f) => f.def === 'varn')!;
const horseOf = (w: TestWorld): Fighter => w.state.fighters.find((f) => f.def === 'varn-horse')!;
const wayOf = (w: TestWorld) => {
  const { action } = horseOf(w);
  return action.kind === 'attack' ? action.way : undefined;
};

/** The ring, as the screen locks. The elf cannot be felled, and stands at a place on the screen. */
function ring({ x = 230, z = 32, difficulty = 'knight', players = 1 } = {}): TestWorld {
  const w = makeWorld({ stage: road.id, beacon: 'ring', difficulty, players });
  Object.assign(w.state.stage, { scroll: left });
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: left + x - i * 30, z, health: 1e6, maxHealth: 1e6 }));
  return w.run(1);
}
/** The same, with his first charge over and him riding off to his next. */
function riding(place: Parameters<typeof ring>[0] = {}): TestWorld {
  const w = ring(place);
  w.until('thrown');
  Object.assign(w.elf(), { x: left + (place.x ?? 230), z: place.z ?? 32, vx: 0, action: { kind: 'idle', step: 0 } });
  const f = varnOf(w);
  Object.assign(f, { rides: horseOf(w).id, warded: true, action: { kind: 'ride', step: 99 } });
  Object.assign(horseOf(w), { x: left - 66, facing: 1, action: { kind: 'idle', step: 0 } });
  w.events.length = 0;
  return w;
}

const MOVES = movesOf(FIRST_HANDS);

describe('the way a horse runs', () => {
  it('goes round every stone, from either side and wherever it is wanted', () => {
    for (const id of ['stone-ring', 'barrow-moor']) {
      const { at } = stages.get(id).encounters.find((e) => e.boss === 'varn')!;
      const w = makeWorld({ stage: id });
      w.state.stage.scroll = at;
      const horse = w.put('varn-horse', { mind: null });
      const { width, depth } = fighters.get('varn-horse').size;
      for (const dir of [1, -1]) for (let z = 0; z <= ROAD.depth; z += 4) {
        const [from, to] = dir > 0 ? [at - 66, at + VIEW.width + 66] : [at + VIEW.width + 66, at - 66];
        Object.assign(horse, { x: from, z });
        const line = findWay(w.state, horse, { to, z, free: true });
        expect([line[0].x, line.at(-1)!.x]).toEqual([from, to]);
        for (let x = at - 60; x < at + VIEW.width + 60; x += 3) for (const rock of rocksOf(w.state)) {
          const b = boxOfThing(rock);
          const over = x + width / 2 > b.x0 && x - width / 2 < b.x1 && zAt(line, x) + depth / 2 > b.z0 && zAt(line, x) - depth / 2 < b.z1;
          expect(over, `${id}: at ${x - at} on the way to ${z}`).toBe(false);
        }
      }
    }
  });
});

describe('he comes in', () => {
  it('on his horse, rears, and is thrown by a stone that is nobody’s fault, with nobody hurt', () => {
    const w = ring({ x: 230, z: 32 });
    expect(varnOf(w).rides).toBe(horseOf(w).id);
    w.until('roared');
    expect(w.state.step / 60).toBeLessThan(3);
    const ram = w.until('rammed');
    expect(w.state.step / 60).toBeLessThan(7);
    expect(rocksOf(w.state).find((t) => t.id === ram.thing)!.rams).toBe(1);
    expect(varnOf(w).action).toMatchObject({ kind: 'thrown', stunned: true });
    expect(w.count('hit')).toBe(0);
    w.until('staggered');
    expect(varnOf(w)).toMatchObject({ warded: false, y: 0 });
  });

  it('finds a stone to show, whichever way the elf stands', () => {
    for (let x = 20; x <= 460; x += 40) for (const z of [4, 24, 44, 60]) {
      const w = ring({ x, z });
      expect(() => w.until('thrown', 600), `${x}, ${z}`).not.toThrow();
    }
  });

  it('shows it, and the fight comes to an end, in any ring of stones a stage may have', { timeout: 120_000 }, () => {
    const rng = rngOf({ rng: 11 });
    for (let ringNo = 0; ringNo < 14; ringNo++) {
      const w = makeWorld({ stage: road.id, beacon: 'ring', difficulty: ringNo % 2 ? 'knight' : 'squire', seed: ringNo });
      let x = left + 20 + rng.int(60);
      const many = 3 + rng.int(3);
      w.state.things = Array.from({ length: many }, (_, i) => {
        const at = { id: 900 + i, thing: 'stone', x, z: 6 + rng.int(53), health: null, holds: null };
        x += 72 + rng.int(30);
        return at;
      });
      const about = JSON.stringify(w.state.things.map((t) => [t.x - left, t.z]));
      let first = '';
      for (let i = 0; i < 60 * 60 * 6 && w.state.outcome === 'playing'; i++) {
        w.both([bots.get('careful').play(w.state, 0, ringNo)], 1);
        first ||= w.count('rammed') ? 'rammed' : w.count('chargeSet') ? 'charged' : '';
      }
      expect(first, about).toBe('rammed');
      expect(w.state.outcome, about).not.toBe('playing');
      w.events.length = 0;
    }
  });

  it('sooner, if somebody holds Roll, and not for a roll by habit', () => {
    const steps = (roll: (i: number) => boolean) => {
      const w = ring();
      for (let i = 0; !w.count('attackStarted'); i++) w.hold({ roll: roll(i) }, 1);
      return w.state.step;
    };
    const slow = steps(() => false);
    expect(steps((i) => i < 6)).toBe(slow);
    expect(steps(() => true)).toBeLessThan(ENTRANCE.holds + (slow - ENTRANCE.holds) / 3);
  });
});

describe('in the saddle', () => {
  it('nothing hurts him, nor ever his horse', () => {
    const w = riding({ x: 200 });
    Object.assign(horseOf(w), { x: w.elf().x + 34, z: w.elf().z });
    w.run(1);
    for (const attack of [MOVES.chain[0], MOVES.late, 'spear.thrust']) {
      Object.assign(horseOf(w), { x: w.elf().x + 34, z: w.elf().z, action: { kind: 'idle', step: 0 } });
      Object.assign(w.elf(), { facing: 1, action: { kind: 'idle', step: 0 } });
      w.strike(attack).run(26);
    }
    expect(w.count('turned')).toBeGreaterThan(1);
    expect(w.count('hit')).toBe(0);
    expect(varnOf(w).health).toBe(varnOf(w).maxHealth);
  });

  it('follows whoever he is after with his line, and then lets them be', () => {
    const w = riding({ x: 200, z: 12 });
    w.until('attackStarted');
    expect(wayOf(w)!.set).toBe(false);
    w.hold({ moveZ: 1 }, 30);
    expect(Math.abs(horseOf(w).memory.line - w.elf().z)).toBeLessThan(4);
    w.until('chargeSet');
    const line = structuredClone(wayOf(w)!.line);
    w.hold({ moveZ: -1 }, 20);
    expect(wayOf(w)!.line).toEqual(line);
  });

  it('leaves time to walk off the line, on either difficulty', () => {
    for (const difficulty of ['knight', 'squire']) for (const x of [30, 126, 204, 360]) for (const moveZ of [1, -1] as const) {
      const w = riding({ x, z: moveZ > 0 ? 24 : 40, difficulty });
      w.until('chargeSet');
      // A fifth of a second to see it.
      w.run(12).hold({ moveZ }, 60).run(120);
      expect(w.all('hit').filter((e) => e.whom === w.elf().id), `${difficulty}, ${x}`).toHaveLength(0);
    }
  });

  it('runs into a stone that somebody stands before and steps away from, and never if nobody hides it', () => {
    for (const [i, stone] of STONES.entries()) {
      for (const away of [44, RIDING.hides - 6]) {
        const x = stone.x - away;
        if (x < 20) continue;
        // Another stone between them is not what this is about.
        if (STONES.some((s, k) => k !== i && Math.abs(s.x - x) < 22 && Math.abs(s.z - stone.z) < 12)) continue;
        // The line may bend to one side before it gets to them. It can be seen which.
        const thrown = [1, -1].map((moveZ) => {
          const w = riding({ x, z: stone.z });
          const { id } = rocksOf(w.state).find((t) => t.x === left + stone.x)!;
          w.until('chargeSet');
          expect(wayOf(w)!.into, `${i} from ${away}`).toBe(id);
          w.hold({ moveZ: moveZ as 1 | -1 }, 30).run(160);
          return w.count('hit') === 0 && w.all('rammed')[0]?.thing === id && w.count('thrown') === 1;
        });
        expect(thrown, `${i} from ${away}`).toContain(true);
      }
    }
    // Far before every stone, or behind one, he sees them all.
    for (const x of [STONES[0].x + 26, STONES[2].x + 26]) {
      const w = riding({ x, z: 0 });
      w.until('chargeSet');
      expect(wayOf(w)!.into).toBeNull();
      w.hold({ moveZ: 1 }, 40).run(160);
      expect(w.count('rammed')).toBe(0);
    }
  });

  it('is not thrown if the one who hid the stone is run down', () => {
    const w = riding({ x: STONES[2].x - 50, z: STONES[2].z });
    w.until('chargeSet');
    expect(wayOf(w)!.into).not.toBeNull();
    w.until('hit');
    w.run(120);
    expect(w.count('rammed')).toBe(0);
    expect(varnOf(w).rides).not.toBeNull();
  });

  it('can be led by either of two, whoever he is after', () => {
    const w = riding({ x: 100, z: 30, players: 2 });
    const stone = STONES[2];
    Object.assign(w.elf(1), { x: left + stone.x - 46, z: 44, health: 1e6 });
    Object.assign(w.elf(0), { x: left + 40, z: 44 });
    w.until('chargeSet');
    expect(wayOf(w)!.into).not.toBeNull();
  });

  it('grows careless with every charge that comes to nothing', () => {
    const blind = (misses: number) => {
      const w = riding({ x: STONES[2].x - RIDING.hides - 40, z: STONES[2].z });
      w.state.things = w.state.things.filter((t) => t.x === left + STONES[2].x);
      varnOf(w).memory.misses = misses;
      w.until('chargeSet');
      return wayOf(w)!.into !== null;
    };
    expect([blind(0), blind(2)]).toEqual([false, true]);
  });

  it('a stone breaks at the second charge on Knight, and never on Squire', () => {
    for (const [difficulty, breaks] of [['knight', true], ['squire', false]] as const) {
      const w = riding({ x: STONES[2].x - 46, z: STONES[2].z, difficulty });
      const stone = rocksOf(w.state).find((t) => t.x === left + STONES[2].x)!;
      stone.rams = things.get('stone').rams! - 1;
      w.until('chargeSet');
      w.hold({ moveZ: -1 }, 30).until('rammed');
      expect(w.state.things.includes(stone)).toBe(!breaks);
    }
  });
});

describe('on foot', () => {
  it('fights for a while, whistles, and gets up again', () => {
    const w = ring();
    w.until('thrown');
    Object.assign(w.elf(), { x: left + 30, z: 4 });
    const at = w.state.step;
    w.until('whistled', 1200);
    expect(w.state.step - at).toBeGreaterThan(RIDING.foot);
    expect(varnOf(w).warded).toBe(false);
    w.until('mounted', 400);
    w.run(RIDING.mounts + 2);
    expect(varnOf(w)).toMatchObject({ warded: true, rides: horseOf(w).id });
  });

  it('stays there once no stone is left, and there is an end to it', () => {
    const w = riding({ x: 200 });
    // One far back along the road is no use to anybody here.
    w.state.things = [{ id: 990, thing: 'stone', x: left - 400, z: 30, health: null, holds: null }];
    for (let i = 0; i < 400 && varnOf(w).rides !== null; i++) w.run(1);
    expect(varnOf(w).rides).toBeNull();
    w.run(RIDING.foot * 2);
    expect(w.count('whistled')).toBe(0);
    expect(varnOf(w).warded).toBe(false);
  });

  it('at half health the horse runs by itself, goes round every stone, and he throws a lance before he rides', () => {
    const w = ring({ x: 60, z: 4 });
    w.until('staggered');
    varnOf(w).health = Math.floor(varnOf(w).maxHealth / 2);
    w.until('bossPhase');
    for (let i = 0; i < 3000 && !w.count('missileThrown'); i++) w.run(1);
    expect(w.all('attackStarted').map((e) => e.attack)).toContain('varn-horse.alone');
    expect(w.all('missileThrown')).toMatchObject([{ missile: 'lance' }]);
    expect(w.count('rammed')).toBe(1);
  });

  it('between two who take turns at being nearest, he still gets away to throw and to charge', () => {
    const w = ring({ x: 60, z: 4, players: 2 });
    w.until('staggered');
    varnOf(w).health = Math.floor(varnOf(w).maxHealth / 2);
    w.until('mounted', 2400);
    for (let i = 0; i < 700 && w.all('attackStarted').at(-1)?.attack !== 'varn-horse.charge'; i++) {
      // Whichever way he goes, the one he leaves is the farther.
      const other = horseOf(w).x < left + 240 ? 300 : 180;
      [0, 1].forEach((p) => Object.assign(w.elf(p), { x: left + other, z: 4 + p * 50, health: 1e6 }));
      w.run(1);
    }
    expect(w.count('missileThrown')).toBe(1);
    expect(w.all('attackStarted').at(-1)?.attack).toBe('varn-horse.charge');
  });

  it('every attack can be seen coming, and hits for fewer steps than a roll is safe for', () => {
    for (const a of fighters.get('varn').attacks) {
      expect(a.windup * fighters.get('varn').phases![0].windup, a.id).toBeGreaterThan(32);
      for (const { from, to } of a.spans) expect(to - from).toBeLessThan(ROLL.safe - 2);
    }
    // As long as it takes to go by.
    for (const a of fighters.get('varn-horse').attacks) {
      const [{ box }] = a.spans;
      expect((box.x1 - box.x0 + fighters.get('elf').size.width) / a.moves[0].speed).toBeLessThan(ROLL.safe);
    }
  });

  it.each(['thrust', 'thrusts', 'sweep', 'hop', 'hops'])('a roll goes through the %s', (id) => {
    for (const ahead of [30, 50]) {
      const w = makeWorld();
      Object.assign(w.elf(), { health: 1e6, maxHealth: 1e6 });
      const f = w.put('varn', { ahead, mind: null });
      beginAttack(worldOf(w.state, w.events), f, `varn.${id}`, 'own');
      const a = attacks.get(`varn.${id}`);
      while (f.action.kind === 'attack') {
        const { at } = attackOf(f)!;
        w.hold(a.spans.some((s) => at === s.from - 5) ? { roll: true, moveX: f.x < w.elf().x ? -1 : 1 } : {}, 1);
      }
      expect(w.all('hit').filter((e) => e.whom === w.elf().id), `from ${ahead}`).toHaveLength(0);
    }
  });
});

describe('when he falls', () => {
  it('the horse comes, shakes itself free, and walks away; and only then is it over', () => {
    const w = ring({ x: 120, z: 30 });
    w.until('staggered');
    Object.assign(varnOf(w), { health: 1, phase: 2 });
    Object.assign(w.elf(), { x: varnOf(w).x - 30, z: varnOf(w).z, facing: 1 });
    w.press({ light: true }).until('died');
    expect(w.count('encounterCleared')).toBe(0);
    w.until('shookFree');
    w.until('encounterCleared');
    expect(horseOf(w).health).toBe(horseOf(w).maxHealth);
    w.until('stageCleared');
    expect(horseOf(w)).toBeUndefined();
    expect((w.all('stageCleared').length)).toBe(1);
    expect(JSON.parse(JSON.stringify(w.state))).toEqual(w.state);
  });

  it('it comes to the same end however far the horse was, and whatever it was doing', () => {
    for (const steps of [1, 60, 200, 420, 700, 900]) {
      const w = ring({ x: 60, z: 6 });
      w.until('staggered');
      w.run(steps);
      const f = varnOf(w);
      if (f.rides !== null || !isAlive(f)) continue;
      Object.assign(f, { health: 0, y: 0, action: { kind: 'dead', step: 0, length: 620 } });
      expect(() => w.until('stageCleared', 1500), `after ${steps}`).not.toThrow();
    }
  });
});

it('a fight can be played again from the same seed, to the last bit', () => {
  const play = () => {
    const w = makeWorld({ stage: road.id, beacon: 'ring', players: 2, seed: 5 });
    for (let i = 0; i < 3000; i++) w.both([bots.get('learner').play(w.state, 0, 5), bots.get('child').play(w.state, 1, 5)], 1);
    return JSON.stringify(w.state);
  };
  expect(play()).toBe(play());
});
