import { describe, expect, it } from 'vitest';
import { stages } from '../data/stages';
import { COMBO, FALLS, PLAYERS, ROAD, VIEW } from '../data/tuning';
import { fighters } from '../data/fighters';
import { coldBeaconBy, holdsRoad, pointsOn, returnToBeacon } from '.';
import { addFighter } from './fighter';
import { worldOf } from './create';
import { raise } from './raise';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter, SimSetup } from './types';

const ROADS = stages.get('cinder-road');
const [FIRST, SECOND] = ROADS.encounters;
const SQUARE = ROADS.beacons[0];
const onRoad = (setup: Partial<Omit<SimSetup, 'players'>> & { players?: number } = {}) => makeWorld({ stage: 'cinder-road', ...setup });
const crown = (w: TestWorld) => w.state.fighters.filter((f) => holdsRoad(f));
const kill = (f: Fighter) => void (f.action = { kind: 'dead', step: 0, length: 1 });
/** One blow and they are down. */
const fell = (w: TestWorld, player = 0) => {
  w.elf(player).health = 0;
  kill(w.elf(player));
};
/** Felled by the sword, in one cut. */
const hitDown = (w: TestWorld, f: Fighter) => {
  Object.assign(f, { health: 1, x: w.elf().x + 26, z: w.elf().z, vx: 0 });
  Object.assign(w.elf(), { facing: 1, weapon: 'sword', chain: null, action: { kind: 'idle', step: 0 } });
  w.press({ light: true }).run(12);
};
const winFight = (w: TestWorld) => {
  for (let i = 0; i < 60 && w.state.stage.locked; i++) {
    for (const f of crown(w)) kill(f);
    w.run(20);
  }
};

