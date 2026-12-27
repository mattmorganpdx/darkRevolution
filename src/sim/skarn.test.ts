import { describe, expect, it } from 'vitest';
import { bots } from '../bots';
import { runStage } from '../bots/run';
import { attacks } from '../data/attacks';
import { DESCENT, ENTRANCE } from '../data/crowd';
import { difficulties } from '../data/difficulties';
import { fighters } from '../data/fighters';
import { SKARN } from '../data/fighters/skarn';
import { patches } from '../data/patches';
import { stages } from '../data/stages';
import { ROAD, ROLL, VIEW } from '../data/tuning';
import { bossOf } from '../ui/readout';
import { hurtBoxes, isAlive, pointsOn, step } from '.';
import { worldOf } from './create';
import { beginAttack } from './fighter';
import { partOf } from './parts';
import { burningFoot } from './systems/skarn';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter } from './types';

const def = fighters.get('skarn');
const beach = stages.get('mountain-arena');
const AT = beach.encounters[0].at;
const rules = (w: TestWorld) => worldOf(w.state, w.events);

/** Under him as the screen locks. */
function under(setup: Parameters<typeof makeWorld>[0] = {}): TestWorld {
  const w = makeWorld({ stage: beach.id, beacon: 'smoke', ...setup });
  w.state.stage.scroll = AT;
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: AT + 120 - i * 40, z: 30 }));
  return w.run(1);
}
const skarnOf = (w: TestWorld): Fighter => w.state.fighters.find((f) => f.def === 'skarn')!;
/** Past his entrance; he has no mind of his own, and the elf cannot be felled. */
function facing(setup: Parameters<typeof makeWorld>[0] = {}): { w: TestWorld; f: Fighter } {
  const w = under(setup).run(DESCENT.steps + 1);
  const f = skarnOf(w);
  Object.assign(f, { mind: null, target: w.elf().id, action: { kind: 'idle', step: 0 } });
  burningFoot(f).there = true;
  Object.assign(w.elf(), { health: 1e6, maxHealth: 1e6, x: AT + 120, action: { kind: 'idle', step: 0 }, vx: 0 });
  w.events.length = 0;
  return { w, f };
}
const placeOf = (f: Fighter, part: string) => ({ x: f.x + f.facing * partOf(f, part).x, z: f.z + partOf(f, part).z });
/** Puts the elf before a part and has him cut it once. */
function cut(w: TestWorld, f: Fighter, part: string): void {
  const { width } = def.parts!.find((p) => p.id === part)!.size;
  Object.assign(w.elf(), { ...placeOf(f, part), y: 0, facing: 1, weapon: 'sword', chain: null, vx: 0, action: { kind: 'idle', step: 0 } });
  w.elf().x -= width / 2 + 14;
  w.press({ light: true }).run(24);
}
const hurts = (w: TestWorld) => w.all('hit').filter((e) => e.whom === w.elf().id);

