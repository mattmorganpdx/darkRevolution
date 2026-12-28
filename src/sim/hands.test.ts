// Two hands, the rack, spells and tempering: GDD §11.
import { describe, expect, it, vi } from 'vitest';
import { attacks } from '../data/attacks';
import { classes } from '../data/classes';
import { MEND } from '../data/classes/cleric';
import { fighters } from '../data/fighters';
import { TEMPER } from '../data/tuning';
import type { Hands } from '../data/types';
import { armoury, FIRST_HANDS, handsFrom, LATE, movesOf, putIn, readHands, weapons } from '../data/weapons';
import { pairs } from '../bots/harm';
import { attackOf, equip, joinPlayer, rackBy, returnToBeacon, spellOf } from '.';
import { makeWorld, type TestWorld } from './test-kit';

const holding = (hands: Hands, more: Partial<Parameters<typeof makeWorld>[0]> = {}) => makeWorld({ ...more, players: [{ name: 'A', cls: 'cleric', hands }] });
const started = (w: TestWorld) => w.all('attackStarted').map((e) => e.attack);
/** So many hits that land, each in good time. */
const cut = (w: TestWorld, many: number) => {
  for (let i = 0; i < many; i++) w.press({ light: true }).until('hit');
  return w;
};

describe('every weapon', () => {
  it.each(weapons.all.map((w) => [w.id, w] as const))('%s has both sets, of its own attacks, and uses them all', (_, w) => {
    const own = w.attacks.map((a) => a.id);
    const used = [...w.hit.chain, w.hit.back ?? [], w.hit.dash, w.hit.held, w.big.early, w.big.late, w.big.standing].flat();
    expect(used.toSorted()).toEqual(own.toSorted());
    for (const id of w.great) expect(own).toContain(id);
    for (const id of [w.big.early, w.big.late, w.big.standing]) {
      // Hit comes back from it sooner than anything else, and not before it has landed.
      const { returns = 0, cancelFrom, windup, stamina } = attacks.get(id);
      expect(returns > windup && returns < cancelFrom && stamina > 0, id).toBe(true);
    }
    for (const id of [...w.hit.chain, w.hit.dash, w.hit.held]) expect(attacks.get(id).stamina, id).toBe(0);
    expect(w.about.hit.split(' ').length).toBeLessThanOrEqual(7);
    expect(w.about.big.split(' ').length).toBeLessThanOrEqual(7);
  });
});

describe.each(pairs().map((p) => [`${p.hit}, ${p.big}`, p] as const))('the pair %s', (_, hands) => {
  const moves = movesOf(hands);
  const armed = () => {
    const w = holding(hands);
    w.put('dummy', { ahead: 30 });
    return w;
  };

  it('Hit is the chain of the one, and Big after it a finisher of the other: early, then late', () => {
    expect(started(cut(armed(), moves.chain.length))).toEqual(moves.chain);
    const late = Math.min(LATE, moves.chain.length);
    for (let many = 1; many <= moves.chain.length; many++) {
      const w = cut(armed(), many).press({ heavy: true }).run(6);
      expect(started(w).at(-1), `after ${many}`).toBe(many >= late ? moves.late : moves.early);
      expect(w.elf().weapon).toBe(hands.big);
    }
    expect(started(armed().press({ heavy: true }))).toEqual([moves.standing]);
  });

  it('Hit comes back at once after a finisher that lands', () => {
    const w = cut(armed(), 1).press({ heavy: true });
    while (attackOf(w.elf())?.def.id !== moves.early || attackOf(w.elf())!.at < attacks.get(moves.early).returns!) w.run(1);
    // One of each at the least: some finishers are many small blows.
    expect(w.count('hit')).toBeGreaterThanOrEqual(2);
    w.press({ light: true });
    expect(started(w).at(-1)).toBe(moves.back);
    expect(w.elf().weapon).toBe(hands.hit);
  });

  it('out of a roll it is the dash, and held the held blow', () => {
    const w = holding(hands).press({ roll: true }).run(8);
    w.press({ light: true }).run(20);
    expect(started(w)).toEqual([moves.dash]);
    const held = holding(hands).hold({ light: true }, 90);
    expect(held.elf()).toMatchObject({ weapon: hands.hit, action: { kind: 'aim' } });
    held.run(2);
    expect(started(held)).toEqual([moves.chain[0], moves.held]);
  });
});

