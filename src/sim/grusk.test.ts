import { describe, expect, it } from 'vitest';
import { bots } from '../bots';
import { attacks } from '../data/attacks';
import { BOSS, ENTRANCE } from '../data/crowd';
import { difficulties } from '../data/difficulties';
import { fighters } from '../data/fighters';
import { stages } from '../data/stages';
import { ROAD, ROLL, VIEW } from '../data/tuning';
import { weapons } from '../data/weapons';
import { joinPlayer, leavePlayer, raiseAllPiles, step } from '.';
import { worldOf } from './create';
import { beginAttack, isAlive, paceOf } from './fighter';
import { isPile } from './systems/piles';
import { threatens } from './systems/turns';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter, SimEvent, SimState } from './types';

const def = fighters.get('grusk');
const { roar } = def;
const rules = (w: TestWorld) => worldOf(w.state, w.events);

/** An elf that cannot be felled, and Grusk without a mind of his own. */
function facing(options: Parameters<TestWorld['put']>[1] = {}, setup: Parameters<typeof makeWorld>[0] = {}) {
  const w = makeWorld(setup);
  w.state.stage.locked = true;
  Object.assign(w.elf(), { health: 1e6, maxHealth: 1e6 });
  return { w, grusk: w.put('grusk', { ahead: 60, mind: null, ...options }) };
}
const does = (w: TestWorld, grusk: Fighter, id: string) => beginAttack(rules(w), grusk, `grusk.${id}`, 'own');
const hurts = (w: TestWorld) => w.all('hit').filter((e) => e.whom === w.elf().id);

describe('each move', () => {
  it('the sweep hits all around in front, and falls just short of the spear', () => {
    const struck = (place: { ahead: number; beside?: number }) => {
      const { w, grusk } = facing(place);
      does(w, grusk, 'sweep');
      w.run(attacks.get('grusk.sweep').steps);
      return hurts(w).length;
    };
    expect(struck({ ahead: 60 })).toBe(1);
    expect(struck({ ahead: 50, beside: 20 })).toBe(1);
    expect(struck({ ahead: 60, beside: -32 })).toBe(0);

    // As far off as the spear can reach him. His own step forward is part of the sweep.
    const reach = weapons.get('spear').light[0].spans[0].box.x1 + def.size.width / 2 - 1;
    expect(struck({ ahead: reach })).toBe(0);
    const { w } = facing({ ahead: reach });
    w.elf().weapon = 'spear';
    w.press({ light: true }).run(20);
    expect(w.count('hit')).toBe(1);
  });

  it('the chop is long and narrow, and he is open for more than a second after it', () => {
    const { w, grusk } = facing({ ahead: 80 });
    does(w, grusk, 'chop');
    const { windup, steps, spans } = attacks.get('grusk.chop');
    w.run(windup + 1);
    expect(hurts(w)).toMatchObject([{ knocksDown: true }]);
    expect(steps - spans[0].to).toBeGreaterThan(75);

    const beside = facing({ ahead: 80, beside: 15 });
    does(beside.w, beside.grusk, 'chop');
    beside.w.run(steps);
    expect(hurts(beside.w)).toHaveLength(0);
  });

  it('the charge goes through whoever is in the way, and past whoever steps across it', () => {
    const { w, grusk } = facing({ ahead: 130 });
    const from = grusk.x;
    does(w, grusk, 'charge');
    w.run(attacks.get('grusk.charge').steps);
    expect(hurts(w)).toHaveLength(1);
    expect(from - grusk.x).toBeGreaterThan(150);

    const aside = facing({ ahead: 130 });
    does(aside.w, aside.grusk, 'charge');
    // On sight: half a second after it began.
    aside.w.run(30).hold({ moveZ: 1 }, 24).run(100);
    expect(hurts(aside.w)).toHaveLength(0);
  });

  it('the charge is over where the road is', () => {
    const { w, grusk } = facing();
    Object.assign(grusk, { x: w.state.stage.scroll + 90 });
    w.elf().z = 0;
    grusk.z = ROAD.depth;
    does(w, grusk, 'charge');
    const { windup, spans } = attacks.get('grusk.charge');
    w.run(windup + 14);
    expect(grusk.x).toBe(w.state.stage.scroll + BOSS.inside);
    expect(threatens(grusk)).toBe(false);
    expect(windup + 14).toBeLessThan(spans[0].to);
  });

  it('the stamp knocks down anybody close, behind him too, and nobody else', () => {
    for (const [ahead, hits] of [[30, 1], [-30, 1], [70, 0]]) {
      const { w, grusk } = facing({ ahead, facing: -1 });
      does(w, grusk, 'stamp');
      w.run(attacks.get('grusk.stamp').windup + 6);
      expect(hurts(w)).toHaveLength(hits);
      expect(w.count('knockedDown')).toBe(hits);
    }
  });

  it('every one can be seen coming, and hits for fewer steps than a roll is safe for', () => {
    for (const a of def.attacks) {
      expect(a.windup * def.phases![0].windup).toBeGreaterThan(34);
      for (const { from, to } of a.spans) if (!a.charges) expect(to - from).toBeLessThan(ROLL.safe - 2);
    }
  });
});

