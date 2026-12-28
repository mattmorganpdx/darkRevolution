// The three who are new in the Thornwood, the thorns, and the place off its road.
import { describe, expect, it } from 'vitest';
import { attacks } from '../data/attacks';
import { fighters } from '../data/fighters';
import { BRIAR } from '../data/fighters/briar';
import { patches } from '../data/patches';
import { stages } from '../data/stages';
import { OAK, thornwood } from '../data/stages/thornwood';
import { ROAD, VIEW } from '../data/tuning';
import { layPatch, returnToBeacon } from '.';
import { worldOf } from './create';
import { arrive } from './arrive';
import { hidingOf } from './systems/encounters';
import { goAside, SIDES } from './systems/sides';
import { makeWorld, type TestWorld } from './test-kit';
import type { Fighter } from './types';

/** An elf who can take anything, on a screen that stays where it is. */
function standing(setup: Parameters<typeof makeWorld>[0] = {}): TestWorld {
  const w = makeWorld(setup);
  w.state.stage.locked = true;
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: 240 - i * 90, z: 32, health: 1e6, maxHealth: 1e6 }));
  return w;
}
const MINE = { mine: true, left: 150 };
const LEAP = attacks.get('twigling.leap');

/** One Twigling that has just got hold of an elf, and does nothing else after. */
function held(setup?: Parameters<typeof makeWorld>[0]): { w: TestWorld; foe: Fighter } {
  const w = standing(setup);
  const foe = w.put('twigling', { x: 300, turn: MINE });
  w.until('clung');
  foe.mind = null;
  // The flinch from its leap is over.
  w.run(20);
  expect(foe.action.kind).toBe('cling');
  return { w, foe };
}

describe('a Twigling', () => {
  it('leaps from farther than a sword reaches, and holds on where a cut finds it', () => {
    const { w, foe } = held();
    expect(foe.y).toBeGreaterThan(0);
    w.press({ light: true }).run(8);
    expect(w.all('hit').at(-1)).toMatchObject({ whom: foe.id, attack: 'sword.light1' });
    expect(w.all('letGo').at(-1)).toMatchObject({ who: foe.id, whom: w.elf().id, shaken: true });
    expect(w.count('staggered')).toBe(1);
  });

  it.each([['Hit', { light: true }], ['Big', { heavy: true }], ['a roll', { roll: true, moveX: 1 }], ['a roll the other way', { roll: true, moveX: -1 }]] as const)('is shaken off by %s', (_, press) => {
    const { w, foe } = held();
    w.press(press).run(100);
    expect(w.count('letGo')).toBe(1);
    expect(foe.action.kind).not.toBe('cling');
    expect(foe.y).toBe(0);
  });

  it('is shaken off by a swing that misses it, whatever the weapon', () => {
    for (const { id } of attacks.all.filter((a) => /^(sword|twinhead|spear)\./.test(a.id))) {
      const { w } = held();
      w.strike(id).run(attacks.get(id).windup + 2);
      expect(w.count('letGo'), id).toBe(1);
    }
  });

  it('is knocked off by the other player', () => {
    const { w, foe } = held({ players: 2 });
    Object.assign(w.elf(1), { x: w.elf().x + 32, z: w.elf().z, facing: -1 });
    w.press({ light: true }, 1).run(10);
    expect(w.all('hit').at(-1)).toMatchObject({ who: w.elf(1).id, whom: foe.id });
    expect(w.count('letGo')).toBe(1);
  });

  it('lets go by itself, and until then its elf walks, only slower, and is never stopped', () => {
    const { w } = held();
    const { x } = w.elf();
    w.hold({ moveX: 1 }, 30);
    const slow = w.elf().x - x;
    expect(slow).toBeCloseTo(30 * fighters.get('elf').speed.along * LEAP.clings!.slows, 0);
    expect(w.elf().action.kind).toBe('move');
    expect(w.count('nipped')).toBeGreaterThan(0);
    expect(w.until('letGo', LEAP.clings!.steps)).toMatchObject({ shaken: false });
  });

  it('is one at a time on Squire and two on Knight, however many there are', () => {
    for (const [difficulty, most] of [['squire', 1], ['knight', 2]] as const) {
      const w = standing({ difficulty });
      for (let i = 0; i < 6; i++) w.put('twigling', { x: i % 2 ? 330 : 150, z: 10 + i * 8 });
      let seen = 0;
      for (let i = 0; i < 60 * 20; i++) {
        w.run(1);
        seen = Math.max(seen, w.state.fighters.filter((f) => f.action.kind === 'cling').length);
      }
      expect(seen, difficulty).toBe(most);
    }
  });

  it('lets go of somebody who falls, and comes down where it is', () => {
    const { w, foe } = held({ players: 2 });
    w.elf().health = 1;
    w.until('playerFell', 200);
    w.run(30);
    expect(foe.action.kind).not.toBe('cling');
    expect(foe.y).toBe(0);
  });
});

