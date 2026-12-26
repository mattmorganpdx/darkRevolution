import { describe, expect, it } from 'vitest';
import { NO_INPUT, type InputFrame } from '../core/types';
import { rngOf } from '../core/rng';
import { attacks } from '../data/attacks';
import { fighters } from '../data/fighters';
import { stages } from '../data/stages';
import { ROAD, VIEW } from '../data/tuning';
import { attackStep, createSim, joinPlayer, leavePlayer, returnToBeacon, step } from '.';
import { makeWorld } from './test-kit';
import type { SimSetup } from './types';

const SETUP: SimSetup = { stage: 'cinder-road', difficulty: 'knight', seed: 42, players: [{ name: 'A', cls: 'cleric' }, { name: 'B', cls: 'cleric' }] };

describe('the same game twice', () => {
  /** Input that wanders, but the same each time. */
  function inputs(steps: number): InputFrame[][] {
    const rng = rngOf({ rng: 9 });
    let held = [{ ...NO_INPUT }, { ...NO_INPUT }];
    return Array.from({ length: steps }, (_, i) => {
      if (i % 7 === 0) held = held.map(() => ({ ...NO_INPUT, moveX: rng.pick([1, 1, 0, -1] as const), moveZ: rng.pick([1, 0, -1] as const), light: rng.chance(0.5) }));
      return held;
    });
  }

  it('is the same to the last bit, and goes on from a saved copy', () => {
    const play = inputs(3000);
    const [a, b] = [createSim(SETUP), createSim(SETUP)];
    let events = 0;
    let saved = '';
    for (const [i, frame] of play.entries()) {
      const [ea, eb] = [step(a, frame), step(b, frame)];
      expect(eb).toEqual(ea);
      events += ea.length;
      if (i === 700) saved = JSON.stringify(a);
    }
    expect(events).toBeGreaterThan(20);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));

    const c = JSON.parse(saved);
    for (const frame of play.slice(701)) step(c, frame);
    expect(JSON.stringify(c)).toBe(JSON.stringify(a));
  });
});

describe('walking', () => {
  it('goes eight ways, slower across the road than along it', () => {
    const w = makeWorld();
    const { x, z } = w.elf();
    w.hold({ moveX: 1, moveZ: -1 }, 10);
    const { along, across } = fighters.get('elf').speed;
    expect(w.elf().x - x).toBeCloseTo(10 * along);
    expect(z - w.elf().z).toBeCloseTo(10 * across);
    w.hold({ moveX: -1 }, 1);
    expect(w.elf().facing).toBe(-1);
  });

  it('stays on the road and on the screen, which scrolls right and never back', () => {
    const w = makeWorld();
    w.hold({ moveX: 1, moveZ: 1 }, 400);
    expect(w.elf().z).toBe(ROAD.depth);
    const { scroll } = w.state.stage;
    expect(scroll).toBeGreaterThan(200);
    w.hold({ moveX: -1 }, 600);
    expect(w.state.stage.scroll).toBe(scroll);
    expect(w.elf().x).toBe(scroll + ROAD.margin);
  });

  it('does not scroll one player off the screen for the other', () => {
    const w = makeWorld({ players: 2 });
    w.hold({ moveX: 1 }, 1200);
    expect(w.elf(1).x).toBeGreaterThanOrEqual(w.state.stage.scroll + ROAD.margin);
    expect(w.elf(0).x).toBeLessThanOrEqual(w.state.stage.scroll + VIEW.width - ROAD.margin);
  });
});

describe('a hit', () => {
  it('takes harm once, pushes, holds the game, and says so', () => {
    const w = makeWorld();
    const foe = w.put('knifer', { ahead: 30, mind: null });
    const { x } = foe;
    const hit = w.press({ light: true }).until('hit');
    expect(hit).toMatchObject({ who: w.elf().id, whom: foe.id, kind: 'cut', fit: 'plain', dir: 1 });
    expect(w.state.hold).toBe(hit.hold);
    w.run(60);
    expect(w.count('hit')).toBe(1);
    expect(foe.health).toBe(foe.maxHealth - hit.harm);
    expect(Math.abs(foe.x - x - attacks.get('sword.light1').knockback)).toBeLessThan(1);
  });

  it('needs the target in reach along the road, across it, and in front', () => {
    for (const place of [{ ahead: 80 }, { ahead: 30, beside: 20 }, { ahead: -30 }]) {
      const w = makeWorld();
      w.put('knifer', { ...place, mind: null });
      w.press({ light: true }).run(40);
      expect(w.count('attackStarted')).toBe(1);
      expect(w.count('hit')).toBe(0);
    }
  });

  it('lands no sooner than the wind-up is over', () => {
    const w = makeWorld();
    w.put('knifer', { ahead: 30, mind: null });
    const { windup } = attacks.get('sword.light1');
    w.hold({ light: true }, windup);
    expect(w.count('hit')).toBe(0);
    w.run(1);
    expect(w.count('hit')).toBe(1);
  });

  it('goes to the nearest only, unless the attack goes through', () => {
    for (const [weapon, hits] of [['sword', 1], ['spear', 2]] as const) {
      const w = makeWorld();
      w.elf().weapon = weapon;
      w.put('knifer', { ahead: 36, mind: null });
      const near = w.put('knifer', { ahead: 26, mind: null });
      w.press({ light: true }).run(40);
      expect(w.all('hit')).toHaveLength(hits);
      expect(w.all('hit').some((e) => e.whom === near.id)).toBe(true);
    }
  });

  it('is more with the right kind of harm and less with the wrong', () => {
    const fits = ['twinhead', 'spear'].map((weapon) => {
      const w = makeWorld();
      w.elf().weapon = weapon;
      w.put(weapon === 'spear' ? 'knifer' : 'grusk', { ahead: 30, mind: null });
      const { fit, harm, attack } = w.press({ light: true }).until('hit');
      return [fit, Math.sign(harm - attacks.get(attack).harm)];
    });
    expect(fits).toEqual([['right', 1], ['wrong', -1]]);
  });

  it('kills, and the dead leave the road', () => {
    const w = makeWorld();
    const foe = w.put('dummy', { ahead: 30, mind: null, health: 1 });
    w.press({ light: true });
    expect(w.until('died')).toMatchObject({ who: foe.id, by: w.elf().id, team: 'crown' });
    w.run(100);
    expect(w.state.fighters).toHaveLength(1);
  });

  it('knocks down, and nobody down can be hit', () => {
    const w = makeWorld();
    w.put('grusk', { ahead: 40, facing: -1 });
    w.until('knockedDown', 1000);
    expect(w.elf().action.kind).toBe('down');
    const { health } = w.elf();
    w.run(60);
    expect(w.elf().health).toBe(health);
    w.until('attackStarted', 600);
    expect(w.elf().action.kind).toBe('idle');
  });

  it('lands on both when two strike at the same moment', () => {
    const w = makeWorld();
    const foe = w.put('knifer', { ahead: 28, mind: null });
    const def = attacks.get('knifer.cuts');
    foe.action = { kind: 'attack', attack: def.id, by: 'own', link: 0, windup: def.windup, step: def.windup - attacks.get('sword.light1').windup - 1, struck: [] };
    w.press({ light: true }).run(20);
    expect(w.count('hit')).toBe(2);
  });
});