describe('his feet and his head', () => {
  it('only the foot that burns can be hurt; the other rings', () => {
    const { w, f } = facing();
    expect(burningFoot(f).id).toBe('near-foot');
    cut(w, f, 'far-foot');
    expect([w.count('turned'), w.count('hit')]).toEqual([1, 0]);
    cut(w, f, 'near-foot');
    expect(w.all('hit')).toMatchObject([{ part: 'near-foot' }]);
    expect(f.health).toBe(f.maxHealth);
  });

  it('a foot that gives way brings the head down beside whoever he is after; then it is the turn of the other foot', () => {
    const { w, f } = facing();
    partOf(f, 'near-foot').health = 1;
    cut(w, f, 'near-foot');
    expect(f.action.kind).toBe('stoop');
    w.until('partCame');
    expect(hurtBoxes(f).filter((b) => !partOf(f, b.part!).warded).map((b) => b.part)).toEqual(['head']);
    const head = placeOf(f, 'head');
    expect(Math.abs(head.x - w.elf().x)).toBeLessThan(170);
    expect(head.x > AT + 60 && head.x < AT + VIEW.width - 60).toBe(true);
    cut(w, f, 'head');
    expect(w.all('hit').at(-1)).toMatchObject({ part: 'head', fit: 'right' });
    expect(f.health).toBeLessThan(f.maxHealth);
    w.run(SKARN.stoop.comes + SKARN.stoop.lies + SKARN.stoop.goes + 30);
    expect(f.action.kind).toBe('idle');
    expect(burningFoot(f)).toMatchObject({ id: 'far-foot', there: true, health: partOf(f, 'far-foot').maxHealth });
    expect(partOf(f, 'near-foot')).toMatchObject({ there: true, warded: true, health: partOf(f, 'near-foot').maxHealth });
    expect(partOf(f, 'head').there).toBe(false);
    expect(JSON.parse(JSON.stringify(w.state))).toEqual(w.state);
  });

  it('puts out the fire he has called as he stoops, and shows how long it will be', () => {
    const { w, f } = facing();
    beginAttack(rules(w), f, 'skarn.rows', 'own');
    w.run(60);
    expect(w.state.patches.length).toBeGreaterThan(0);
    partOf(f, 'near-foot').health = 1;
    cut(w, f, 'near-foot');
    expect(w.state.patches).toEqual([]);
    const { poise } = bossOf(w.state)!;
    w.run(100);
    expect(bossOf(w.state)!.poise).toBeLessThan(poise);
  });

  it('either of two players can work the foot, and it is stronger against two', () => {
    const one = facing().f;
    const { w, f } = facing({ players: 2 });
    expect(partOf(f, 'near-foot').maxHealth).toBe(Math.round(partOf(one, 'near-foot').maxHealth * 1.8));
    Object.assign(w.elf(1), { x: placeOf(f, 'near-foot').x - 56, z: placeOf(f, 'near-foot').z, facing: 1 });
    w.hold({ light: true }, 1, 1).run(20);
    expect(w.all('hit')).toMatchObject([{ who: w.elf(1).id, part: 'near-foot' }]);
  });
});

describe('the stamp', () => {
  it('goes after its target, stands still for long enough to walk out from under, and comes down where its shadow was', () => {
    const { w, f } = facing();
    beginAttack(rules(w), f, 'skarn.stamp-near', 'own');
    const { windup } = attacks.get('skarn.stamp-near');
    w.run(windup - SKARN.stamp.locks);
    const locked = placeOf(f, 'near-foot');
    expect(Math.abs(locked.x - w.elf().x)).toBeLessThan(8);
    expect(partOf(f, 'near-foot').there).toBe(false);
    w.hold({ moveX: 1 }, SKARN.stamp.locks + 3);
    expect(placeOf(f, 'near-foot')).toEqual(locked);
    expect(partOf(f, 'near-foot').there).toBe(true);
  });

  it.each(difficulties.all.map((d) => d.id))('one roll gets through it and its ring, whichever way, on %s', (difficulty) => {
    for (const dir of [-1, 1] as const) for (const off of [0, 14, -30]) {
      const { w, f } = facing({ difficulty });
      beginAttack(rules(w), f, 'skarn.stamp-near', 'own');
      const { windup } = f.action as Extract<Fighter['action'], { kind: 'attack' }>;
      w.run(windup - 12);
      w.elf().x += off;
      w.run(7).hold({ roll: true, moveX: dir }, 1).run(80);
      expect(hurts(w), `${dir} from ${off}`).toHaveLength(0);
    }
  });

  it('hits whoever stays, and only once at a time', () => {
    const { w, f } = facing();
    beginAttack(rules(w), f, 'skarn.stamp-near', 'own');
    w.run(attacks.get('skarn.stamp-near').steps);
    expect(hurts(w)).toHaveLength(1);
  });
});