describe('a Briar', () => {
  it('throws at where its target stands, and whoever walks on is missed', () => {
    const stood = standing();
    stood.put('briar', { x: 400, z: 12, turn: MINE });
    stood.until('missileThrown');
    expect(stood.until('hit')).toMatchObject({ attack: 'thorn' });
    const walked = standing();
    walked.put('briar', { x: 400, z: 12, turn: MINE });
    walked.until('missileThrown');
    walked.hold({ moveZ: 1 }, 30);
    walked.run(60);
    expect(walked.count('hit')).toBe(0);
  });

  it('has thorns come up that warn first, slow whoever walks there, and never interrupt them', () => {
    const w = standing();
    layPatch(worldOf(w.state, w.events), 'thorns', { x: 240, z: 32 });
    const { warns, slows } = patches.get('thorns');
    w.run(warns - 1);
    expect(w.count('hit')).toBe(0);
    const pace = (steps: number) => {
      const { x } = w.elf();
      w.hold({ moveX: 1 }, steps);
      return (w.elf().x - x) / steps;
    };
    w.run(3);
    expect(w.count('hit')).toBe(1);
    expect(w.elf().action.kind).toBe('idle');
    expect(pace(10)).toBeCloseTo(fighters.get('elf').speed.along * slows!);
    // A roll is out of them at once.
    w.press({ roll: true, moveX: 1 }).run(24);
    expect(w.elf().x).toBeGreaterThan(240 + 40);
    expect(pace(10)).toBeCloseTo(fighters.get('elf').speed.along);
  });

  it('keeps away for a while, and then comes close', () => {
    const w = standing();
    const foe = w.put('briar', { x: 400 });
    let nearest = 1e9;
    for (let i = 0; i < 400; i++) nearest = Math.min(nearest, Math.abs((w.run(1), foe.x) - w.elf().x));
    expect(nearest).toBeGreaterThan(90);
    w.run(60 * 30);
    expect(Math.abs(foe.x - w.elf().x)).toBeLessThan(BRIAR.bold.stands + 12);
  });
});