describe('an encounter', () => {
  it('locks the screen, sends its waves in turn, and says to go on after', () => {
    const w = onRoad({ difficulty: 'squire' });
    expect(pointsOn(w.state)).toBe(false);
    w.until('encounterBegan', 1200, { moveX: 1 });
    w.elf().maxHealth = w.elf().health = 1e6;
    winFight(w);
    expect(w.state.stage.cleared).toEqual([FIRST.id]);
    expect(w.count('enemyEntered')).toBe(FIRST.waves.flatMap((v) => v.spawns).filter((s) => (s.more ?? 0) <= 1).length);
    expect(pointsOn(w.state)).toBe(true);
    w.hold({ moveX: 1 }, 200);
    expect(pointsOn(w.state)).toBe(false);
    w.until('encounterBegan', 1200, { moveX: 1 });
    expect(w.state.stage.scroll).toBe(SECOND.at);
    for (const f of crown(w)) kill(f);
    w.run(20);
    expect(w.state.stage.encounter!.wave).toBe(0);
    w.run(100);
    expect(w.state.stage.encounter!.wave).toBe(1);
    expect(w.state.stage.locked).toBe(true);
  });

  it('is held open by a pile that may still rise, and not by one that stays down', () => {
    const w = onRoad();
    w.until('encounterBegan', 1200, { moveX: 1 });
    w.elf().maxHealth = w.elf().health = 1e6;
    w.run(120);
    for (const f of crown(w)) f.action = { kind: 'pile', step: 0, length: 1e6, rises: true };
    w.run(60);
    expect(w.state.stage.locked).toBe(true);
    for (const f of w.state.fighters) if (f.action.kind === 'pile') f.action.rises = false;
    // One step for each wave, though nobody comes in the second here.
    w.run(3);
    expect(w.state.stage.locked).toBe(false);
  });

  it('brings larger crowds on Squire, and for a second player', () => {
    const come = (difficulty: string, players: number) => {
      const w = onRoad({ difficulty, players });
      for (let i = 0; i < 1500 && !w.state.stage.locked; i++) w.both([{ moveX: 1 }, { moveX: 1 }].slice(0, players) as Array<{ moveX: 1 }>, 1);
      winFight(w);
      return w.count('enemyEntered');
    };
    expect([come('knight', 1), come('knight', 2), come('squire', 1), come('squire', 2)]).toEqual([2, 3, 3, 4]);
  });

  it('may let a few piles knit where they would stay down', () => {
    const w = onRoad({ difficulty: 'squire', beacon: SQUARE.id });
    w.until('encounterBegan', 1200, { moveX: 1 });
    w.elf().maxHealth = w.elf().health = 1e6;
    const { knits } = ROADS.encounters.find((e) => e.id === w.state.stage.encounter!.id)!;
    for (let i = 0; i < 40 && w.state.stage.locked; i++) {
      for (const f of crown(w)) if (f.action.kind === 'idle' || f.action.kind === 'move') Object.assign(f, { health: 1 }), hitDown(w, f);
      w.run(30);
    }
    expect(w.state.stage.locked).toBe(false);
    expect(w.count('roseAgain')).toBe(knits);
  });

  it('is not held by the toll-dummy, who is left behind', () => {
    const w = onRoad();
    const dummy = w.state.fighters.find((f) => f.def === 'dummy')!;
    expect(holdsRoad(dummy)).toBe(false);
    w.until('encounterBegan', 1200, { moveX: 1 });
    expect(w.state.fighters).not.toContain(dummy);
  });

  it('lets nobody off the screen, players or enemies', () => {
    const w = onRoad({ players: 2 });
    for (let i = 0; i < 1500 && !w.state.stage.locked; i++) w.both([{ moveX: 1 }, { moveX: 1 }], 1);
    expect(w.state.stage.locked).toBe(true);
    for (let i = 0; i < 400 && w.state.outcome === 'playing'; i++) {
      w.both([{ moveX: 1, moveZ: 1 }, { moveX: -1, moveZ: -1 }], 1);
      const { scroll } = w.state.stage;
      expect(scroll).toBe(FIRST.at);
      for (const f of w.state.fighters) {
        const spare = f.team === 'elves' ? -ROAD.margin : ROAD.beyond;
        expect(f.x).toBeGreaterThanOrEqual(scroll - spare);
        expect(f.x).toBeLessThanOrEqual(scroll + VIEW.width + spare);
      }
    }
  });

  it('is not held up for ever by an enemy off the screen, whatever the player at its edge does', () => {
    const w = makeWorld({ difficulty: 'squire' });
    const { scroll } = w.state.stage;
    w.state.stage.locked = true;
    Object.assign(w.elf(), { x: scroll + VIEW.width - ROAD.margin, z: 31, maxHealth: 1e6, health: 1e6 });
    const blade = w.put('blade', { ahead: 46 });
    let seen = false;
    for (let i = 0; i < 900 && !seen; i++) {
      const off = blade.z - w.elf().z;
      w.hold({ moveX: 1, moveZ: Math.abs(off) > 3 ? (Math.sign(off) as 1 | -1) : 0 }, 1);
      seen = blade.x < scroll + VIEW.width - 20;
    }
    expect(seen).toBe(true);
  });

  it('gives way smoothly to a player who has run ahead', () => {
    const w = makeWorld();
    w.elf().x = 440;
    for (let i = 0; i < 100; i++) {
      const { scroll } = w.state.stage;
      w.hold({ moveX: 1 }, 1);
      expect(w.state.stage.scroll - scroll).toBeLessThanOrEqual(ROAD.glide);
    }
  });
});

