import { describe, expect, it } from 'vitest';
import { rngOf } from '../../core/rng';
import { attacks } from '../../data/attacks';
import { TURNS } from '../../data/crowd';
import { difficulties } from '../../data/difficulties';
import { fighters } from '../../data/fighters';
import { bots } from '../../bots';
import { runFight } from '../../bots/fights';
import { ROAD, VIEW } from '../../data/tuning';
import { makeWorld, type TestWorld } from '../test-kit';
import type { Fighter, SimEvent, SimState } from '../types';
import { minds } from '.';

function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

describe.each(minds.all.map((m) => [m.id, m] as const))('the mind %s', (_, { think }) => {
  it('changes nothing itself, near or far, in its turn or out of it', () => {
    for (const ahead of [20, 50, -60, 200]) {
      for (const mine of [true, false]) {
        const w = makeWorld({ players: 2 });
        const me = w.put('knifer', { ahead, turn: { mine, left: 9 } });
        freeze(w.state);
        expect(() => think({ state: w.state, me, difficulty: difficulties.get('knight'), rng: rngOf({ rng: 1 }) })).not.toThrow();
      }
    }
  });
});

/** An elf that can take anything, in the middle of a screen that does not move. */
function standing(setup: Parameters<typeof makeWorld>[0] = {}): TestWorld {
  const w = makeWorld(setup);
  w.state.stage.locked = true;
  for (const f of w.state.fighters) Object.assign(f, { health: 1e6, maxHealth: 1e6 });
  return w;
}
const far = (w: TestWorld, f: Fighter) => Math.abs(f.x - w.elf().x);

describe('a Knifer', () => {
  it('waits at a distance, on the move', () => {
    const w = standing();
    const foe = w.put('knifer', { ahead: 30, beside: 10, turn: { mine: false, left: 1e6 } });
    w.state.pace[0].quiet = -1e6;
    w.run(120);
    const places = new Set<number>();
    for (let i = 0; i < 400; i++) {
      w.run(1);
      places.add(Math.round(foe.x));
      expect(far(w, foe)).toBeGreaterThan(70);
      expect(foe.facing).toBe(foe.x < w.elf().x ? 1 : -1);
    }
    expect(places.size).toBeGreaterThan(10);
    expect(w.count('attackStarted')).toBe(0);
  });

  it('lines up, darts in from afar, cuts twice, and is gone again', () => {
    const w = standing();
    const foe = w.put('knifer', { ahead: 150, beside: 25 });
    expect(w.until('attackStarted')).toMatchObject({ who: foe.id, attack: 'knifer.dart' });
    expect(far(w, foe)).toBeGreaterThan(40);
    expect(Math.abs(foe.z - w.elf().z)).toBeLessThan(6);
    w.until('hit');
    expect(far(w, foe)).toBeLessThan(35);
    w.run(100);
    expect(w.count('hit')).toBe(2);
    expect(far(w, foe)).toBeGreaterThan(50);
  });
});

describe('a Blade', () => {
  it('walks its target down, and both cuts and thrusts', () => {
    const w = standing();
    w.put('blade', { ahead: 200 });
    w.run(60 * 60);
    expect(new Set(w.all('attackStarted').map((e) => e.attack))).toEqual(new Set(['blade.overhead', 'blade.thrust']));
    expect(w.count('hit')).toBeGreaterThan(8);
  });

  it('sometimes guards when its target is near, never for long, and faces one way', () => {
    const w = standing();
    const foe = w.put('blade', { ahead: 60 });
    let [guards, longest, now, facing] = [0, 0, 0, foe.facing];
    for (let i = 0; i < 60 * 60; i++) {
      w.run(1);
      if (foe.action.kind !== 'guard') {
        now = 0;
        continue;
      }
      if (now++ === 0) [guards, facing] = [guards + 1, foe.facing];
      // Somebody walks round it.
      if (now === 10) w.elf().x = foe.x + foe.facing * -30;
      expect(foe.facing).toBe(facing);
      longest = Math.max(longest, now);
    }
    expect(guards).toBeGreaterThan(3);
    expect(longest).toBeLessThan(60);
  });
});

it('every wind-up is long enough to roll on sight, and longer on Squire', () => {
  for (const { attacks: own } of [fighters.get('knifer'), fighters.get('blade'), fighters.get('bowman'), fighters.get('pikeman')]) for (const a of own) expect(a.windup).toBeGreaterThanOrEqual(24);
  expect(attacks.get('blade.overhead').windup).toBeGreaterThanOrEqual(42);
  const reach = difficulties.all.map(({ id: difficulty }) => {
    const w = standing({ difficulty });
    const foe = w.put('knifer', { ahead: 60 });
    const { windup } = w.until('attackStarted');
    const { x } = foe;
    w.run(windup);
    return { windup, went: x - foe.x };
  });
  const [squire, knight] = reach;
  expect(squire.windup).toBe(Math.round(knight.windup * difficulties.get('squire').enemyWindup));
  // Slower, not farther.
  expect(Math.abs(squire.went - knight.went)).toBeLessThan(4);
});

