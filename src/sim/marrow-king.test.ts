import { describe, expect, it } from 'vitest';
import { bots } from '../bots';
import { attacks } from '../data/attacks';
import { BOSS } from '../data/crowd';
import { difficulties } from '../data/difficulties';
import { fighters } from '../data/fighters';
import { KING, THRONE } from '../data/fighters/marrow-king';
import { patches } from '../data/patches';
import { stages } from '../data/stages';
import { ROAD, ROLL, VIEW } from '../data/tuning';
import { weapons } from '../data/weapons';
import { step } from '.';
import { hurtBox, hurtBoxes } from './boxes';
import { worldOf } from './create';
import { addFighter, beginAttack, isAlive } from './fighter';
import { partOf } from './parts';
import { layPatch } from './patches';
import { willRise } from './systems/piles';
import { threatens } from './systems/turns';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter } from './types';

const def = fighters.get('marrow-king');
const [seat] = stages.get('throne').encounters;
const REINS = KING.pulls.map((p) => p.rein);
const rules = (w: TestWorld) => worldOf(w.state, w.events);

/** Before the seat, as the screen locks. The elf cannot be felled unless told otherwise. */
function atSeat(setup: Parameters<typeof makeWorld>[0] = {}, health = 1e6): { w: TestWorld; king: Fighter } {
  const w = makeWorld({ stage: 'throne', beacon: 'heart', ...setup });
  w.state.stage.scroll = seat.at;
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: seat.at + 200 + 40 * i, z: 26, health, maxHealth: health }));
  w.run(2);
  return { w, king: w.state.fighters.find((f) => f.def === 'marrow-king')! };
}
/** The same once he is awake, with no mind of his own. */
function seated(setup: Parameters<typeof makeWorld>[0] = {}) {
  const made = atSeat(setup);
  made.w.run(THRONE.enters + 2);
  Object.assign(made.king, { mind: null, action: { kind: 'idle', step: 0 } });
  made.w.state.patches = [];
  made.w.events.length = 0;
  return made;
}
/** Down on the floor, on his feet. */
function floored(ahead = 60, setup: Parameters<typeof makeWorld>[0] = {}) {
  const made = seated(setup);
  for (const p of made.king.parts) Object.assign(p, { there: false, health: 0 });
  Object.assign(made.king, { warded: false, phase: 2, y: 0, vy: 0, x: made.w.elf().x + ahead, z: made.w.elf().z, facing: -1 });
  return made;
}
const does = (w: TestWorld, king: Fighter, id: string) => beginAttack(rules(w), king, `king.${id}`, 'own');
const hurts = (w: TestWorld) => w.all('hit').filter((e) => e.whom === w.elf().id);
/** Hits a rein with the sword until it is cut. */
function cut(w: TestWorld, king: Fighter, rein: string) {
  const { x, z } = partOf(king, rein);
  for (let i = 0; i < 2000 && partOf(king, rein).there; i++) {
    Object.assign(w.elf(), { x: king.x + king.facing * x - 26, z: king.z + z, facing: 1 });
    w.press({ light: true });
  }
}

describe('his entrance', () => {
  it('he wakes on his seat in the middle, however his stage says he comes, and shows what a rein does and that it can break', () => {
    const { w, king } = atSeat();
    expect(king).toMatchObject({ x: seat.at + VIEW.width / 2, y: THRONE.y, z: ROAD.depth, warded: true });
    expect(w.until('patchLaid').patch).toBe(THRONE.shows.patch);
    expect(w.until('partBroken').part).toBe(THRONE.old);
    // The fire is out by then, or as good as.
    const { warns, lives } = patches.get(THRONE.shows.patch);
    expect(THRONE.pulls + warns + lives).toBeLessThanOrEqual(THRONE.snaps + 4);
    w.until('roared');
    w.run(THRONE.enters);
    expect(hurts(w)).toHaveLength(0);
    expect(THRONE.enters / 60).toBeLessThan(4);

    const inMountain = makeWorld({ stage: 'inside-the-mountain' });
    const encounter = stages.get('inside-the-mountain').encounters.find((e) => e.boss)!;
    Object.assign(inMountain.state.stage, { scroll: encounter.at, cleared: stages.get('inside-the-mountain').encounters.filter((e) => e !== encounter).map((e) => e.id), lit: stages.get('inside-the-mountain').beacons.map((b) => b.id) });
    inMountain.elf().x = encounter.at + 100;
    inMountain.until('enemyEntered', 900);
    expect(inMountain.state.fighters.find((f) => f.def === 'marrow-king')).toMatchObject({ x: encounter.at + VIEW.width / 2, y: THRONE.y });
  });

  it('holding Roll has it over with, and nothing of it is left out', () => {
    const { w, king } = atSeat();
    w.hold({ roll: true }, 75);
    expect(king.action.kind).not.toBe('enter');
    for (const what of ['partBroken', 'roared'] as const) expect(w.count(what)).toBe(1);
  });
});

