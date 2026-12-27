import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runStage } from '../bots/run';
import { attacks } from '../data/attacks';
import { fighters } from '../data/fighters';
import type { AttackDef, FighterDef } from '../data/types';
import { bossOf } from '../ui/readout';
import { hurtBoxes, joinPlayer, pointsOn } from '.';
import { bringPart, partOf, takePart } from './parts';
import { worldOf } from './create';
import { makeWorld, type TestWorld } from './test-kit';

/** A giant with no rules but those of its table, for what any boss made of parts can count on. */
const foot = { size: { width: 46, height: 40, depth: 22 }, y: 0, health: 160, brings: { part: 'head', steps: 300 } };
const BLOW: AttackDef = {
  id: 'giant.blow', pose: 'giant.blow', steps: 100, windup: 50, cancelFrom: 100, harm: 20, kind: 'crush', poiseHarm: 30, knockback: 40, knocksDown: true, hold: 7, through: true, stamina: 0, moves: [],
  spans: [{ from: 50, to: 55, part: 'near-foot', box: { x0: -30, x1: 30, y0: 0, y1: 30, z: 16 } }], makes: [{ at: 50, patch: 'shock', x: 0, part: 'near-foot' }],
};
const GIANT: FighterDef = {
  id: 'giant', name: 'Giant', health: 700, speed: { along: 0, across: 0 }, poise: 120, steady: true, size: { width: 60, height: 400, depth: 20 }, takes: {}, bodiless: true,
  parts: [{ ...foot, id: 'near-foot', x: 50, z: -14 }, { ...foot, id: 'far-foot', x: -50, z: 16 }, { id: 'head', x: 90, y: 0, z: 0, size: { width: 90, height: 70, depth: 40 }, away: true }],
  bars: { poise: ['near-foot', 'far-foot'] }, attacks: [BLOW], weapons: [], mind: 'plain', waits: { ring: 60, rest: 120 }, rig: 'skarn', boss: true, sparks: 100,
};
beforeEach(() => {
  const [{ get: fighter }, { get: attack }] = [fighters, attacks];
  vi.spyOn(fighters, 'get').mockImplementation((id) => (id === 'giant' ? GIANT : fighter(id)));
  vi.spyOn(attacks, 'get').mockImplementation((id) => (id === BLOW.id ? BLOW : attack(id)));
});
afterEach(() => vi.restoreAllMocks());

/** The giant with his near foot in front of the elf's sword. */
const giant = (setup: Parameters<typeof makeWorld>[0] = {}) => {
  const w = makeWorld(setup);
  const f = w.put('giant', { ahead: 90, beside: 14, mind: null });
  return { w, f };
};
const cut = (w: TestWorld) => w.press({ light: true }).run(40);

describe('a boss made of parts', () => {
  it('can be hit only where a part is', () => {
    const { w, f } = giant();
    expect(hurtBoxes(f).map((b) => b.part)).toEqual(['near-foot', 'far-foot']);
    cut(w);
    expect(w.all('hit')).toMatchObject([{ whom: f.id, part: 'near-foot' }]);
    expect(partOf(f, 'near-foot').health).toBeLessThan(partOf(f, 'near-foot').maxHealth);
    expect(f.health).toBe(f.maxHealth);
    takePart(f, 'near-foot');
    cut(w);
    expect(w.count('hit')).toBe(1);
  });

  it('loses a part that is worn down, which brings another, and that is where his health is', () => {
    const { w, f } = giant();
    partOf(f, 'near-foot').health = 1;
    cut(w);
    expect(w.all('partBroken')).toMatchObject([{ who: f.id, part: 'near-foot' }]);
    expect(w.all('partCame')).toMatchObject([{ part: 'head' }]);
    expect(partOf(f, 'near-foot').there).toBe(false);
    Object.assign(w.elf(), { x: f.x - 90 - 60, z: f.z, facing: 1 });
    f.facing = -1;
    cut(w);
    expect(w.all('hit').at(-1)).toMatchObject({ part: 'head' });
    expect(f.health).toBeLessThan(f.maxHealth);
    w.run(fighters.get('giant').parts![0].brings!.steps);
    expect(f.parts.map((p) => p.there)).toEqual([true, true, false]);
    expect(partOf(f, 'near-foot').health).toBe(partOf(f, 'near-foot').maxHealth);
  });

  it('strikes from a part, wherever that has been moved', () => {
    const { w, f } = giant();
    Object.assign(partOf(f, 'near-foot'), { x: 90, z: -14 });
    Object.assign(f, { mind: 'plain', turn: { mine: true, left: 200 } });
    w.elf().maxHealth = w.elf().health = 1e6;
    expect(w.until('hit').attack).toMatch(/giant.blow|shock/);
  });

  it('shows in the bars what its definition says', () => {
    const { w, f } = giant();
    expect(bossOf(w.state)).toMatchObject({ health: 1, poise: 1 });
    partOf(f, 'near-foot').health = 0;
    partOf(f, 'near-foot').there = false;
    expect(bossOf(w.state)).toMatchObject({ health: 1, poise: 0.5 });
    f.health = f.maxHealth / 4;
    expect(bossOf(w.state)!.health).toBeCloseTo(0.25);
  });

  it('has stronger parts against two, and stays plain data', () => {
    const { w, f } = giant();
    const { maxHealth } = partOf(f, 'near-foot');
    joinPlayer(w.state, 1, { name: 'B', cls: 'cleric' });
    expect(partOf(f, 'near-foot').maxHealth).toBeGreaterThan(maxHealth * 1.5);
    bringPart(worldOf(w.state, w.events), f, 'head', 20);
    expect(JSON.parse(JSON.stringify(w.state))).toEqual(w.state);
  });
});