describe('the Twinhead in the Hit hand', () => {
  /** A Knifer's cut, or a Blade's, that lands in the middle of a swing. */
  const struck = (def: string, attack: string, hands: Hands) => {
    const w = holding(hands);
    const foe = w.put(def, { ahead: 26, mind: null, poise: 1e6, health: 1e6 });
    const { windup } = attacks.get(attack);
    w.press({ light: true }).run(1);
    foe.action = { kind: 'attack', attack, by: 'own', link: 0, windup, step: windup - 1, struck: [] };
    w.run(2);
    return { kind: w.elf().action.kind, lost: w.elf().maxHealth - w.elf().health };
  };
  const heavy = attacks.all.find((a) => a.id.startsWith('blade.') && a.poiseHarm > 10)!.id;

  it('is not stopped by a small hit, though it hurts; a great one stops it, and either stops the sword', () => {
    const slow: Hands = { hit: 'twinhead', big: 'sword' };
    const small = struck('knifer', 'knifer.cuts', slow);
    expect(small.kind).toBe('attack');
    expect(small.lost).toBeGreaterThan(0);
    expect(struck('blade', heavy, slow).kind).not.toBe('attack');
    expect(struck('knifer', 'knifer.cuts', { ...FIRST_HANDS }).kind).toBe('hurt');
  });
});

describe('hands', () => {
  it('never hold the same weapon, nor one nobody has', () => {
    expect(putIn({ hit: 'sword', big: 'twinhead' }, 'hit', 'spear')).toEqual({ hit: 'spear', big: 'twinhead' });
    expect(putIn({ hit: 'sword', big: 'twinhead' }, 'big', 'sword')).toEqual({ hit: 'twinhead', big: 'sword' });
    for (const bad of [null, { hit: 'sword', big: 'sword' }, { hit: 'fork', big: 'sword' }]) expect(handsFrom(bad)).toEqual(FIRST_HANDS);
    expect(handsFrom({ hit: 'spear', big: 'sword' })).toEqual({ hit: 'spear', big: 'sword' });
    expect(readHands('spear,twinhead')).toEqual({ hit: 'spear', big: 'twinhead' });
    expect(() => readHands('spear,spear')).toThrow();
    expect(armoury()).toEqual(['sword', 'twinhead', 'spear']);
  });

  it('are kept over a fall, and a friend who joins has his own', () => {
    const w = holding({ hit: 'spear', big: 'sword' });
    joinPlayer(w.state, 1, { name: 'B', cls: 'cleric' });
    returnToBeacon(w.state);
    expect(w.elf(0)).toMatchObject({ hands: { hit: 'spear', big: 'sword' }, weapon: 'spear' });
    expect(w.elf(1).hands).toEqual(FIRST_HANDS);
    expect(JSON.parse(JSON.stringify(w.state))).toEqual(w.state);
  });
});

describe('the rack', () => {
  it('stands where a stage begins and by a Beacon that burns, and opens to nobody in a fight', () => {
    const w = makeWorld({ stage: 'cinder-road' });
    expect(rackBy(w.state, 0)).toMatchObject({ first: true });
    w.state.stage.scroll = 3400;
    w.elf().x = 3680;
    expect(rackBy(w.state, 0)).toBeUndefined();
    w.state.stage.lit = ['square'];
    expect(rackBy(w.state, 0)).toMatchObject({ first: false });
    const foe = w.put('knifer');
    expect(rackBy(w.state, 0)).toBeUndefined();
    w.state.fighters = w.state.fighters.filter((f) => f !== foe);
    expect(rackBy(w.state, 0)).toBeDefined();
    w.state.stage.locked = true;
    expect(rackBy(w.state, 0)).toBeUndefined();
  });

  it('puts other weapons in his hands, and they strike', () => {
    const w = makeWorld();
    equip(w.state, 0, { hands: { hit: 'twinhead', big: 'spear' } });
    w.press({ light: true });
    expect(started(w)).toEqual(['twinhead.swing']);
  });
});