describe('a press', () => {
  it('made early waits for its turn, and holding is not pressing again', () => {
    const w = makeWorld();
    w.hold({ light: true }, 60);
    expect(w.count('attackStarted')).toBe(1);
    w.run(1).press({ light: true }).run(5).press({ light: true }).run(30);
    expect(w.count('attackStarted')).toBe(3);
  });

  it('made while the game holds still counts', () => {
    const w = makeWorld();
    w.state.hold = 5;
    w.press({ light: true });
    expect(w.count('attackStarted')).toBe(0);
    w.run(5);
    expect(w.count('attackStarted')).toBe(1);
  });
});

it('a stretched wind-up only goes by more slowly', () => {
  const def = attacks.get('knifer.cuts');
  const long = def.windup * 2;
  expect([0, long - 1, long, long + 3].map((s) => attackStep(s, long, def))).toEqual([0, def.windup - 1, def.windup, def.windup + 3]);
  const w = makeWorld({ difficulty: 'squire' });
  w.put('knifer', { ahead: 30, facing: -1 });
  expect(w.until('attackStarted').windup).toBeGreaterThan(def.windup);
});

describe('the road', () => {
  it('locks for an encounter and unlocks when it is dealt with', () => {
    const w = makeWorld({ stage: 'cinder-road' });
    const [first] = stages.get('cinder-road').encounters;
    w.until('encounterBegan', 1200, { moveX: 1 });
    expect(w.state.stage).toMatchObject({ locked: true, scroll: first.at });
    w.hold({ moveX: 1 }, 200);
    expect(w.state.stage.scroll).toBe(first.at);
    for (const f of w.state.fighters) if (f.team === 'crown') f.action = { kind: 'dead', step: 0, length: 1 };
    w.until('screenUnlocked');
    expect(w.state.stage.cleared).toEqual([first.id]);
  });

  it('ends at its far end', () => {
    const w = makeWorld();
    w.until('stageCleared', 3000, { moveX: 1 });
    expect(w.state.outcome).toBe('cleared');
  });

  it('goes back to where it began after a fall', () => {
    const w = makeWorld({ stage: 'cinder-road' });
    w.until('allFell', 6000, { moveX: 1 });
    expect(w.count('playerFell')).toBe(1);
    const { step: when } = w.state;
    expect(w.run(5).state.step).toBe(when);
    returnToBeacon(w.state);
    expect(w.state).toMatchObject({ outcome: 'playing', stage: { scroll: 0, locked: false, cleared: [] } });
    expect(w.state.fighters.map((f) => f.def)).toEqual(['elf', 'dummy']);
    expect(w.elf().health).toBe(w.elf().maxHealth);
    w.until('encounterBegan', 1200, { moveX: 1 });
  });
});

describe('a second player', () => {
  it('joins beside the first, plays, and leaves', () => {
    const w = makeWorld();
    w.hold({ moveX: 1 }, 50);
    expect(joinPlayer(w.state, 1, { name: 'B', cls: 'cleric' })).toEqual([{ type: 'playerJoined', player: 1 }]);
    expect(w.elf(1).x).toBe(w.elf(0).x);
    const { x } = w.elf(0);
    w.both([{}, { moveX: 1 }], 20);
    expect(w.elf(1).x).toBeGreaterThan(x);
    expect(w.elf(0).x).toBe(x);
    expect(leavePlayer(w.state, 1)).toEqual([{ type: 'playerLeft', player: 1 }]);
    expect(leavePlayer(w.state, 0)).toEqual([]);
    expect(w.run(10).state.fighters).toHaveLength(1);
  });

  it('is not lost if only the first falls', () => {
    const w = makeWorld({ players: 2 });
    w.elf(0).health = 1;
    w.put('knifer', { ahead: 20, beside: 1 });
    w.until('playerFell');
    w.run(120);
    expect(w.state.players[0].fallen).toBe(true);
    expect(w.state.outcome).toBe('playing');
  });
});