describe('on his seat', () => {
  it('nothing reaches him: no weapon is that long, up or along', () => {
    const top = Math.max(...weapons.all.flatMap((v) => [...v.light, v.heavy, v.swapStrike]).flatMap((a) => a.spans.map((s) => s.box.y1)));
    const { king } = seated();
    expect(hurtBox(king).y0).toBeGreaterThan(top);
    expect(hurtBoxes(king).filter((b) => b.part).map((b) => b.part)).toEqual([...def.bars!.health!].sort((a, b) => partOf(king, b).x - partOf(king, a).x));
    for (const { part, box } of hurtBoxes(king)) if (part) expect(box.y0).toBe(0);
  });

  it('pulls his three reins in turn, each with a warning a person can read, and only those that are whole', () => {
    const { w, king } = seated({ difficulty: 'squire' });
    king.mind = 'marrow-king';
    w.elf().x = seat.at + 40;
    const reinOf = (attack: string) => KING.pulls.find((p) => p.attacks.includes(attack))!.rein;
    const next = () => {
      for (;;) {
        const { def: who, attack } = w.until('attackStarted', 3000);
        if (who === 'marrow-king') return reinOf(attack);
      }
    };
    expect([next(), next(), next()]).toEqual(REINS);
    for (const id of ['rein-floor', 'rein-bones']) Object.assign(partOf(king, id), { there: false, health: 0 });
    expect([next(), next()]).toEqual(['rein-fire', 'rein-fire']);
    for (const { attacks: ids } of KING.pulls) for (const id of ids) {
      const { windup, makes } = attacks.get(id);
      for (const m of makes!) if ('patch' in m) expect(windup + patches.get(m.patch).warns, id).toBeGreaterThan(60);
    }
  });

  it('a rein that is cut lets go of what it was doing', () => {
    const { w, king } = seated();
    Object.assign(partOf(king, 'rein-fire'), { health: 1 });
    does(w, king, 'breath-left');
    cut(w, king, 'rein-fire');
    expect(king.action.kind).toBe('hurt');
    w.run(120);
    expect(w.count('patchLaid')).toBe(0);
  });

  it('comes down when the last is cut, onto his knees, and only then can he be hurt', () => {
    const { w, king } = seated();
    for (const rein of REINS) {
      expect(king.warded).toBe(true);
      cut(w, king, rein);
    }
    w.until('bossPhase');
    expect(king).toMatchObject({ warded: false, phase: 2, action: { kind: 'stagger' } });
    expect(king.z).toBeCloseTo(THRONE.lands, 0);
    expect(king.health).toBe(king.maxHealth);
    Object.assign(w.elf(), { x: king.x - 30, z: king.z, facing: 1 });
    w.press({ light: true }).until('hit');
    expect(king.health).toBeLessThan(king.maxHealth);
  });

  it('calls no more Blackbones than he may have about him, and their Sparks are paid once', () => {
    const { w, king } = seated();
    king.mind = 'marrow-king';
    for (const id of ['rein-floor', 'rein-fire']) Object.assign(partOf(king, id), { there: false, health: 0 });
    let most = 0;
    for (let i = 0; i < 60 * 40; i++) {
      w.run(1);
      const about = w.state.fighters.filter((f) => f.team === 'crown' && f !== king && (isAlive(f) || willRise(f)));
      most = Math.max(most, about.length);
      if (i % 600 === 599) for (const f of about) Object.assign(f, { health: 1, burn: { harm: 1, every: 1, steps: 1, by: w.elf().id } });
    }
    expect(most).toBe(KING.guard);
    expect(w.all('enemyEntered').length).toBeGreaterThan(3);
    const kinds = new Set(w.all('sparksGained').map((e) => e.amount));
    expect(w.count('sparksGained')).toBe(kinds.size);
  });
});