describe('a way out', () => {
  const LATE = 5;
  /** Rolls towards him as each blow of an attack is about to land. */
  function rolls(id: string, w: TestWorld, grusk: Fighter): number {
    does(w, grusk, id);
    const a = attacks.get(`grusk.${id}`);
    const { windup } = grusk.action as Extract<Fighter['action'], { kind: 'attack' }>;
    for (let i = 0; i < windup + a.steps && grusk.action.kind === 'attack'; i++) {
      const at = grusk.action.step - windup + a.windup;
      // A charge is met when he is nearly there.
      const near = Math.abs(grusk.x - w.elf().x) < 90 && at >= a.windup - LATE;
      const now = a.charges ? near : a.spans.some((s) => at === s.from - LATE);
      w.hold(now ? { roll: true, moveX: grusk.x < w.elf().x ? -1 : 1 } : {}, 1);
    }
    return hurts(w).length;
  }

  it.each(['sweep', 'sweeps', 'chop', 'charge', 'stamp'])('a roll goes through the %s, in the open and out of a corner, on either difficulty', (id) => {
    for (const { id: difficulty } of difficulties.all) {
      for (const phase of [1, 2]) {
        for (const ahead of id === 'charge' ? [60, 100, 160] : [20, 34, 50, 64]) {
          for (const x of [240, ROAD.margin, VIEW.width - ROAD.margin]) {
            const { w, grusk } = facing({}, { difficulty });
            const side = x > 240 ? -1 : 1;
            w.elf().x = w.state.stage.scroll + x;
            Object.assign(grusk, { x: w.elf().x + side * Math.max(ahead, BOSS.inside - ROAD.margin), facing: -side, phase, health: 1 });
            // Not to have him begin another phase.
            grusk.health = grusk.maxHealth;
            expect(rolls(id, w, grusk), `${id} from ${ahead}, at ${x}, ${difficulty}`).toBe(0);
          }
        }
      }
    }
  });
});

describe('his poise', () => {
  it('wears down, and then he kneels for three seconds and takes half as much again', () => {
    const { w, grusk } = facing({ ahead: 34 });
    grusk.poise = 7;
    w.press({ light: true });
    const before = w.until('hit').harm;
    expect(grusk.action.kind).toBe('idle');
    w.press({ light: true }).until('staggered');
    const { x } = grusk;
    w.run(20).press({ light: true });
    const after = w.until('hit');
    expect(after.harm).toBe(Math.round(7 * def.takes.cut! * def.staggerTakes!));
    expect(after.harm).toBeGreaterThan(before);
    expect(grusk.x).toBe(x);
    let steps = 0;
    while (grusk.action.kind === 'stagger') w.run(1), steps++;
    expect(steps).toBeGreaterThan(120);
    expect(grusk.poise).toBeCloseTo(def.poise, 0);
  });
});