describe('one whom nothing can hurt now', () => {
  it('rings, and loses neither health nor poise; the game does not hold', () => {
    const w = makeWorld();
    const foe = w.put('grusk', { ahead: 50, mind: null, warded: true });
    w.press({ heavy: true }).until('turned');
    expect(w.state.hold).toBe(0);
    w.run(40);
    expect(w.count('hit')).toBe(0);
    expect(w.state.players[0].combo.count).toBe(0);
    expect(foe).toMatchObject({ health: foe.maxHealth, poise: fighters.get('grusk').poise });
    foe.warded = false;
    w.elf().facing = w.elf().x < foe.x ? 1 : -1;
    w.elf().weapon = 'spear';
    cut(w);
    expect(w.count('hit')).toBe(1);
  });

  it('can still have parts that are hurt', () => {
    const { w, f } = giant();
    f.warded = true;
    cut(w);
    expect(w.count('hit')).toBe(1);
    bringPart(worldOf(w.state, w.events), f, 'head');
    Object.assign(w.elf(), { x: f.x - 90 - 60, z: f.z, facing: 1 });
    f.facing = -1;
    cut(w);
    expect(w.count('turned')).toBe(1);
  });

  it('is not shaken by a Dawnburst', () => {
    const w = makeWorld();
    const foe = w.put('blade', { ahead: 50, mind: null, warded: true });
    w.state.players[0].faith = 100;
    w.press({ power: true }).run(60);
    expect(w.count('staggered')).toBe(0);
    expect(foe.action.kind).toBe('idle');
  });
});

describe('a stage that ends by walking out', () => {
  it('goes on after the boss, points the way, and ends when everybody who stands is there', () => {
    const w = makeWorld({ stage: 'scorched-shore', players: 2, beacon: 'smoke' });
    for (let i = 0; i < 1500 && !w.state.stage.locked; i++) w.both([{ moveX: 1 }, { moveX: 1 }], 1);
    const boss = w.state.fighters.find((f) => f.def === 'skarn')!;
    boss.health = 0;
    boss.action = { kind: 'dead', step: 0, length: 1 };
    w.run(400);
    expect(w.state).toMatchObject({ outcome: 'playing', stage: { locked: false } });
    expect(pointsOn(w.state)).toBe(true);
    w.elf(0).x = w.state.stage.scroll + 460;
    for (let i = 0; i < 700; i++) w.both([{ moveX: 1 }, {}], 1);
    expect(w.state.outcome).toBe('playing');
    for (let i = 0; i < 900 && w.state.outcome === 'playing'; i++) w.both([{ moveX: 1 }, { moveX: 1 }], 1);
    expect(w.state.outcome).toBe('cleared');
  });
});

it('bots finish each stand-in stage', { timeout: 60_000 }, () => {
  for (const stage of ['barrow-moor', 'scorched-shore', 'inside-the-mountain']) for (const difficulty of ['squire', 'knight']) {
    const run = runStage({ stage, difficulty, seed: 2, players: [{ name: 'BOT', cls: 'cleric' }] }, 'swapper', { tries: 5 });
    expect(run.end, `${stage}, ${difficulty}, at ${Math.round(run.reached)}`).toBe('cleared');
  }
});