describe('ground that moves and burns', () => {
  it('the tilt carries everybody, no faster than an elf can walk against, and never off the road or into a place there is no leaving', () => {
    for (const side of ['left', 'right']) {
      const { w, king } = seated();
      const from = w.elf().x;
      does(w, king, `tilt-${side}`);
      const { windup, steps } = attacks.get(`king.tilt-${side}`);
      const { warns, lives, slides } = patches.get('tilt');
      expect(slides!).toBeLessThan(fighters.get('elf').speed.along * 0.7);
      w.run(windup + warns + lives + 5);
      expect(Math.sign(w.elf().x - from)).toBe(side === 'left' ? -1 : 1);
      // As far as it goes, she is on the screen still, and once it is over nothing holds her there.
      expect(w.elf().x).toBeGreaterThanOrEqual(seat.at + ROAD.margin);
      expect(w.elf().x).toBeLessThanOrEqual(seat.at + VIEW.width - ROAD.margin);
      w.run(steps);
      expect(w.state.patches).toHaveLength(0);
      const x = w.elf().x;
      w.hold({ moveX: side === 'left' ? 1 : -1 }, 30);
      expect(Math.abs(w.elf().x - x)).toBeGreaterThan(40);
    }
  });

  it('can be walked against the whole way, and holds nobody against a rock', () => {
    const { w, king } = seated();
    w.elf().x = seat.at + 60;
    does(w, king, 'tilt-left');
    const { windup } = attacks.get('king.tilt-left');
    const { warns, lives } = patches.get('tilt');
    w.run(windup).hold({ moveX: 1 }, warns + lives);
    expect(w.elf().x).toBeGreaterThan(seat.at + 180);

    const yard = makeWorld();
    yard.state.things.push({ id: 900, thing: 'stone', x: yard.elf().x - 40, z: yard.elf().z, health: null, holds: null });
    layPatch(rules(yard), 'tilt', { x: yard.elf().x, z: 32, dir: -1 });
    yard.run(warns + lives);
    expect(yard.elf().x).toBeGreaterThan(yard.state.things[0].x + 10);
    const x = yard.elf().x;
    yard.hold({ moveX: 1 }, 20);
    expect(yard.elf().x).toBeGreaterThan(x + 20);
  });

  it('whoever sees the fire marked has time to walk out of it, from anywhere, and there is always a place to stand', () => {
    const speed = fighters.get('elf').speed.along;
    for (const id of ['king.breath-left', 'king.breath-right', 'king.breath-sides']) {
      const strips = attacks.get(id).makes!.flatMap((m) => ('patch' in m ? [{ x: VIEW.width / 2 - m.x, ...patches.get(m.patch) }] : []));
      const safe = Array.from({ length: VIEW.width - 2 * ROAD.margin }, (_, i) => i + ROAD.margin).filter((x) => strips.every((s) => s.shape.is === 'strip' && Math.abs(x - s.x) > s.shape.width / 2 + 8));
      expect(safe.length, id).toBeGreaterThan(150);
      for (let x = ROAD.margin; x <= VIEW.width - ROAD.margin; x += 10) {
        const far = Math.min(...safe.map((s) => Math.abs(s - x)));
        // Walking, and one roll.
        expect(Math.max(0, far - ROLL.along) / speed + ROLL.steps, `${id} from ${x}`).toBeLessThan(strips[0].warns + 20);
      }
    }
  });
});