describe('the second phase', () => {
  const half = () => {
    const made = facing({ ahead: 60, mind: 'grusk' });
    made.grusk.health = Math.floor(made.grusk.maxHealth / 2);
    return made;
  };

  it('begins with a roar at half health, that throws players back without harm', () => {
    const { w, grusk } = half();
    const { x, health } = w.elf();
    expect(w.until('roarStarted')).toMatchObject({ who: grusk.id, windup: roar!.at });
    const phase = w.until('bossPhase');
    expect(phase).toMatchObject({ who: grusk.id, phase: 2 });
    expect(w.all('roared')).toHaveLength(1);
    w.run(20);
    expect(w.elf().x).toBeLessThan(x - 60);
    expect(w.elf().health).toBe(health);
    expect(w.count('hit')).toBe(0);
    w.run(600);
    expect(w.count('bossPhase')).toBe(1);
    expect(paceOf(grusk)).toBe(def.phases![0]);
  });

  it('waits until he is off his knee, and cuts his attack short', () => {
    const { w, grusk } = half();
    grusk.action = { kind: 'stagger', step: 0, length: 50 };
    w.run(45);
    expect(w.count('roarStarted')).toBe(0);
    w.until('bossPhase');
    const other = half();
    does(other.w, other.grusk, 'chop');
    other.w.run(2);
    expect(other.grusk.action.kind).toBe('roar');
  });

  it.each(difficulties.all.map((d) => d.id))('calls up every pile, whatever felled it, on %s, but not those that are dust', (difficulty) => {
    const { w, grusk } = facing({ ahead: 60, mind: 'grusk' }, { difficulty });
    const pile = (ahead: number, more = {}) => w.put('blade', { ahead, mind: null, health: 0, action: { kind: 'pile', step: 100, length: 300, rises: false }, ...more });
    const [broken, twice, dust] = [pile(100), pile(-120, { hasRisen: true }), pile(20)];
    w.state.players[0].faith = 100;
    w.press({ power: true }).until('pileDestroyed');
    expect(w.state.fighters).not.toContain(dust);
    // Longer than a pile lies there when there is no boss.
    w.run(400);
    expect(isPile(broken) && isPile(twice)).toBe(true);
    grusk.health = 1;
    w.until('bossPhase', 1200);
    expect(w.count('roseAgain')).toBe(2);
    w.run(60);
    expect(isAlive(broken) && isAlive(twice)).toBe(true);
    expect(raiseAllPiles(rules(w))).toBe(0);
  });

  it('sweeps twice, and walks and winds up faster', () => {
    const { w, grusk } = facing({ ahead: 60 });
    grusk.phase = 2;
    does(w, grusk, 'sweeps');
    expect(w.all('attackStarted')[0].windup).toBeLessThan(attacks.get('grusk.sweeps').windup);
    // One who is knocked down by the first is out of reach of the second.
    w.run(attacks.get('grusk.sweeps').steps);
    expect(hurts(w)).toHaveLength(1);
    const mind = facing({ ahead: 62, mind: 'grusk', phase: 2, maxHealth: 1e6, health: 4e5 });
    mind.w.run(60 * 40);
    const used = new Set(mind.w.all('attackStarted').map((e) => e.attack));
    expect(used).toContain('grusk.sweeps');
    expect(used).not.toContain('grusk.sweep');
  });
});

describe('his mind', () => {
  it('uses all four moves', () => {
    const { w } = facing({ ahead: 100, mind: 'grusk' });
    w.run(60 * 60);
    expect(new Set(w.all('attackStarted').map((e) => e.attack))).toEqual(new Set(['grusk.sweep', 'grusk.chop', 'grusk.charge', 'grusk.stamp']));
  });

  it('does not charge back and forth at one who keeps away', () => {
    const { w } = facing({ ahead: 150, mind: 'grusk' });
    for (let i = 0; i < 60 * 40; i++) {
      const [elf, grusk] = [w.elf(), w.state.fighters[1]];
      w.hold({ moveX: grusk.x > elf.x ? -1 : 1 }, 1);
    }
    const at = w.all('attackStarted').map((e) => e.attack);
    expect(at.length).toBeGreaterThan(6);
    expect(at.some((a) => a !== 'grusk.charge')).toBe(true);
  });

  it('goes for the player who stands, not the one who is down', () => {
    const { w, grusk } = facing({ ahead: 60, mind: 'grusk' }, { players: 2 });
    Object.assign(w.elf(1), { health: 1e6, x: w.elf().x - 60 });
    w.elf().action = { kind: 'down', step: 0, length: 400 };
    w.until('attackStarted');
    expect(grusk.target).toBe(w.elf(1).id);
  });
});

const gate = stages.get('cinder-road').encounters.at(-1)!;
/** Before the gate, as the screen locks. */
function atGate(setup: Parameters<typeof makeWorld>[0] = {}): TestWorld {
  const w = makeWorld({ stage: 'cinder-road', beacon: 'gate', ...setup });
  w.state.stage.scroll = gate.at;
  w.elf().x = gate.at + 150;
  return w;
}
const ENTERS = ENTRANCE.opens + ENTRANCE.walks + ENTRANCE.stands;