describe('a Beacon', () => {
  const beside = (w: TestWorld, player = 0) => {
    w.state.stage.scroll = SQUARE.x - 230;
    w.state.stage.cleared = ROADS.encounters.filter((e) => e.at < SQUARE.x - 230).map((e) => e.id);
    Object.assign(w.elf(player), { x: SQUARE.x - 20, z: SQUARE.z - 10 });
  };

  it('is lit by Light beside it, and makes everybody whole', () => {
    const w = onRoad({ difficulty: 'squire', players: 2 });
    beside(w);
    beside(w, 1);
    w.elf().health = 5;
    w.state.players[0].flasks = 0;
    w.state.getUps = 0;
    fell(w, 1);
    w.run(2);
    expect(coldBeaconBy(w.state, 0)?.id).toBe(SQUARE.id);
    w.press({ power: true });
    expect(w.count('beaconLit')).toBe(0);
    w.press({ light: true });
    expect(w.all('beaconLit')).toMatchObject([{ beacon: SQUARE.id, player: 0 }]);
    expect(w.count('attackStarted')).toBe(0);
    expect(w.state.stage).toMatchObject({ beacon: SQUARE.id, lit: [SQUARE.id] });
    expect(w.state.players[0].flasks).toBe(PLAYERS.flasks);
    expect(w.state.getUps).toBe(3);
    expect(w.count('raised')).toBe(1);
    for (const player of [0, 1]) expect(w.elf(player).health).toBe(w.elf(player).maxHealth);
    w.run(60).press({ light: true });
    expect(w.count('beaconLit')).toBe(1);
    expect(w.count('attackStarted')).toBe(1);
  });

  it('stays cold from afar, and while the screen is locked', () => {
    const w = onRoad();
    beside(w);
    w.elf().x -= 60;
    w.press({ light: true });
    w.elf().x += 60;
    w.state.stage.locked = true;
    w.press({ light: true });
    expect(w.count('beaconLit')).toBe(0);
  });

  it('holds the screen until it is lit', () => {
    const w = onRoad();
    beside(w);
    w.hold({ moveX: 1 }, 400);
    expect(w.state.stage).toMatchObject({ scroll: SQUARE.x - ROAD.lead, locked: false });
    expect(w.elf().x).toBeLessThanOrEqual(SQUARE.x - ROAD.lead + VIEW.width);
    Object.assign(w.elf(), { x: SQUARE.x, z: SQUARE.z });
    w.press({ light: true }).hold({ moveX: 1 }, 100);
    expect(w.state.stage.scroll).toBeGreaterThan(SQUARE.x - ROAD.lead);
  });

  it('is where a fall goes back to, with the enemies after it as they were, and what was broken still broken', () => {
    const w = onRoad();
    beside(w);
    w.press({ light: true });
    const { cleared } = structuredClone(w.state.stage);
    // One before it and one after.
    w.state.things = w.state.things.slice(1, -1);
    const left = structuredClone(w.state.things);
    w.until('encounterBegan', 1200, { moveX: 1 });
    fell(w);
    w.until('allFell');
    returnToBeacon(w.state);
    expect(w.state.stage).toMatchObject({ cleared, encounter: null, locked: false, scroll: SQUARE.x - ROAD.lead });
    expect(w.state.fighters.map((f) => f.def)).toEqual(['elf']);
    expect(w.elf()).toMatchObject({ x: SQUARE.x, health: w.elf().maxHealth });
    expect(w.state.things).toEqual(left);
    w.until('encounterBegan', 1200, { moveX: 1 });
  });

  it('can be begun from', () => {
    const w = onRoad({ beacon: SQUARE.id });
    expect(w.elf().x).toBe(SQUARE.x);
    expect(w.state.things.every((t) => t.x > SQUARE.x)).toBe(true);
    expect(w.until('encounterBegan', 1200, { moveX: 1 }).encounter).toBe('mill-yard');
  });
});

describe('falling as a Squire', () => {
  it('gets up at half health three times, then goes back with the Sparks', () => {
    const w = makeWorld({ difficulty: 'squire', sparks: 40 });
    for (const left of [2, 1, 0]) {
      fell(w);
      const { x } = w.elf();
      expect(w.until('gotUp')).toMatchObject({ player: 0, left });
      expect(w.elf()).toMatchObject({ x, health: w.elf().maxHealth * FALLS.health, action: { kind: 'rise' } });
      expect(w.state.players[0].fallen).toBe(false);
      w.run(60);
    }
    fell(w);
    w.until('allFell');
    expect(w.state).toMatchObject({ outcome: 'fallen', sparks: 40, flame: null });
    returnToBeacon(w.state);
    expect(w.state.getUps).toBe(3);
    expect(w.state.players[0].tally.falls).toBe(4);
  });

  it('shares the get-ups, and uses one only when both are down', () => {
    const w = makeWorld({ difficulty: 'squire', players: 2 });
    fell(w, 0);
    w.run(200);
    expect(w.count('gotUp')).toBe(0);
    fell(w, 1);
    w.until('gotUp');
    expect(w.all('gotUp').map((e) => [e.player, e.left])).toEqual([[0, 2], [1, 2]]);
  });
});

