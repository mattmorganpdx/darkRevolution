// The two who are new on the Barrow Moor, the stones they fight among, and what the stage promises whoever builds its boss.
import { describe, expect, it } from 'vitest';
import { attacks } from '../data/attacks';
import { fighters } from '../data/fighters';
import { BOWMAN } from '../data/fighters/bowman';
import { PIKEMAN } from '../data/fighters/pikeman';
import { stages } from '../data/stages';
import { barrowMoor, RING } from '../data/stages/barrow-moor';
import { VIEW } from '../data/tuning';
import { createWatch } from '../watch';
import { isComing } from '.';
import { makeWorld, type TestWorld } from './test-kit';

/** An elf who can take anything, on a screen that stays where it is. */
function standing(): TestWorld {
  const w = makeWorld();
  w.state.stage.locked = true;
  Object.assign(w.elf(), { x: 240, z: 32, health: 1e6, maxHealth: 1e6 });
  return w;
}
const MINE = { mine: true, left: 150 };
const stone = (w: TestWorld, x: number, z = 32) => {
  const rock = { id: w.state.nextId++, thing: 'stone', x, z, health: null, holds: null };
  w.state.things.push(rock);
  return rock;
};

describe('a Bowman', () => {
  it('draws from afar, in line, and his arrow goes straight along the road', () => {
    const w = standing();
    const foe = w.put('bowman', { x: 420, z: 50 });
    expect(w.until('attackStarted')).toMatchObject({ who: foe.id, attack: 'bowman.loose' });
    expect(foe.x - w.elf().x).toBeGreaterThan(BOWMAN.shoots.from - 1);
    expect(Math.abs(foe.z - w.elf().z)).toBeLessThanOrEqual(BOWMAN.aim);
    const { z } = foe;
    w.until('missileThrown');
    expect(w.state.missiles[0]).toMatchObject({ z, vz: 0 });
    expect(w.until('hit')).toMatchObject({ whom: w.elf().id, attack: 'arrow' });
  });

  it('misses whoever steps out of the line while he draws', () => {
    const w = standing();
    w.put('bowman', { x: 420, turn: MINE });
    w.until('attackStarted');
    w.hold({ moveZ: 1 }, 20);
    w.until('missileThrown');
    w.run(70);
    expect(w.count('hit')).toBe(0);
  });

  it('loses his arrow to a roll, to a stone, and to the Twinhead', () => {
    const loosed = (w: TestWorld) => {
      w.put('bowman', { x: 420, turn: MINE });
      w.until('missileThrown');
      return w;
    };
    const rolls = loosed(standing());
    while (rolls.state.missiles[0].x - rolls.elf().x > 34) rolls.run(1);
    rolls.press({ roll: true, moveX: 1 }).run(60);
    expect(rolls.count('hit')).toBe(0);

    const hides = standing();
    stone(hides, 280);
    expect(loosed(hides).until('missileEnded')).toMatchObject({ how: 'rock' });

    const strikes = standing();
    loosed(strikes);
    const { windup } = attacks.get('twinhead.sweep');
    while (strikes.state.missiles[0].x - strikes.elf().x > windup * 5 + 34) strikes.run(1);
    strikes.strike('twinhead.sweep');
    expect(strikes.until('missileEnded')).toMatchObject({ how: 'struck' });
  });

  it('runs from whoever comes near, but not for ever', () => {
    const w = standing();
    const foe = w.put('bowman', { x: 280, turn: { mine: false, left: 1e6 } });
    w.state.pace[0].quiet = -1e6;
    w.run(BOWMAN.flees.runs);
    expect(foe.x).toBeGreaterThan(320);
    w.elf().x = foe.x - 40;
    const { x } = foe;
    w.run(20);
    expect(foe.x).toBeLessThan(x + 30);
  });

  it('comes round a stone in the end, and up close after enough arrows', () => {
    const w = standing();
    stone(w, 280);
    const foe = w.put('bowman', { x: 420 });
    w.until('hit', 60 * 40);
    for (let i = 0; i < 60 * 60 && Math.abs(foe.x - w.elf().x) > BOWMAN.bold.from; i++) w.run(1);
    expect(Math.abs(foe.x - w.elf().x)).toBeLessThanOrEqual(BOWMAN.bold.from);
  });
});

