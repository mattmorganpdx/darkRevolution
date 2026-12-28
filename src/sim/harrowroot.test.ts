import { describe, expect, it } from 'vitest';
import { bots } from '../bots';
import { runStage } from '../bots/run';
import { attacks } from '../data/attacks';
import { DAWNBURST } from '../data/classes/cleric';
import { ENTRANCE } from '../data/crowd';
import { difficulties } from '../data/difficulties';
import { fighters } from '../data/fighters';
import { OAK } from '../data/fighters/harrowroot';
import { missiles } from '../data/missiles';
import { patches } from '../data/patches';
import { stages } from '../data/stages';
import { ROLL, VIEW } from '../data/tuning';
import { weapons } from '../data/weapons';
import { bossOf } from '../ui/readout';
import { hurtBoxes, isAlive, step, throwMissile } from '.';
import { worldOf } from './create';
import { beginAttack } from './fighter';
import { partOf } from './parts';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter, Missile } from './types';

const def = fighters.get('harrowroot');
const wood = stages.get('old-oak');
const AT = wood.encounters[0].at;
const rules = (w: TestWorld) => worldOf(w.state, w.events);
const oakOf = (w: TestWorld): Fighter => w.state.fighters.find((f) => f.def === 'harrowroot')!;

/** Before him as the screen locks. */
function under(setup: Parameters<typeof makeWorld>[0] = {}): TestWorld {
  const w = makeWorld({ stage: wood.id, beacon: 'oak', ...setup });
  w.state.stage.scroll = AT;
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: AT + 130 - i * 60, z: 30 }));
  return w.run(1);
}
/** Awake; he has no mind of his own, and nobody can be felled. */
function facing(setup: Parameters<typeof makeWorld>[0] = {}, phase = 1): { w: TestWorld; f: Fighter } {
  const w = under(setup).run(OAK.wakes.steps + 1);
  const f = oakOf(w);
  Object.assign(f, { mind: null, target: w.elf().id, action: { kind: 'idle', step: 0 }, phase });
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { health: 1e6, maxHealth: 1e6, x: AT + 130 - i * 60, vx: 0, action: { kind: 'idle', step: 0 } }));
  w.run(1);
  w.events.length = 0;
  return { w, f };
}
/** A pod on the road, so far in front of an elf and beside them. */
function pod(w: TestWorld, f: Fighter, ahead = 0, beside = 0, left = 100, player = 0): Missile {
  const { x, z } = w.elf(player);
  return Object.assign(throwMissile(rules(w), 'pod', { from: { x: x + ahead, y: 10, z: z + beside }, by: f }), { vx: 0, vy: 0, vz: 0, left });
}
const sendAll = (w: TestWorld, f: Fighter, many: number) => {
  for (let i = 0; i < many; i++) {
    pod(w, f, 24);
    w.press({ light: true }).run(60);
  }
};
const hurts = (w: TestWorld) => w.all('hit').filter((e) => e.whom === w.elf().id);