describe('falling as a Knight', () => {
  const fallAt = (w: TestWorld, x: number) => {
    w.elf().x = x;
    fell(w);
    w.until('allFell');
    returnToBeacon(w.state);
  };

  it('leaves the Sparks where it happened, to be taken back', () => {
    const w = makeWorld({ sparks: 40 });
    fallAt(w, 330);
    expect(w.count('gotUp')).toBe(0);
    expect(w.all('sparksDropped')).toMatchObject([{ amount: 40, at: { x: 330 } }]);
    expect(w.state).toMatchObject({ sparks: 0, flame: { x: 330, amount: 40 } });
    w.state.sparks = 3;
    w.elf().z = w.state.flame!.z;
    expect(w.until('sparksReclaimed', 300, { moveX: 1 }).amount).toBe(40);
    expect(w.state).toMatchObject({ sparks: 43, flame: null });
  });

  it('loses them if it happens again first', () => {
    const w = makeWorld({ sparks: 40 });
    fallAt(w, 330);
    w.state.sparks = 5;
    fallAt(w, 260);
    expect(w.all('sparksLost')).toMatchObject([{ amount: 40 }]);
    expect(w.state).toMatchObject({ sparks: 0, flame: { x: 260, amount: 5 } });
    fallAt(w, 300);
    expect(w.state.flame).toBeNull();
  });

  it('is a fall for two only when both are down', () => {
    const w = makeWorld({ players: 2, sparks: 10 });
    fell(w, 0);
    w.run(200);
    expect(w.state.outcome).toBe('playing');
    w.elf(1).x = 300;
    fell(w, 1);
    w.until('allFell');
    expect(w.state.flame).toMatchObject({ x: 300, amount: 10 });
  });
});

describe('a fallen partner', () => {
  it('is raised at half health by holding Power beside them', () => {
    const w = makeWorld({ players: 2 });
    fell(w, 0);
    w.run(10).hold({ power: true }, FALLS.raise / 2, 1);
    expect(w.state.players[0].raising).toBeCloseTo(0.5);
    w.hold({ power: true }, FALLS.raise / 2 + 1, 1);
    expect(w.all('raised')).toMatchObject([{ player: 0, by: 1 }]);
    expect(w.elf(0)).toMatchObject({ health: w.elf(0).maxHealth * FALLS.health });
    expect(w.state.players[0]).toMatchObject({ fallen: false, raising: 0 });
  });

  it('is not raised from afar, and what was done runs out when let go', () => {
    const w = makeWorld({ players: 2 });
    fell(w, 0);
    w.run(10).hold({ power: true }, 40, 1).run(200);
    expect(w.state.players[0].raising).toBe(0);
    w.elf(1).x += 100;
    w.hold({ power: true }, 300, 1);
    expect(w.count('raised')).toBe(0);
  });

  it('can be raised at once, by a Dawnburst', () => {
    const w = makeWorld({ players: 2 });
    raise(worldOf(w.state, w.events), 0, 1);
    expect(w.count('raised')).toBe(0);
    fell(w, 0);
    w.run(1);
    raise(worldOf(w.state, w.events), 0, 1);
    expect(w.count('raised')).toBe(1);
    expect(w.run(60).elf(0).action.kind).toBe('idle');
  });
});