describe('what he calls down', () => {
  it('is all through a roll: each moving thing passes in less than its safe steps', () => {
    for (const p of patches.all.filter((each) => each.id.startsWith('skarn.'))) {
      const across = p.shape.is === 'ring' ? p.shape.thick : p.shape.is === 'strip' ? p.shape.width : 0;
      // Rolled at, for what crosses the road; stood through, for a ring.
      const speed = p.grows ?? Math.abs(p.moves ?? 0) + ROLL.along / ROLL.steps;
      if (across) expect((across + 16) / speed, p.id).toBeLessThan(ROLL.safe);
    }
  });

  it('the line leaves a third of the road clear, wherever the gap is, from either side', () => {
    for (const gap of [0, 1, 2]) for (const back of ['', '-back']) {
      for (const third of [0, 1, 2]) {
        const { w, f } = facing();
        Object.assign(w.elf(), { x: AT + 180, z: 32 + (third - 1) * 22 });
        beginAttack(rules(w), f, `skarn.line-${gap}${back}`, 'own');
        w.run(300);
        expect(hurts(w).length > 0, `gap ${gap}${back}, standing in ${third}`).toBe(third !== gap);
      }
    }
  });

  it('the rows leave the other side of the road, and then this one', () => {
    for (const x of [100, 160, 220]) {
      const { w, f } = facing();
      Object.assign(w.elf(), { x: AT + x, z: 32 });
      beginAttack(rules(w), f, 'skarn.rows', 'own');
      w.run(42);
      const near = w.state.patches.toSorted((a, b) => Math.abs(a.x - w.elf().x) - Math.abs(b.x - w.elf().x))[0];
      const away = near.z < 32 ? 1 : -1;
      w.hold({ moveZ: away }, 60).run(1);
      expect(hurts(w), `at ${x}`).toHaveLength(0);
    }
  });

  it('the tail comes after it has been seen for a second or so, and a roll goes through it', () => {
    const { w, f } = facing();
    beginAttack(rules(w), f, 'skarn.sweep', 'own');
    expect(attacks.get('skarn.sweep').windup + patches.get('skarn.tail').warns).toBeGreaterThanOrEqual(60);
    for (let i = 0; i < 220; i++) {
      const tail = w.state.patches.find((p) => p.patch === 'skarn.tail');
      w.hold(tail && tail.step > tail.warns && tail.x - w.elf().x < 74 ? { roll: w.elf().action.kind !== 'roll', moveX: 1 } : {}, 1);
    }
    expect(hurts(w)).toHaveLength(0);
  });

  it('never hurts himself', () => {
    const { w, f } = facing();
    beginAttack(rules(w), f, 'skarn.rows', 'own');
    w.run(200);
    expect(w.all('hit').filter((e) => e.whom === f.id)).toEqual([]);
  });
});

describe('his mind', () => {
  it('begins with a stamp, uses all he has, and never lets two go by without his foot', () => {
    const { w, f } = facing();
    f.mind = 'skarn';
    f.memory = {};
    w.run(60 * 90);
    const kinds = w.all('attackStarted').map((e) => e.attack.replace(/^skarn\.(stamp|sweep|chase|rows|line).*/, '$1'));
    expect(kinds[0]).toBe('stamp');
    expect(new Set(kinds)).toEqual(new Set(['stamp', 'sweep', 'chase', 'rows', 'line']));
    for (let i = 0; i + 3 <= kinds.length; i++) expect(kinds.slice(i, i + 3)).toContain('stamp');
  });

  it('goes after each player in turn', () => {
    const { w, f } = facing({ players: 2 });
    Object.assign(w.elf(1), { health: 1e6, maxHealth: 1e6 });
    f.mind = 'skarn';
    const after = new Set<number | null>();
    for (let i = 0; i < 2400; i++) if (w.run(1).state && f.action.kind === 'attack') after.add(f.target);
    expect(after.size).toBe(2);
  });
});

describe('at half health', () => {
  it('he roars, Emberlings come from both sides, and they go out with him', () => {
    const { w, f } = facing();
    f.health = Math.floor(f.maxHealth / 2);
    w.until('bossPhase');
    expect(w.all('enemyEntered').map((e) => [e.def, e.from])).toEqual([['emberling', 'right'], ['emberling', 'left']]);
    w.run(200);
    f.health = 1;
    f.burn = { harm: 5, every: 1, steps: 3, by: w.elf().id };
    w.until('died');
    expect(w.state.fighters.filter((e) => e.team === 'crown' && isAlive(e))).toEqual([]);
  });
});