describe('a Pikeman', () => {
  const level = attacks.get('pikeman.level');
  const point = level.spans[0].box;

  it('reaches further than the spear, and hits nobody who is past the point', () => {
    const { width } = fighters.get('elf').size;
    // Whoever it reaches from the end of the spear cannot reach back.
    expect(point.x1 + width / 2).toBeGreaterThan(attacks.get('spear.thrust').spans[0].box.x1 + fighters.get('pikeman').size.width / 2);
    const hits = (ahead: number) => {
      const w = standing();
      const foe = w.put('pikeman', { x: 240 + ahead, facing: -1, mind: null });
      foe.action = { kind: 'attack', attack: level.id, by: 'own', link: 0, windup: level.windup, struck: [], step: level.windup - 1 };
      w.run(4);
      return w.count('hit');
    };
    expect([hits(78), hits(40)]).toEqual([1, 0]);
  });

  it('pushes back whoever walks into it, again and again', () => {
    const w = standing();
    w.put('pikeman', { x: 330, facing: -1, turn: MINE });
    w.until('attackStarted');
    w.run(level.windup);
    w.hold({ moveX: 1 }, 120);
    expect(w.count('hit')).toBeGreaterThan(1);
    expect(w.elf().x).toBeLessThan(260);
  });

  it('catches his pike on a stone, and staggers, and the one behind it is not touched', () => {
    const w = standing();
    const rock = stone(w, 270);
    const foe = w.put('pikeman', { x: 335, facing: -1, turn: MINE });
    expect(w.until('caught')).toMatchObject({ who: foe.id, thing: rock.id, dir: -1 });
    expect(foe.action.kind).toBe('stagger');
    expect(w.count('hit')).toBe(0);
    // It is no charge, and does the stone no harm.
    expect(w.state.things).toContain(rock);
    expect(w.count('rammed')).toBe(0);
  });

  it('is slow to turn to somebody behind him', () => {
    const w = standing();
    const foe = w.put('pikeman', { x: 300, facing: 1, turn: { mine: false, left: 1e6 } });
    w.state.pace[0].quiet = -1e6;
    w.run(PIKEMAN.turns - 5);
    expect(foe.facing).toBe(1);
    w.run(20);
    expect(foe.facing).toBe(-1);
  });

  it('is not to be waited out: he comes in to shove', () => {
    const w = standing();
    stone(w, 280);
    w.put('pikeman', { x: 400 });
    w.run(60 * 40);
    expect(new Set(w.all('attackStarted').map((e) => e.attack))).toEqual(new Set(['pikeman.level', 'pikeman.shove']));
    expect(w.count('hit')).toBeGreaterThan(0);
  });
});

describe('the Barrow Moor', () => {
  it('has a ring of five named stones where its boss waits, with a lane down the middle', () => {
    const boss = barrowMoor.encounters.at(-1)!;
    expect(boss).toMatchObject({ at: RING, boss: 'varn' });
    expect(barrowMoor.length).toBe(RING + VIEW.width);
    const ring = barrowMoor.things.filter((t) => t.x > RING);
    expect(ring.map((t) => [t.id, t.x - RING, t.z])).toEqual([['ring-1', 88, 46], ['ring-2', 164, 16], ['ring-3', 242, 48], ['ring-4', 320, 18], ['ring-5', 396, 44]]);
  });

  it.each([1, 2, 3, 4, 5, 6])('shows how he falls on one of them, with nobody led there (seed %i)', (seed) => {
    const w = makeWorld({ stage: 'barrow-moor', beacon: 'ring', seed });
    // Walks in down the lane between them, and stands wherever that is.
    Object.assign(w.elf(), { z: 31, health: 1e6, maxHealth: 1e6 });
    w.until('encounterBegan', 600, { moveX: 1 });
    const rammed = w.until('rammed', 60 * 40);
    const stone = w.state.things.find((t) => t.id === rammed.thing)!;
    expect(barrowMoor.things.find((t) => t.x === stone.x && t.z === stone.z)?.id).toMatch(/^ring-/);
    expect(w.all('thrown').map((e) => e.who)).toEqual([w.state.fighters.find((f) => f.def === 'varn')!.id]);
    expect(w.all('attackStarted').filter((e) => e.who === rammed.who)).toHaveLength(1);
  });

  it('has a horn heard twice before the ring, once for each time it is passed', () => {
    const w = makeWorld({ stage: 'barrow-moor' });
    const { horns } = stages.get('barrow-moor');
    expect(horns).toHaveLength(2);
    const watch = createWatch();
    let heard = 0;
    for (let scroll = 0; scroll <= RING; scroll += 3) {
      w.state.stage.scroll = scroll;
      heard += watch.look(w.state).filter((s) => s.type === 'farHorn').length;
    }
    expect(heard).toBe(2);
  });
});

it('nobody but a boss on his way in can be skipped', () => {
  for (const def of ['pikeman', 'bowman', 'knifer', 'blade', 'emberling', 'marrowbound']) {
    const w = makeWorld();
    Object.assign(w.elf(), { health: 1e6, maxHealth: 1e6 });
    const foe = w.put(def, { ahead: 90 });
    for (let i = 0; i < 1200; i++) if (w.run(1).state && isComing(foe)) throw new Error(`${def} at step ${i}`);
  }
});

it('nobody is safe for ever close by a stone, from one enemy or from two', () => {
  for (const foes of [['blade'], ['blade', 'knifer']]) {
    const w = makeWorld({ stage: barrowMoor.id, difficulty: 'squire' });
    Object.assign(w.state.stage, { scroll: 4260, locked: true });
    // The stone at 4400, 18 is between them.
    const place = { x: 4380, z: 26, facing: 1 as const, health: 1e6, maxHealth: 1e6 };
    Object.assign(w.elf(), place);
    foes.forEach((def, i) => w.put(def, { x: 4407 + i * 70, z: 8 + i * 14 }));
    for (let i = 0; i < 60 * 20 && !w.count('attackStarted'); i++) Object.assign(w.elf(), place), w.run(1);
    expect(w.count('attackStarted'), foes.join()).toBeGreaterThan(0);
  }
});