it('tempering a weapon gives it more harm, and no other', () => {
  const harm = (tempers: Record<string, number>) => {
    const w = makeWorld({ players: [{ name: 'A', cls: 'cleric', tempers }] });
    w.put('grusk', { ahead: 34, mind: null });
    w.strike('twinhead.heavy');
    return w.until('hit').harm;
  };
  const plain = harm({});
  expect(harm({ sword: 3 })).toBe(plain);
  for (const times of [1, 2, 3]) expect(harm({ twinhead: times }) / plain).toBeCloseTo(TEMPER[times], 1);
});

describe('spells', () => {
  const cleric = (meter: number, health = 40) => {
    const w = makeWorld({ players: 2 });
    w.state.players[0].meter = meter;
    w.elf().health = health;
    w.elf(1).x += 200;
    return w;
  };

  it('Power casts the lesser with half a meter, for half a meter, and the great with all of it', () => {
    const w = cleric(70);
    expect(spellOf(w.state, 0)).toMatchObject({ is: 'lesser', costs: 50 });
    w.press({ power: true }).run(60);
    expect(w.all('powerCast')).toMatchObject([{ power: 'mend' }]);
    expect(w.state.players[0].meter).toBe(20);
    expect(w.elf().health).toBe(40 + 100 * MEND.heals);
    const full = cleric(100);
    full.press({ power: true }).run(60);
    expect(full.all('powerCast')).toMatchObject([{ power: 'dawnburst' }]);
    expect(full.state.players[0].meter).toBe(0);
  });

  it('nothing is spent with too little, nor on somebody who is well', () => {
    for (const w of [cleric(49), cleric(80, 100)]) {
      const { meter } = w.state.players[0];
      w.press({ power: true }).run(60);
      expect(w.count('powerCast')).toBe(0);
      expect(w.state.players[0].meter).toBe(meter);
    }
  });

  it('Mend leaves bones where they lie', () => {
    const w = cleric(60);
    const foe = w.put('blade', { ahead: 4, mind: null });
    foe.action = { kind: 'pile', step: 0, length: 240, rises: true };
    w.press({ power: true }).run(60);
    expect(w.count('powerCast')).toBe(1);
    expect(foe.action.kind).toBe('pile');
  });

  it('Power beside a fallen friend is for the friend, and casts only what is great', () => {
    const w = cleric(60);
    Object.assign(w.elf(1), { x: w.elf().x + 10, z: w.elf().z, health: 0, action: { kind: 'dead', step: 0, length: 50 } });
    w.run(1).hold({ power: true }, 130);
    expect(w.count('powerCast')).toBe(0);
    expect(w.count('raised')).toBe(1);
  });
});

it('a class changes the elf himself by its table, and the Cleric changes nothing', () => {
  expect(classes.get('cleric')).toMatchObject({ cost: null });
  expect(classes.get('cleric').body).toBeUndefined();
  const w = makeWorld();
  const cleric = classes.get('cleric');
  const spy = vi.spyOn(classes, 'get').mockReturnValue({ ...cleric, body: { health: 1.5, speed: 2, roll: 0.5, refill: 0.5, flask: 0.5 } });
  w.elf().health = 50;
  equip(w.state, 0, { cls: 'cleric' });
  expect(w.elf()).toMatchObject({ health: 75, maxHealth: 150 });
  const { x } = w.elf();
  w.hold({ moveX: 1 }, 10);
  expect(w.elf().x - x).toBeCloseTo(20 * fighters.get('elf').speed.along);
  w.press({ flask: true }).until('flaskDrunk');
  expect(w.elf().health).toBe(75 + 150 * 0.2);
  spy.mockRestore();
});