describe('his bark and his pods', () => {
  it('no weapon hurts his bark: it rings', () => {
    const { w, f } = facing();
    for (const { id } of weapons.all.flatMap((each) => each.attacks)) {
      const before = w.count('turned');
      Object.assign(w.elf(), { x: f.x - 40, z: 58, facing: 1, vx: 0, action: { kind: 'idle', step: 0 } });
      w.strike(id).run(70);
      expect(w.count('turned'), id).toBeGreaterThan(before);
    }
    expect([f.health, partOf(f, 'crack').health, w.count('hit')]).toEqual([f.maxHealth, OAK.pods * OAK.each, 0]);
  });

  it('a pod comes down slowly where its target stood, lies there, and longer on Squire', () => {
    const lies = difficulties.all.map(({ id }) => {
      const { w, f } = facing({ difficulty: id });
      beginAttack(rules(w), f, 'harrowroot.pods', 'own');
      const { x } = w.elf();
      w.until('missileThrown');
      expect(Math.abs(w.until('missileLanded').at.x - x - 16)).toBeLessThan(4);
      const from = w.state.step;
      while (w.state.missiles.some((m) => m.left !== undefined && m.id === w.all('missileThrown')[0].id)) w.run(1);
      return w.state.step - from;
    });
    expect(lies[1]).toBeGreaterThan(110);
    expect(lies[0]).toBeGreaterThan(lies[1] * 1.3);
  });

  it('any blow anywhere near one sends it back, with every move there is', () => {
    for (const { id } of weapons.all.flatMap((each) => each.attacks)) for (const [ahead, beside] of [[0, 0], [30, 0], [-8, 6], [20, -12], [20, 12]]) {
      const { w, f } = facing();
      pod(w, f, ahead, beside);
      w.strike(id).run(50);
      expect(w.count('missileSentBack'), `${id} at ${ahead}, ${beside}`).toBe(1);
    }
  });

  it('somebody who stands there and mashes Hit sends back every pod thrown at them, and does not know why', () => {
    const { w, f } = facing({ difficulty: 'squire' });
    for (let i = 0; i < 3; i++) {
      beginAttack(rules(w), f, 'harrowroot.pods', 'own');
      for (let k = 0; k < 330; k++) w.hold({ light: k % 14 < 5 }, 1);
      if (f.action.kind === 'stoop') break;
    }
    expect(w.count('missileSentBack')).toBeGreaterThanOrEqual(3);
    expect(w.all('missileEnded').filter((e) => e.how === 'opened')).toHaveLength(0);
    expect(f.memory.sags).toBe(1);
  });

  it('it flies to the crack from anywhere on the road, in either phase', () => {
    for (const phase of [1, 2]) for (const x of [20, 150, 240, 330, 460]) for (const z of [0, 32, 64]) {
      const { w, f } = facing({}, phase);
      Object.assign(w.elf(), { x: AT + x, z });
      pod(w, f, 10);
      w.press({ light: true }).run(60);
      expect(partOf(f, 'crack').health, `from ${x}, ${z} in ${phase}`).toBe((OAK.pods - 1) * OAK.each);
    }
  });

  it('goes through whoever is in its way', () => {
    const { w, f } = facing();
    const foe = w.put('twigling', { x: AT + 190, z: 52, mind: null, health: 500 });
    Object.assign(w.elf(), { z: 40 });
    pod(w, f, 24);
    w.press({ light: true }).until('missileSentBack');
    // Low enough to meet it.
    Object.assign(w.state.missiles[0], { vy: 1.6 });
    w.run(60);
    expect(w.all('hit').filter((e) => e.whom === foe.id)).toHaveLength(1);
  });

  it('a Dawnburst sends back every pod in it', () => {
    const { w, f } = facing();
    pod(w, f, 60);
    pod(w, f, -60);
    w.state.players[0].meter = 100;
    w.press({ power: true }).run(DAWNBURST.steps);
    expect(w.count('missileSentBack')).toBe(2);
  });

  it('one that is left opens, and never so many come out that they could not be fought', () => {
    const { w, f } = facing();
    for (let i = 0; i < 6; i++) {
      pod(w, f, 80 + i * 10, 0, 1);
      w.run(4);
    }
    expect(w.all('missileEnded').map((e) => e.how)).toEqual(Array(6).fill('opened'));
    expect(w.state.fighters.filter((e) => e.def === OAK.hatch.fighter)).toHaveLength(OAK.hatch.most);
  });
});