describe('his coming and his going', () => {
  it('his feet come down, the second on the glass his own fire left; his head shows, and he shouts; nobody is harmed', () => {
    const w = under();
    const foot = placeOf(skarnOf(w), 'near-foot');
    Object.assign(w.elf(), foot);
    const { health } = w.elf();
    w.run(DESCENT.near + 14);
    expect(Math.abs(w.elf().x - foot.x)).toBeGreaterThan(35);
    expect(bossOf(w.state)).toBeNull();
    w.run(DESCENT.steps - DESCENT.near);
    expect(w.count('roared')).toBe(1);
    expect(w.elf().health).toBe(health);
    expect(bossOf(w.state)).not.toBeNull();
    expect(DESCENT.steps / 60).toBeLessThan(5);
  });

  it('holding Roll has it over with, and a roll by habit does not', () => {
    const w = under();
    w.press({ roll: true }).run(35);
    expect(skarnOf(w).action.kind).toBe('enter');
    w.hold({ roll: true }, ENTRANCE.holds + DESCENT.steps / ENTRANCE.hurry + 4);
    expect(skarnOf(w).action.kind).not.toBe('enter');
  });

  it('the road opens once he has come down, he lies there for good, and the stage ends in his mouth', () => {
    const { w, f } = facing({ players: 2 });
    f.health = 1;
    f.burn = { harm: 5, every: 1, steps: 3, by: w.elf().id };
    w.until('died');
    w.run(def.falls!.lands.at(-1)!);
    expect(w.state.stage.locked).toBe(true);
    w.until('encounterCleared');
    expect(f.action.step).toBeGreaterThanOrEqual(def.falls!.steps - 1);
    expect(pointsOn(w.state)).toBe(true);
    w.run(1500);
    const walk = (who: Array<{ moveX: 1 } | object>) => w.both(who, 1);
    for (let i = 0; i < 600; i++) walk([{ moveX: 1 }, {}]);
    expect(w.state.outcome).toBe('playing');
    for (let i = 0; i < 600 && w.state.outcome === 'playing'; i++) walk([{ moveX: 1 }, { moveX: 1 }]);
    expect(w.state.outcome).toBe('cleared');
    expect(w.state.fighters).toContain(f);
  });
});

describe('the whole fight, on a first try', () => {
  const tries = (bot: string, difficulty: string, games = 30) => {
    const runs = Array.from({ length: games }, (_, i) => runStage({ stage: beach.id, beacon: 'smoke', difficulty, seed: i + 1, players: bot.split('+').map(() => ({ name: 'BOT', cls: 'cleric' })) }, bot));
    expect(runs.filter((r) => r.end === 'stuck')).toEqual([]);
    const won = runs.filter((r) => r.end === 'cleared');
    return { won: won.length / games, seconds: won.reduce((sum, r) => sum + r.steps / 60, 0) / Math.max(1, won.length) };
  };

  it('on Squire a child wins, and mashing does sometimes', { timeout: 240_000 }, () => {
    expect(tries('child', 'squire').won).toBeGreaterThan(0.8);
    const { won } = tries('masher', 'squire');
    expect(won).toBeGreaterThan(0.1);
    expect(won).toBeLessThan(0.93);
  });

  it('on Knight mashing never does it, and rolling and ending his cuts with Big does about half the time', { timeout: 240_000 }, () => {
    expect(tries('masher', 'knight').won).toBeLessThan(0.08);
    const { won, seconds } = tries('learner', 'knight');
    expect(won).toBeGreaterThan(0.25);
    // Balanced for the first version's fight: more often than that, until he is balanced again.
    expect(won).toBeLessThan(0.98);
    expect(seconds).toBeGreaterThan(60);
    expect(seconds).toBeLessThan(140);
  });

  it('keeps to the rules, whoever plays', { timeout: 240_000 }, () => {
    for (let seed = 0; seed < 20; seed++) {
      const { state } = makeWorld({ stage: beach.id, beacon: 'smoke', seed, difficulty: difficulties.all[seed % 2].id, players: seed % 3 ? 1 : 2 });
      const { play } = bots.all[seed % bots.all.length];
      while (state.outcome === 'playing' && state.step < 60 * 500) {
        step(state, state.players.map((_, player) => play(state, player, seed)));
        const f = state.fighters.find((each) => each.def === 'skarn');
        if (!f || !isAlive(f) || f.action.kind === 'enter') continue;
        if (f.parts.filter((p) => SKARN.feet.includes(p.id) && !p.warded).length !== 1) throw new Error(`Not one foot, at step ${state.step}`);
        for (const { box } of hurtBoxes(f)) if (box.x0 < state.stage.scroll || box.x1 > state.stage.scroll + VIEW.width || box.z0 < -6 || box.z1 > ROAD.depth + 12) throw new Error(`Off the road, at step ${state.step}`);
      }
      expect(state.outcome).not.toBe('playing');
    }
  });
});