describe('on the floor', () => {
  const LATE = 5;
  it.each(['chain', 'thrust', 'ring'])('a roll towards him as each blow lands goes through the %s, on either difficulty and in every phase', (id) => {
    for (const { id: difficulty } of difficulties.all) for (const phase of [2, 3]) for (const ahead of id === 'ring' ? [70, 100, 140] : [30, 50, 80]) {
      const { w, king } = floored(ahead, { difficulty });
      Object.assign(king, { phase, x: w.elf().x + ahead });
      king.memory.rain = 1e9;
      does(w, king, id);
      const a = attacks.get(`king.${id}`);
      for (let i = 0; i < 400 && king.action.kind === 'attack'; i++) {
        const { step: now, windup } = king.action;
        const at = now - windup + a.windup;
        const ring = w.state.patches.find((p) => p.patch === 'bone-ring');
        const { shape, grows } = patches.get('bone-ring');
        const near = !!ring && shape.is === 'ring' && Math.abs(Math.hypot(ring.x - w.elf().x, ring.z - w.elf().z) - 8 - shape.radius - grows! * ring.step) < 3 * grows!;
        w.hold(near || a.spans.some((s) => at === s.from - LATE) ? { roll: true, moveX: king.x < w.elf().x ? -1 : 1 } : {}, 1);
      }
      expect(hurts(w), `${id} from ${ahead}, ${difficulty}, ${phase}`).toHaveLength(0);
    }
  });

  it('a step across the road is enough for the thrust', () => {
    const { w, king } = floored(100);
    does(w, king, 'thrust');
    w.run(20).hold({ moveZ: 1 }, 18).run(100);
    expect(hurts(w)).toHaveLength(0);
    const straight = floored(100);
    does(straight.w, straight.king, 'thrust');
    straight.w.run(100);
    expect(hurts(straight.w)).toHaveLength(1);
  });

  it('knits two piles into one Blackbone, and none if he is staggered first, or a gift keeps them down', () => {
    const pile = (w: TestWorld, x: number, stays = false) => Object.assign(addFighter(rules(w), 'blade', 'crown', { x: seat.at + x, z: 40 }), { health: 0, action: { kind: 'pile', step: 60, length: 300, rises: false, ...(stays ? { stays } : {}) } }) as Fighter;
    const { w, king } = floored(80);
    const [a, b] = [pile(w, 200), pile(w, 330)];
    does(w, king, 'knit');
    w.until('roseAgain');
    expect(w.state.fighters.filter((f) => f === a || f === b)).toHaveLength(1);

    const stopped = floored(80);
    pile(stopped.w, 200);
    does(stopped.w, stopped.king, 'knit');
    stopped.w.run(20);
    Object.assign(stopped.king, { action: { kind: 'stagger', step: 0, length: 100 } });
    stopped.w.run(90);
    expect(stopped.w.count('roseAgain')).toBe(0);

    const kept = floored(80);
    pile(kept.w, 200, true);
    does(kept.w, kept.king, 'knit');
    kept.w.run(100);
    expect(kept.w.count('roseAgain')).toBe(0);
  });

  it('at a third of his health the heart burns: both ends, for good, and the middle is free', () => {
    const { w, king } = floored(60);
    king.health = Math.floor(king.maxHealth / 3);
    king.mind = 'marrow-king';
    expect(w.until('bossPhase').phase).toBe(3);
    w.run(60 * 20);
    const fires = w.state.patches.filter((p) => p.patch === KING.heart.patch);
    expect(fires).toHaveLength(2);
    const { shape } = patches.get(KING.heart.patch);
    expect(2 * KING.heart.x - (shape.is === 'strip' ? shape.width : 0)).toBeGreaterThan(VIEW.width / 2);
    expect(w.all('patchLaid').some((e) => e.patch === KING.heart.drop)).toBe(true);
    // It goes out with him.
    king.health = 1;
    Object.assign(king, { mind: null, action: { kind: 'idle', step: 0 } });
    Object.assign(w.elf(), { x: king.x - 30, z: king.z, facing: 1, action: { kind: 'idle', step: 0 } });
    while (isAlive(king)) w.press({ light: true });
    w.run(BOSS.hold + 5);
    expect(w.state.patches).toHaveLength(0);
    expect(w.until('stageCleared')).toBeTruthy();
  });

  it('every wind-up can be seen coming, in his last phase too', () => {
    for (const a of def.attacks) expect(a.windup * def.phases![1].windup, a.id).toBeGreaterThan(28);
  });
});

describe('a whole fight', () => {
  it('keeps to the rules, with every bot, one and two playing, and always ends', { timeout: 120_000 }, () => {
    const ends = { fallen: 0, cleared: 0, playing: 0 };
    for (let seed = 0; seed < 60; seed++) {
      const { state } = makeWorld({ stage: 'throne', beacon: 'heart', seed, difficulty: difficulties.all[seed % 2].id, players: seed % 3 ? 1 : 2 });
      const { play } = bots.all[(seed >> 1) % bots.all.length];
      while (state.outcome === 'playing' && state.step < 60 * 420) {
        step(state, state.players.map((_, player) => play(state, player, seed)));
        const king = state.fighters.find((f) => f.def === 'marrow-king');
        if (!king) continue;
        if (threatens(king) && king.action.kind === 'attack' && state.fighters.some((f) => f !== king && f.team === 'crown' && threatens(f))) throw new Error(`Two attacks to read at once, at step ${state.step} of ${seed}`);
        if (king.x < state.stage.scroll + BOSS.inside || king.x > state.stage.scroll + VIEW.width - BOSS.inside) throw new Error(`He left the screen, at step ${state.step} of ${seed}`);
      }
      ends[state.outcome]++;
    }
    expect(ends.playing).toBe(0);
    expect(ends.cleared).toBeGreaterThan(20);
  });
});