describe('things and Sparks', () => {
  const barrel = (w: TestWorld, holds: { kind: 'flask' | 'health'; amount: number } | null) => {
    const { x, z } = w.elf();
    w.state.things.push({ id: w.state.nextId++, thing: 'barrel', x: x + 30, z, health: 10, holds });
  };

  it('break when hit, and what falls out is taken by walking over it', () => {
    const w = makeWorld();
    w.state.players[0].flasks = 1;
    barrel(w, { kind: 'flask', amount: 1 });
    w.press({ light: true }).run(30);
    expect(w.count('thingHit')).toBe(1);
    expect(w.count('thingBroken')).toBe(0);
    w.press({ light: true }).until('thingBroken');
    expect(w.state.things).toEqual([]);
    w.hold({ moveX: 1 }, 60);
    expect(w.all('pickedUp').map((e) => [e.kind, e.amount])).toEqual([['sparks', 5], ['flask', 1]]);
    expect(w.state).toMatchObject({ pickups: [], sparks: 5, players: [{ flasks: 2 }, {}] });
  });

  it('do not shield an enemy, and stay on the road when they are no use', () => {
    const w = makeWorld();
    barrel(w, { kind: 'health', amount: 30 });
    w.put('knifer', { ahead: 34, mind: null });
    w.press({ light: true }).run(20);
    expect([w.count('hit'), w.count('thingHit')]).toEqual([1, 1]);
    for (const f of w.state.fighters) if (f.team === 'crown') kill(f);
    w.press({ light: true }).run(20).hold({ moveX: 1 }, 60);
    expect(w.state.pickups).toMatchObject([{ kind: 'health' }]);
    w.elf().health = 50;
    w.hold({ moveX: -1 }, 60);
    expect(w.elf().health).toBe(80);
  });

  it('come from the fallen, more in a long combo, and once from each', () => {
    const left = (combo: number, hasRisen = false) => {
      const w = makeWorld();
      w.put('knifer', { ahead: 30, mind: null, health: 1, hasRisen });
      Object.assign(w.state.players[0].combo, { count: combo, left: 1000 });
      w.press({ light: true }).run(20);
      return w.state.sparks;
    };
    const { sparks } = fighters.get('knifer');
    const best = COMBO.ranks.at(-1)!;
    expect(left(0)).toBe(sparks);
    expect(left(best.from)).toBe(Math.round(sparks * best.felled) + best.sparks);
    expect(left(0, true)).toBe(0);
  });
});

it('an enemy who comes back after a fall has no more Sparks to leave', () => {
  const w = onRoad({ difficulty: 'squire' });
  const fight = () => {
    w.until('encounterBegan', 1200, { moveX: 1 });
    const foe = w.state.fighters.find((f) => f.spawn)!;
    foe.action = { kind: 'idle', step: 0 };
    hitDown(w, foe);
    return w.state.sparks;
  };
  const once = fight();
  expect(once).toBeGreaterThan(0);
  w.state.getUps = 0;
  fell(w);
  w.until('allFell');
  returnToBeacon(w.state);
  expect(fight()).toBe(once);
});

it('a sign goes once somebody does what it says, in sight of it', () => {
  const w = onRoad();
  const at = (action: string) => ROADS.signs.findIndex((s) => s.action === action);
  w.press({ light: true }).run(40);
  expect(w.state.stage.heeded.every((step) => step === null)).toBe(true);
  w.hold({ moveX: 1 }, 260);
  expect(w.state.stage.heeded[at('move')]).not.toBeNull();
  expect(w.state.stage.heeded[at('light')]).toBeNull();
  w.press({ light: true });
  expect(w.state.stage.heeded[at('light')]).not.toBeNull();
  // A move made of several buttons is taught by the whole of it.
  const heeds = (...actions: string[]) => actions.map((action) => w.state.stage.heeded[at(action)] !== null);
  w.elf().x = w.state.stage.scroll + 200;
  w.state.stage.scroll = 600;
  w.elf().x = 760;
  w.run(60);
  w.press({ light: true }).run(8).press({ heavy: true }).run(80);
  expect(heeds('finish', 'dash')).toEqual([false, false]);
  for (let i = 0; i < 3; i++) w.press({ light: true }).run(14);
  w.press({ heavy: true }).run(80);
  expect(heeds('finish', 'dash')).toEqual([true, false]);
  w.press({ roll: true }).run(24).press({ light: true });
  expect(heeds('finish', 'dash')).toEqual([true, true]);
});

it('the stage is over a moment after its last encounter is', () => {
  const w = onRoad({ beacon: 'gate' });
  w.until('encounterBegan', 1200, { moveX: 1 });
  w.elf().maxHealth = w.elf().health = 1e6;
  winFight(w);
  expect(w.state.outcome).toBe('playing');
  expect(pointsOn(w.state)).toBe(false);
  w.until('stageCleared');
  expect(w.state.outcome).toBe('cleared');
});

it('a new enemy of any kind holds the road, whoever brought it', () => {
  const w = makeWorld();
  expect(holdsRoad(addFighter(worldOf(w.state, []), 'blade', 'crown', {}))).toBe(true);
  expect(holdsRoad(w.elf())).toBe(false);
});