describe('the sag', () => {
  it.each([['knight', 1], ['squire', 1], ['knight', 2]] as const)('comes with the third pod, on %s with %i, and the hollow can be hurt', (difficulty, players) => {
    const { w, f } = facing({ difficulty, players });
    sendAll(w, f, 2);
    expect(f.action.kind).toBe('idle');
    expect(bossOf(w.state)!.poise).toBeCloseTo(1 / 3);
    sendAll(w, f, 1);
    expect(f.action.kind).toBe('stoop');
    w.run(def.stoops!.comes);
    expect(partOf(f, 'hollow').there).toBe(true);
    // From the near edge of the road to the far one.
    for (const z of [12, 32, 60]) {
      const { health } = f;
      Object.assign(w.elf(), { x: f.x - 44, z, facing: 1, action: { kind: 'idle', step: 0 }, chain: null });
      w.press({ light: true }).run(20);
      expect(f.health, `at ${z}`).toBeLessThan(health);
    }
    while (f.action.kind === 'stoop') w.run(1);
    w.run(1);
    expect(partOf(f, 'hollow').there).toBe(false);
    expect(partOf(f, 'crack')).toMatchObject({ there: true, health: OAK.pods * OAK.each });
    expect(JSON.parse(JSON.stringify(w.state))).toEqual(w.state);
  });

  it('puts an end to what he had begun', () => {
    const { w, f } = facing();
    partOf(f, 'crack').health = OAK.each;
    beginAttack(rules(w), f, 'harrowroot.roots', 'own');
    w.run(60);
    expect(w.state.patches.length).toBeGreaterThan(0);
    sendAll(w, f, 1);
    expect(w.state.patches).toEqual([]);
  });
});

describe('at half health', () => {
  it('nobody can take him past it; he gets up, tears his roots out, and walks', () => {
    const { w, f } = facing({ players: 2 });
    partOf(f, 'crack').health = OAK.each;
    sendAll(w, f, 1);
    w.run(20);
    f.health = Math.floor(f.maxHealth * 0.5);
    f.burn = { harm: 9999, every: 1, steps: 1, by: w.elf().id };
    w.until('bossPhase');
    expect(f.health).toBeGreaterThan(f.maxHealth * 0.25);
    w.run(80);
    expect(partOf(f, 'left-foot').there && partOf(f, 'right-foot').there).toBe(true);
    f.mind = 'harrowroot';
    f.turn = { mine: false, left: 1e4 };
    w.elf().x = w.elf(1).x = AT + 40;
    const { x } = f;
    w.run(120);
    expect(f.x).toBeLessThan(x - 30);
    w.run(600);
    expect(f.x).toBeGreaterThanOrEqual(AT + VIEW.width / 2 - OAK.roams - 1);
  });

  it('the hollow is open for as long as a foot is up, and a while after it has come down', () => {
    const { w, f } = facing({}, 2);
    beginAttack(rules(w), f, 'harrowroot.stamp-left', 'own');
    let open = 0;
    const { steps, windup } = attacks.get('harrowroot.stamp-left');
    for (let i = 0; i < steps + 20; i++) {
      w.run(1);
      if (partOf(f, 'hollow').there) open++;
    }
    expect(open).toBeGreaterThan(windup - OAK.stamp.up);
    expect(partOf(f, 'hollow').there).toBe(false);
  });

  it.each(difficulties.all.map((d) => d.id))('one roll gets through the stamp and its ring, whichever way, on %s', (difficulty) => {
    for (const side of ['left', 'right']) for (const dir of [-1, 1] as const) {
      const { w, f } = facing({ difficulty }, 2);
      w.elf().x = AT + (side === 'left' ? 150 : 330);
      beginAttack(rules(w), f, `harrowroot.stamp-${side}`, 'own');
      w.run((f.action as Extract<Fighter['action'], { kind: 'attack' }>).windup - 5).hold({ roll: true, moveX: dir }, 1).run(80);
      expect(hurts(w), `${side} ${dir}`).toHaveLength(0);
    }
  });
});