describe('at the gate', () => {
  it('he comes out of it by himself, out of reach, shouts, and has his guard beside him', () => {
    const w = atGate();
    expect(w.until('enemyEntered')).toMatchObject({ def: 'grusk', from: 'gate' });
    const grusk = w.state.fighters.find((f) => f.def === 'grusk')!;
    let steps = 0;
    while (grusk.action.kind === 'enter' && steps++ < 1000) {
      w.run(1);
      expect(grusk.x).toBe(gate.at + VIEW.width / 2);
    }
    expect(Math.abs(steps - ENTERS)).toBeLessThan(3);
    expect(steps / 60).toBeLessThan(4);
    expect(grusk.z).toBeCloseTo(ROAD.depth - ENTRANCE.depth);
    expect(w.count('roared')).toBe(1);
    expect(w.count('bossPhase')).toBe(0);
    expect(w.state.fighters.filter((f) => f.team === 'crown').map((f) => f.def).sort()).toEqual(['blade', 'blade', 'grusk', 'knifer']);
  });

  it('holding Roll has it over with, and a roll by habit does not', () => {
    const w = atGate();
    w.run(20).press({ roll: true });
    const grusk = w.state.fighters.find((f) => f.def === 'grusk')!;
    w.run(35);
    expect(grusk.action.kind).toBe('enter');
    w.hold({ roll: true }, ENTRANCE.holds + 35);
    expect(grusk.action.kind).not.toBe('enter');
    expect(grusk.z).toBeCloseTo(ROAD.depth - ENTRANCE.depth);
    expect(w.count('roared')).toBe(1);
  });

  it('when he falls his guard falls with him, and the stage is over once he has been seen to lie there', () => {
    const w = atGate();
    w.run(ENTERS + 60);
    const grusk = w.state.fighters.find((f) => f.def === 'grusk')!;
    Object.assign(grusk, { health: 1, x: w.elf().x + 34, z: w.elf().z, mind: null, action: { kind: 'idle', step: 0 } });
    w.elf().health = 100;
    w.elf().facing = 1;
    w.press({ light: true });
    while (!w.all('died').some((e) => e.def === 'grusk')) w.press({ light: true });
    w.run(BOSS.hold + 2);
    expect(w.state.fighters.filter((f) => f.team === 'crown' && isAlive(f))).toEqual([]);
    expect(w.count('encounterCleared')).toBe(1);
    expect(w.state.outcome).toBe('playing');
    w.until('stageCleared');
    expect(w.state.fighters).toContain(grusk);
    expect(w.count('roseAgain')).toBe(0);
  });

  it('has more health for a second player, whenever they come, and gives it back when they go', () => {
    const health = (players: number) => atGate({ players }).run(5).state.fighters.find((f) => f.def === 'grusk')!.maxHealth;
    expect(health(2)).toBe(health(1) * (1 + BOSS.perPlayer));
    const w = atGate().run(5);
    const grusk = w.state.fighters.find((f) => f.def === 'grusk')!;
    grusk.health = grusk.maxHealth / 2;
    joinPlayer(w.state, 1, { name: 'TWO', cls: 'cleric' });
    expect(grusk).toMatchObject({ maxHealth: health(2), health: health(2) / 2 });
    leavePlayer(w.state, 1);
    expect(grusk).toMatchObject({ maxHealth: health(1), health: health(1) / 2 });
  });

  /** GDD §4.1 and §4.4, whatever happens. */
  function rulesHold(state: SimState, events: readonly SimEvent[]): void {
    const crown = state.fighters.filter((f) => f.team === 'crown');
    const grusk = crown.find((f) => f.def === 'grusk');
    if (!grusk) return;
    const where = `at step ${state.step}`;
    if (grusk.action.kind !== 'enter' && (grusk.x < state.stage.scroll + BOSS.inside || grusk.x > state.stage.scroll + VIEW.width - BOSS.inside)) throw new Error(`He left the screen, ${where}`);
    if (threatens(grusk) && grusk.action.kind === 'attack' && crown.some((f) => f !== grusk && threatens(f))) throw new Error(`Two attacks to read at once, ${where}`);
    for (const e of events) {
      if (e.type !== 'attackStarted') continue;
      const by = crown.find((f) => f.id === e.who);
      // Counted as one begins: those at the end of theirs may turn to another player when the first falls.
      if (by && by !== grusk && crown.filter((f) => f !== grusk && f.target === by.target && threatens(f)).length > difficulties.get(state.difficulty).attackers) throw new Error(`Too many at once, ${where}`);
      if (e.who !== grusk.id) continue;
      const target = state.fighters.find((f) => f.id === grusk.target)!;
      if (['down', 'rise', 'dead'].includes(target.action.kind) && target.action.step > 0) throw new Error(`Attacked somebody down, ${where}`);
    }
  }

  it('60 fights keep to the rules, and end', () => {
    const ends = { fallen: 0, cleared: 0, playing: 0 };
    for (let seed = 0; seed < 60; seed++) {
      const { state } = makeWorld({ stage: 'cinder-road', beacon: 'gate', seed, difficulty: difficulties.all[seed % 2].id, players: seed % 3 ? 1 : 2 });
      const { play } = bots.all[(seed >> 1) % bots.all.length];
      while (state.outcome === 'playing' && state.step < 60 * 400) rulesHold(state, step(state, state.players.map((_, player) => play(state, player))));
      ends[state.outcome]++;
    }
    expect(ends.playing).toBe(0);
    expect(ends.cleared).toBeGreaterThan(20);
  });
});