describe('taking turns', () => {
  const FOES = [['knifer', 'knifer', 'knifer'], ['blade', 'knifer', 'blade', 'knifer'], ['blade', 'blade'], ['knifer'], ['bowman', 'pikeman', 'knifer'], ['pikeman', 'pikeman', 'bowman'], ['bowman'], ['pikeman']];

  /** Whatever happens, what GDD §4.1 says holds. */
  function rulesHold(state: SimState, events: readonly SimEvent[]): void {
    const { attackers } = difficulties.get(state.difficulty);
    const enemies = state.fighters.filter((f) => f.team === 'crown');
    for (const { fighter } of state.players) {
      if (fighter === null) continue;
      const after = enemies.filter((f) => f.target === fighter);
      if (after.filter((f) => f.action.kind === 'attack' || f.turn.mine).length > attackers) throw new Error(`Too many at once, at step ${state.step}`);
    }
    for (const e of events) {
      if (e.type !== 'attackStarted') continue;
      const by = enemies.find((f) => f.id === e.who);
      if (!by) continue;
      // They think before anybody is hit, so somebody can go down in the very step.
      const target = state.fighters.find((f) => f.id === by.target)!;
      if (['down', 'rise', 'dead'].includes(target.action.kind) && target.action.step > 0) throw new Error(`Attacked somebody down, at step ${state.step}`);
      if (e.at.x < state.stage.scroll || e.at.x > state.stage.scroll + VIEW.width) throw new Error(`Attacked from off the screen, at step ${state.step}`);
    }
    for (const f of state.fighters) {
      const beyond = f.team === 'elves' ? -ROAD.margin : ROAD.beyond;
      if (f.z < 0 || f.z > ROAD.depth || f.x < state.stage.scroll - beyond || f.x > state.stage.scroll + VIEW.width + beyond) throw new Error(`${f.def} left the road, at step ${state.step}`);
    }
  }

  it('200 fights keep to the rules and end within two minutes', () => {
    const ends = { won: 0, lost: 0, unfinished: 0 };
    for (let seed = 0; seed < 200; seed++) {
      const difficulty = difficulties.all[seed % 2].id;
      ends[runFight({ foes: FOES[(seed >> 1) % FOES.length], difficulty, seed, bot: bots.all[(seed >> 3) % bots.all.length].id, players: seed % 3 ? 1 : 2, watch: rulesHold }).end]++;
    }
    expect(ends.unfinished).toBe(0);
    expect(ends.won).toBeGreaterThan(50);
  });

  it('uses all the turns there are', () => {
    for (const { id: difficulty, attackers } of difficulties.all) {
      const w = standing({ difficulty });
      for (const ahead of [120, -120, 160, -80]) w.put('knifer', { ahead });
      let most = 0;
      for (let i = 0; i < 1200; i++) most = Math.max(most, w.run(1).state.fighters.filter((f) => f.team === 'crown' && f.action.kind === 'attack').length);
      expect(most).toBe(attackers);
    }
  });

  it('never leaves a player in peace for three seconds', () => {
    for (const foes of FOES) {
      for (const { id: difficulty } of difficulties.all) {
        const w = standing({ difficulty });
        foes.forEach((def, i) => w.put(def, { ahead: i % 2 ? -110 : 110, beside: i * 10 - 15 }));
        let last = 0;
        for (let i = 0; i < 60 * 60; i++) {
          w.run(1);
          if (w.state.fighters.some((f) => f.team === 'crown' && f.action.kind === 'attack')) last = i;
          expect(i - last).toBeLessThan(180);
        }
      }
    }
  });

  it('gives a player who gets up a moment', () => {
    const w = standing();
    w.put('knifer', { ahead: 60 });
    w.elf().action = { kind: 'down', step: 0, length: 100 };
    w.run(100);
    expect(w.count('attackStarted')).toBe(0);
    while (['down', 'rise'].includes(w.elf().action.kind)) w.run(1);
    w.run(TURNS.mercy - 2);
    expect(w.count('attackStarted')).toBe(0);
    w.until('attackStarted');
  });

  it('spreads those who wait round their target and across the road', () => {
    const w = standing();
    const foes = [80, 100, 120, 140].map((ahead) => w.put('knifer', { ahead, turn: { mine: false, left: 1e6 } }));
    w.state.pace[0].quiet = -1e6;
    w.run(600);
    expect(new Set(foes.map((f) => Math.sign(f.x - w.elf().x))).size).toBe(2);
    for (const a of foes) for (const b of foes) if (a !== b) expect(Math.abs(a.x - b.x) + Math.abs(a.z - b.z)).toBeGreaterThan(14);
  });
});