describe('a Stumpback', () => {
  const hide = (w: TestWorld, x = 300) => arrive(worldOf(w.state, w.events), { fighter: 'stumpback', from: 'hidden', x, z: 34 });
  const { hides } = fighters.get('stumpback');

  it('stands there like any stump until somebody is past it, and hurts nobody while it gets up', () => {
    const w = standing();
    w.put('knifer', { x: 40, mind: 'knifer', turn: { mine: false, left: 1e6 }, health: 1e6 });
    w.state.pace[0].quiet = -1e6;
    const foe = hide(w);
    w.run(200);
    expect(w.count('enemyEntered')).toBe(0);
    w.elf().x = foe.x + hides!.past + 2;
    expect(w.until('enemyEntered', 2)).toMatchObject({ who: foe.id, from: 'hidden' });
    w.run(hides!.rises - 2);
    expect(foe.action.kind).toBe('enter');
    w.run(4);
    expect(foe.action.kind).not.toBe('enter');
    expect(w.count('hit')).toBe(0);
    // And after that there is all of a wind-up to be out of the way in.
    expect(attacks.get(w.until('attackStarted').attack).windup).toBeGreaterThanOrEqual(56);
  });

  it('takes longer to get up on Squire', () => {
    const steps = (difficulty: string) => {
      const w = standing({ difficulty });
      const foe = hide(w, 200);
      w.until('enemyEntered');
      for (let i = 1; ; i++) if (w.run(1) && foe.action.kind !== 'enter') return i;
    };
    expect(steps('squire')).toBeGreaterThan(steps('knight') * 1.25);
  });

  it('is found by a blow, and staggers', () => {
    const w = standing();
    const foe = hide(w, 268);
    w.press({ light: true });
    w.until('enemyEntered', 20);
    w.until('staggered', hides!.rises);
    expect(foe.action.kind).toBe('stagger');
  });

  it('gets up in the end if it is the last, so nobody waits for it for ever', () => {
    const w = standing();
    hide(w);
    w.until('enemyEntered', hides!.patience + 2);
  });

  it('is seen on the road from before its fight until it has got up', () => {
    const w = makeWorld({ stage: 'thornwood', beacon: 'lamps' });
    const there = () => hidingOf(worldOf(w.state, [])).map((h) => h.x);
    const [first] = thornwood.encounters.filter((e) => e.id === 'stumpback');
    const x = first.at + first.waves[0].spawns[0].x!;
    expect(there()).toContain(x);
    Object.assign(w.state.stage, { scroll: first.at, cleared: thornwood.encounters.slice(0, 5).map((e) => e.id), lit: ['lamps'] });
    w.elf().x = first.at + 100;
    w.run(2);
    expect(there()).not.toContain(x);
    expect(w.state.fighters.find((f) => f.def === 'stumpback')).toMatchObject({ x, action: { kind: 'enter' } });
  });
});

it('wood takes more from a cut and from fire, and less from a crushing blow', () => {
  for (const id of ['twigling', 'briar', 'stumpback']) {
    const { takes, matter } = fighters.get(id);
    expect(matter).toBe('wood');
    expect(takes.cut).toBeGreaterThan(1);
    expect(takes.fire).toBeGreaterThan(1);
    expect(takes.crush).toBeLessThan(1);
  }
});

describe('the Thornwood', () => {
  it('has each of the three alone before any other new one is beside it', () => {
    const met: string[] = [];
    for (const e of thornwood.encounters) {
      const [first] = e.waves;
      for (const def of ['twigling', 'briar', 'stumpback']) {
        if (met.includes(def) || !e.waves.some((w) => w.spawns.some((s) => s.fighter === def))) continue;
        expect(first.spawns.map((s) => s.fighter), def).toEqual([def]);
        met.push(def);
      }
    }
    expect(met).toEqual(['twigling', 'briar', 'stumpback']);
  });

  it('keeps its last screen empty for the Old Oak', () => {
    expect(thornwood.length).toBe(OAK + VIEW.width);
    expect(thornwood.things.filter((t) => t.x > OAK)).toEqual([]);
  });

  it('has more stumps that are only stumps than others', () => {
    const others = thornwood.encounters.flatMap((e) => e.waves.flatMap((w) => w.spawns)).filter((s) => s.from === 'hidden').length;
    expect(thornwood.things.filter((t) => t.thing === 'stump').length).toBeGreaterThan(2 * others);
  });
});