describe('what he sets going is told early enough', () => {
  it('a root breaks out a second and a half after he begins, and one can walk off it', () => {
    for (const { id } of difficulties.all) {
      const { w, f } = facing({ difficulty: id });
      beginAttack(rules(w), f, 'harrowroot.roots', 'own');
      const { warns } = w.until('patchLaid');
      expect(warns).toBeGreaterThanOrEqual(54);
      // After half a second in which nobody has understood anything.
      w.run(26).hold({ moveX: 1 }, 26).run(30);
      expect(hurts(w), id).toHaveLength(0);
    }
  });

  it('the bough sweeps one half of the road and not the other, and a roll goes through it', () => {
    for (const side of ['left', 'right'] as const) for (const x of [60, 160, 320, 420]) {
      const { w, f } = facing();
      Object.assign(w.elf(), { x: AT + x });
      beginAttack(rules(w), f, `harrowroot.branch-${side}`, 'own');
      w.run(190);
      expect(hurts(w).length > 0, `${side}, standing at ${x}`).toBe(side === 'left' ? x < 240 : x > 240);
    }
    const { shape, moves = 0 } = patches.get('harrowroot.bough');
    expect(((shape.is === 'strip' ? shape.width : 0) + 16) / (moves + ROLL.along / ROLL.steps)).toBeLessThan(ROLL.safe);
  });
});

describe('his mind', () => {
  it('begins with pods, is never long without them while he stands, nor without his feet once he walks', () => {
    for (const phase of [1, 2]) {
      const { w, f } = facing({}, phase);
      Object.assign(f, { mind: 'harrowroot', memory: { home: f.x } });
      w.run(60 * 90);
      const kinds = w.all('attackStarted').filter((e) => e.who === f.id).map((e) => e.attack.replace(/^harrowroot\.(\w+).*/, '$1'));
      const main = phase > 1 ? 'stamp' : 'pods';
      expect(kinds[0]).toBe(main);
      expect(new Set(kinds)).toEqual(new Set(phase > 1 ? ['stamp', 'pods', 'branch'] : ['pods', 'roots', 'branch']));
      for (let i = 0; i + 3 <= kinds.length; i++) expect(kinds.slice(i, i + 3)).toContain(main);
    }
  });

  it('throws one pod at each of two', () => {
    const { w, f } = facing({ players: 2 });
    Object.assign(f, { mind: 'harrowroot', memory: { home: f.x } });
    w.elf(1).x = AT + 380;
    while (w.count('missileLanded') < 2) w.run(1);
    const [a, b] = w.all('missileLanded').map((e) => e.at.x);
    expect(Math.abs(a - b)).toBeGreaterThan(150);
  });
});

describe('his coming and his going', () => {
  it('he stands there before anybody comes near, wakes in three seconds, and harms nobody by it', () => {
    const w = under();
    const { health } = w.elf();
    expect(bossOf(w.state)).toBeNull();
    w.run(OAK.wakes.steps);
    expect(w.count('roared')).toBe(1);
    expect(w.elf().health).toBe(health);
    expect(bossOf(w.state)).not.toBeNull();
    const again = under().hold({ roll: true }, ENTRANCE.holds + OAK.wakes.steps / ENTRANCE.hurry + 4);
    expect(oakOf(again).action.kind).not.toBe('enter');
  });

  it('what came out of his pods goes with him, he stands there for good, and the stage is over', () => {
    const { w, f } = facing({}, 2);
    w.put('twigling', { ahead: 60 });
    Object.assign(f, { health: 1 });
    f.burn = { harm: 5, every: 1, steps: 3, by: w.elf().id };
    w.until('died');
    w.run(3);
    expect(w.state.fighters.filter((e) => e.team === 'crown' && isAlive(e))).toEqual([]);
    w.until('stageCleared', 900);
    expect(w.state.fighters).toContain(f);
  });
});

