import { describe, expect, it } from 'vitest';
import { REVOLUTIONS, inRevolution, windupOf, LEAST_WINDUP } from './data/revolutions';
import { difficulties } from './data/difficulties';
import { fighters } from './data/fighters';
import { ROAD_OF_STAGES, stages } from './data/stages';
import { finish, give, hasCome, newJourney, nextOf, offered, owedTo, reachedOf, takers, traveller, turnWheel } from './journey';
import { makeWorld } from './sim/test-kit';

const FIRST = ROAD_OF_STAGES[0];
const begin = (players = 1) => newJourney('squire', Array.from({ length: players }, (_, i) => traveller(`P${i}`, 'cleric')));

describe('the way through the game', () => {
  it('goes on to the next stage that is offered, and says when the rest is not made', () => {
    const j = begin();
    expect(nextOf(j)).toBe(FIRST.id);
    expect(hasCome(j)).toBe(false);
    finish(j, FIRST, [0]);
    const more = offered().find((s) => s !== FIRST)?.id ?? null;
    expect(nextOf(j)).toBe(more);
    expect(nextOf(j, true)).toBe(ROAD_OF_STAGES[1].id);
    expect(reachedOf(j, true)).toEqual(ROAD_OF_STAGES.slice(0, 2).map((s) => s.id));
    expect(hasCome(j)).toBe(true);
  });

  it('never offers a stage that is unfinished, and knows nothing of the yard', () => {
    for (const s of offered()) expect(s.unfinished ?? false).toBe(false);
    const j = begin();
    finish(j, stages.get('yard'), [0]);
    expect(j.finished).toEqual([]);
  });

  it('turns the wheel after the last: harder, with every gift kept, and each boss gives once more', () => {
    const j = begin();
    for (const s of ROAD_OF_STAGES) finish(j, s, [0]);
    expect(nextOf(j, true)).toBe('wheel');
    // Every boss's, one after another.
    while (owedTo(j.players[0])) give(j.players[0], 'sword');
    turnWheel(j);
    expect(j).toMatchObject({ revolution: 2, finished: [], players: [{ gifts: { sword: expect.arrayContaining(['toll', 'skyfire', 'crown']) }, given: [] }] });
    finish(j, FIRST, [0]);
    expect(takers(j.players[0], owedTo(j.players[0])!.id)).toEqual(['twinhead', 'spear']);
  });
});

describe('a stage that comes into the road later', () => {
  const [one, two, three, four] = ['cinder-road', 'barrow-moor', 'scorched-shore', 'inside-the-mountain'].map((id) => stages.get(id));
  const late = { ...one, id: 'late' };
  const road = [one, two, late, three, four];
  const after = (...done: string[]) => ({ ...begin(), finished: done });

  it('is stepped over while it is unfinished, and the last still turns the wheel', () => {
    const made = [one, two, { ...late, unfinished: true }, three, four];
    expect(nextOf(after(one.id, two.id), false, made)).toBe(three.id);
    expect(nextOf(after(one.id, two.id, three.id, four.id), false, made)).toBe('wheel');
    // It is the end of the road that is still to come.
    expect(nextOf(after(one.id), false, [one, { ...late, unfinished: true }])).toBeNull();
  });

  it('is only not done yet for whoever has gone past it, and takes nothing from them', () => {
    const past = after(one.id, two.id, three.id);
    expect(nextOf(past, false, road)).toBe('late');
    expect(reachedOf(past, false, road)).toEqual(road.map((s) => s.id));
    expect(reachedOf(after(one.id), false, road)).toEqual([one.id, two.id]);
    expect(reachedOf(after(), false, road)).toEqual([one.id]);
  });
});

describe('a gift', () => {
  it('is owed to each who was there, once a Revolution', () => {
    const j = begin(2);
    finish(j, FIRST, [0]);
    expect(j.players.map((p) => p.owed)).toEqual([['toll'], []]);
    give(j.players[0], 'spear');
    expect(owedTo(j.players[0])).toBeNull();
    finish(j, FIRST, [0, 1]);
    expect(j.players.map((p) => p.owed)).toEqual([[], ['toll']]);
  });

  it('goes to no weapon that holds it, and is not owed once all three do', () => {
    const j = begin();
    j.players[0].gifts = { sword: ['toll'], spear: ['toll'] };
    finish(j, FIRST, [0]);
    give(j.players[0], 'sword');
    expect(j.players[0].owed).toEqual(['toll']);
    give(j.players[0], 'twinhead');
    turnWheel(j);
    finish(j, FIRST, [0]);
    expect(j.players[0].owed).toEqual([]);
  });

  it('that is no longer in the game is passed over', () => expect(owedTo({ ...traveller('A', 'cleric'), owed: ['lost', 'toll'] })?.id).toBe('toll'));
});

describe('a Revolution', () => {
  it('is harder than the one before, up to the last in the table', () => {
    REVOLUTIONS.slice(1).forEach((r, i) => {
      expect(r.enemyHealth > REVOLUTIONS[i].enemyHealth && r.enemyHarm > REVOLUTIONS[i].enemyHarm && r.enemyWindup < REVOLUTIONS[i].enemyWindup).toBe(true);
    });
    const knight = difficulties.get('knight');
    expect(inRevolution(knight, 1)).toBe(knight);
    expect(inRevolution(knight, 99)).toEqual(inRevolution(knight, REVOLUTIONS.length));
  });

  it('gives enemies more health and harm, and shorter wind-ups that can still be read', () => {
    const [one, five] = [1, 5].map((revolution) => {
      const w = makeWorld({ revolution });
      Object.assign(w.elf(), { health: 1e6, maxHealth: 1e6 });
      const foe = w.put('knifer', { ahead: 20, turn: { mine: true, left: 100 } });
      const { windup } = w.until('attackStarted');
      return { health: foe.maxHealth, windup, harm: w.until('hit').harm };
    });
    expect(five.health).toBeGreaterThan(one.health * 1.4);
    expect(five.harm).toBeGreaterThan(one.harm * 1.15);
    expect(five.windup).toBeGreaterThanOrEqual(Math.min(one.windup, LEAST_WINDUP));
    for (const { attacks } of fighters.all) for (const a of attacks) expect(windupOf(a.windup, REVOLUTIONS.at(-1)!.enemyWindup)).toBeGreaterThanOrEqual(Math.min(a.windup, LEAST_WINDUP));
    // A boss's later phase multiplies too, and stays above the floor.
    expect(windupOf(48 * 0.85, 0.7)).toBeGreaterThanOrEqual(LEAST_WINDUP);
  });

  it('brings larger crowds', () => {
    const come = (revolution: number) => {
      const w = makeWorld({ stage: FIRST.id, revolution });
      w.until('encounterBegan', 1500, { moveX: 1 });
      w.elf().health = w.elf().maxHealth = 1e6;
      for (let i = 0; i < 40 && w.state.stage.locked; i++) {
        for (const f of w.state.fighters) if (f.team === 'crown') f.action = { kind: 'dead', step: 0, length: 1 };
        w.run(20);
      }
      return w.count('enemyEntered');
    };
    expect(come(2)).toBeGreaterThan(come(1));
  });
});