describe('a place off the road', () => {
  const [hollow] = thornwood.sides!;
  const before = thornwood.encounters.filter((e) => e.at < hollow.way.x).map((e) => e.id);
  /** By the way in, with all that comes before it done. */
  function by(players = 1): TestWorld {
    const w = makeWorld({ stage: 'thornwood', beacon: 'stumps', players, difficulty: 'squire' });
    Object.assign(w.state.stage, { scroll: hollow.way.x - 230, cleared: before });
    w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: hollow.way.x - i * 40, z: ROAD.depth - 20, health: 1e6, maxHealth: 1e6 }));
    return w;
  }

  it('is beyond the end of the road, and its way in is nowhere near a fight', () => {
    for (const s of stages.all) for (const { at, way, encounter, stand } of s.sides ?? []) {
      expect(at).toBeGreaterThanOrEqual(s.length + VIEW.width);
      expect(encounter.at).toBe(at);
      expect(stand.x > 0 && stand.x < VIEW.width).toBe(true);
      for (const e of s.encounters) expect(way.x < e.at || way.x > e.at + VIEW.width, e.id).toBe(true);
      expect(s.encounters.map((e) => e.id)).not.toContain(encounter.id);
    }
  });

  it('is walked into by going on where the road ends, and not by brushing past', () => {
    const w = by();
    w.hold({ moveX: 1, moveZ: 1 }, 60);
    expect(w.count('wentAside')).toBe(0);
    const goes = by();
    goes.hold({ moveZ: 1 }, 80);
    expect(goes.all('wentAside')).toEqual([{ type: 'wentAside', side: 'hollow', back: false }]);
    expect(goes.state.stage.scroll).toBe(hollow.at);
  });

  it('can be left alone, and left, with both who play', () => {
    const w = by(2);
    w.hold({ moveZ: 1 }, 80);
    for (const player of [0, 1]) expect(w.elf(player).x).toBeGreaterThan(hollow.at);
    const { scroll } = w.state.stage.side!;
    w.run(300);
    expect(w.count('encounterBegan')).toBe(0);
    w.hold({ moveX: -1 }, 120);
    expect(w.all('wentAside').at(-1)).toMatchObject({ back: true });
    expect(Math.abs(w.state.stage.scroll - scroll)).toBeLessThanOrEqual(SIDES.apart);
    expect(w.elf().x).toBeLessThanOrEqual(hollow.way.x);
    w.run(200);
    expect(w.count('wentAside')).toBe(2);
    // And the road goes on as if nothing had been.
    w.both([{ moveX: 1 }, { moveX: 1 }], 320);
    expect(w.state.stage.encounter?.id).toBe(thornwood.encounters[before.length].id);
  });

  it('is a fight like any other once somebody has gone in, and then its stand is reached, once', () => {
    const w = by();
    goAside(worldOf(w.state, w.events), hollow);
    w.until('encounterBegan', 400, { moveX: 1 });
    // No way back while it lasts.
    w.hold({ moveX: -1 }, 300);
    expect(w.state.stage.side).toBeTruthy();
    for (let i = 0; i < 60 * 60 && !w.count('encounterCleared'); i++) {
      for (const f of w.state.fighters) if (f.team === 'crown' && f.action.kind !== 'dead' && f.action.kind !== 'pile' && f.action.kind !== 'enter') Object.assign(f, { health: 1, burn: { harm: 5, every: 1, steps: 2, by: null } });
      w.run(1);
    }
    expect(w.state.stage).toMatchObject({ sidesWon: ['hollow'], cleared: before, encounter: null });
    expect(w.state.pickups.length).toBeGreaterThanOrEqual(hollow.stand.leaves.length);
    w.elf().x = hollow.at + hollow.stand.x;
    w.elf().z = hollow.stand.z - 8;
    w.run(5);
    expect(w.all('standReached')).toMatchObject([{ side: 'hollow', weapon: hollow.stand.weapon, player: 0 }]);
    // It is not fought again.
    w.run(400);
    expect(w.count('encounterBegan')).toBe(1);
  });

  it('is left behind by a fall, and what was dropped there waits beside the way in', () => {
    const w = by();
    goAside(worldOf(w.state, w.events), hollow);
    w.state.flame = { x: hollow.at + 200, z: 20, amount: 9 };
    w.state.outcome = 'fallen';
    returnToBeacon(w.state);
    expect(w.state.stage.side).toBeNull();
    expect(w.state.stage.scroll).toBeLessThan(hollow.way.x);
    expect(w.state.flame!.x).toBe(hollow.way.x);
  });
});