describe('the whole fight, on a first try', () => {
  const tries = (bot: string, difficulty: string, games = 40) => {
    const runs = Array.from({ length: games }, (_, i) => runStage({ stage: wood.id, beacon: 'oak', difficulty, seed: i + 1, players: bot.split('+').map(() => ({ name: 'BOT', cls: 'cleric' })) }, bot, { most: 60 * 60 * 8 }));
    expect(runs.filter((r) => r.end === 'stuck')).toEqual([]);
    const won = runs.filter((r) => r.end === 'cleared');
    return { won: won.length / games, seconds: won.reduce((sum, r) => sum + r.steps / 60, 0) / Math.max(1, won.length) };
  };

  it('on Squire a child wins, and so mostly does somebody who only presses Hit', { timeout: 240_000 }, () => {
    expect(tries('child', 'squire').won).toBeGreaterThan(0.85);
    expect(tries('masher', 'squire').won).toBeGreaterThan(0.6);
  });

  it('on Knight mashing never does it, and rolling and ending his cuts with Big does about half the time', { timeout: 240_000 }, () => {
    expect(tries('masher', 'knight').won).toBeLessThan(0.05);
    const { won, seconds } = tries('learner', 'knight');
    expect(won).toBeGreaterThan(0.25);
    expect(won).toBeLessThan(0.75);
    expect(seconds).toBeGreaterThan(70);
    expect(seconds).toBeLessThan(160);
  });

  it('keeps to the rules, whoever plays', { timeout: 240_000 }, () => {
    for (let seed = 0; seed < 20; seed++) {
      const { state } = makeWorld({ stage: wood.id, beacon: 'oak', seed, difficulty: difficulties.all[seed % 2].id, players: seed % 3 ? 1 : 2 });
      const { play } = bots.all[seed % bots.all.length];
      while (state.outcome === 'playing' && state.step < 60 * 700) {
        step(state, state.players.map((_, player) => play(state, player, seed)));
        const f = state.fighters.find((each) => each.def === 'harrowroot');
        if (!f || !isAlive(f) || f.action.kind === 'enter') continue;
        if (f.phase < 2 && f.health < f.maxHealth * 0.29) throw new Error(`A phase skipped, at step ${state.step}`);
        for (const { box } of hurtBoxes(f)) if (box.x0 < state.stage.scroll || box.x1 > state.stage.scroll + VIEW.width) throw new Error(`Off the screen, at step ${state.step}`);
        for (const m of state.missiles) if (missiles.get(m.missile).lies && m.left !== undefined && (m.x < state.stage.scroll || m.x > state.stage.scroll + VIEW.width)) throw new Error(`A pod out of reach, at step ${state.step}`);
      }
      expect(state.outcome, `seed ${seed}, ${bots.all[seed % bots.all.length].id}`).not.toBe('playing');
    }
  });
});

describe('Root', () => {
  const holding = (weapon: string) => makeWorld({ players: [{ name: 'A', cls: 'cleric', gifts: { [weapon]: ['root'] } }] });

  it('holds whoever a great blow lands on where they stand, with every weapon', () => {
    for (const { id, great } of weapons.all) for (const attack of great) {
      // One that drags them in holds them where they come to: `found.test.ts`.
      if (attacks.get(attack).pulls) continue;
      const w = holding(id);
      const foe = w.put('blade', { ahead: 34, health: 1e4, maxHealth: 1e4, mind: null });
      w.strike(attack);
      const { steps } = w.until('rooted');
      const { x, z } = foe;
      expect(foe.action.kind, attack).toBe('stagger');
      w.run(steps - 4);
      expect([foe.x, foe.z, foe.action.kind], attack).toEqual([x, z, 'stagger']);
      // One of many blows holds them anew with each.
      w.run(40);
      expect(foe.rooted).toBeUndefined();
    }
  });

  it('and nobody a small one does', () => {
    const w = holding('sword');
    w.put('blade', { ahead: 30, mind: null, health: 1e4 });
    w.strike('sword.light1').run(40);
    expect([w.count('hit'), w.count('rooted')]).toEqual([1, 0]);
  });

  it('keeps a boss from walking, and not from striking', () => {
    const w = holding('twinhead');
    const foe = w.put('grusk', { ahead: 50, health: 1e5, maxHealth: 1e5 });
    w.elf().health = 1e6;
    w.strike('twinhead.sweep').until('rooted');
    expect(foe.action.kind).not.toBe('stagger');
    const { x } = foe;
    w.elf().x -= 200;
    w.run(40);
    expect(foe.x).toBe(x);
    w.elf().x += 160;
    foe.rooted = 1e4;
    w.until('attackStarted', 900);
    expect(w.all('attackStarted').some((e) => e.who === foe.id)).toBe(true);
  });
});
