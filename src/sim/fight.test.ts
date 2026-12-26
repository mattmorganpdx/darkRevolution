// The elf's fight, GDD §3.2 to §3.4 and §3.6.
import { describe, expect, it } from 'vitest';
import type { Button, InputFrame } from '../core/types';
import { attacks } from '../data/attacks';
import { DAWNBURST, SHARED_FLASK } from '../data/classes/cleric';
import { fighters } from '../data/fighters';
import { COMBO, FLASK, LENGTHS, PLAYERS, POISE, ROLL, STAMINA } from '../data/tuning';
import { weapons } from '../data/weapons';
import { makeWorld, type TestWorld } from './test-kit';

const started = (w: TestWorld) => w.all('attackStarted').map((e) => e.attack);
/** Presses again and again, as somebody who mashes does. */
function mash(w: TestWorld, button: Button, steps: number, held: Partial<InputFrame> = {}) {
  for (let i = 0; i < steps; i++) w.hold({ ...held, [button]: i % 6 < 3 }, 1);
  return w;
}
/** With a weapon in hand, and a straw dummy in reach of all of them. */
function armed(weapon: string, dummy = true) {
  const w = makeWorld();
  w.elf().weapon = weapon;
  if (dummy) w.put('dummy', { ahead: 30 });
  return w;
}

describe('the light chain', () => {
  it.each(weapons.all.map((x) => [x.id, x] as const))('of the %s goes through every hit and round again', (id, { light }) => {
    const w = mash(armed(id), 'light', 400);
    const chain = light.map((a) => a.id);
    expect(started(w).slice(0, chain.length + 1)).toEqual([...chain, chain[0]]);
  });

  it('goes on for a moment after a hit is over, and then begins again', () => {
    const { steps } = attacks.get('sword.light1');
    for (const [wait, next] of [[steps + 5, 'sword.light2'], [steps + PLAYERS.grace + 5, 'sword.light1']] as const) {
      const w = armed('sword', false);
      w.press({ light: true }).run(wait).press({ light: true });
      expect(started(w)).toEqual(['sword.light1', next]);
    }
  });

  it('cannot be cut short before its step, by anything', () => {
    for (const button of ['light', 'heavy', 'roll', 'flask', 'power'] as const) {
      const w = armed('twinhead', false);
      Object.assign(w.state.players[0], { faith: 100 });
      w.elf().health = 50;
      w.press({ light: true });
      mash(w, button, attacks.get('twinhead.light1').cancelFrom - 3);
      expect(w.elf().action).toMatchObject({ kind: 'attack', attack: 'twinhead.light1' });
    }
  });

  it('turns round between hits, and not in the middle of one', () => {
    const w = armed('sword', false);
    w.press({ light: true }).hold({ moveX: -1 }, 4);
    expect(w.elf().facing).toBe(1);
    w.hold({ moveX: -1, light: true }, 12);
    expect(started(w)).toHaveLength(2);
    expect(w.elf().facing).toBe(-1);
  });

  it('is lost when the elf is hit', () => {
    const w = armed('sword', false);
    w.press({ light: true });
    w.elf().action = { kind: 'hurt', step: 0, length: 1 };
    w.run(3).press({ light: true });
    expect(started(w)).toEqual(['sword.light1', 'sword.light1']);
  });
});

describe('what each weapon reaches', () => {
  /** Who is hit by one attack, of enemies put at these places. */
  function reached(weapon: string, button: 'light' | 'heavy', places: Array<{ ahead: number; beside?: number }>) {
    const w = armed(weapon, false);
    const foes = places.map((place) => w.put('dummy', place).id);
    w.press({ [button]: true }).run(80);
    return places.filter((_, i) => w.all('hit').some((e) => e.whom === foes[i]));
  }

  it('the sword one, the Twinhead all in front, the spear all in a line', () => {
    const [near, behind, side] = [{ ahead: 28 }, { ahead: 48 }, { ahead: 28, beside: 16 }];
    expect(reached('sword', 'light', [near, behind, side])).toEqual([near]);
    expect(reached('twinhead', 'light', [near, behind, side])).toEqual([near, behind, side]);
    expect(reached('spear', 'light', [near, behind, side])).toEqual([near, behind]);
  });

  it('the lunge ends behind its target, and a light never does', () => {
    for (const [button, passes] of [['heavy', true], ['light', false]] as const) {
      const w = armed('sword');
      const [foe] = w.state.fighters.filter((f) => f.team === 'crown');
      mash(w, button, button === 'heavy' ? 3 : 120).run(60);
      expect(w.count('hit')).toBeGreaterThan(0);
      expect(w.elf().x > foe.x).toBe(passes);
    }
  });

  it('the hammer side knocks down what is under it, and only shakes what is around', () => {
    const w = armed('twinhead', false);
    const under = w.put('blade', { ahead: 30, mind: null, health: 500 });
    const around = w.put('blade', { ahead: 60, beside: 18, mind: null, health: 500, poise: 12, shaken: 999 });
    w.press({ heavy: true }).until('hit');
    const hit = (id: number) => w.all('hit').filter((e) => e.whom === id);
    expect(hit(under.id)).toMatchObject([{ kind: 'crush', fit: 'right', knocksDown: true }]);
    expect(hit(around.id)).toMatchObject([{ knocksDown: false }]);
    expect(hit(around.id)[0].harm).toBeLessThan(hit(under.id)[0].harm / 2);
    expect([under.action.kind, around.action.kind]).toEqual(['down', 'stagger']);
  });

  it('the low sweep trips those near on every side', () => {
    const w = armed('spear', false);
    const foes = [w.put('knifer', { ahead: 30, mind: null }), w.put('knifer', { ahead: -30, beside: 10, mind: null })];
    w.press({ heavy: true }).until('hit');
    expect(foes.map((f) => f.action.kind)).toEqual(['down', 'down']);
  });
});

describe('stamina', () => {
  it('is spent by heavies and rolls, waits, and refills', () => {
    const w = armed('sword', false);
    w.press({ roll: true });
    expect(w.elf().stamina).toBe(PLAYERS.stamina - ROLL.stamina);
    w.run(STAMINA.rest - 3);
    expect(w.elf().stamina).toBe(PLAYERS.stamina - ROLL.stamina);
    w.press({ heavy: true });
    expect(w.elf().stamina).toBeLessThan(PLAYERS.stamina - ROLL.stamina - 20);
    w.run(150);
    expect(w.elf().stamina).toBe(PLAYERS.stamina);
  });

  it('with none left there is no roll and no heavy, but there are lights', () => {
    for (const button of ['roll', 'heavy'] as const) {
      const w = armed('sword');
      Object.assign(w.elf(), { stamina: 0, rest: 100 });
      w.press({ [button]: true });
      expect(w.elf().action.kind).toBe('idle');
      expect(w.count('winded')).toBe(1);
      w.press({ light: true });
      expect(started(w)).toEqual(['sword.light1']);
    }
  });

  it('lets the last of it do anything, and then takes longer', () => {
    const w = armed('sword', false);
    w.elf().stamina = 1;
    w.press({ roll: true });
    expect(w.count('rolled')).toBe(1);
    w.run(STAMINA.winded - 3);
    expect(w.elf().stamina).toBe(0);
    w.run(5);
    expect(w.elf().stamina).toBeGreaterThan(0);
  });
});

describe('a roll', () => {
  it('covers its distance in its time, the way that is held, or forward', () => {
    for (const [held, x, z] of [[{}, 1, 0], [{ moveX: -1 }, -1, 0], [{ moveZ: 1 }, 0, 1]] as const) {
      const w = makeWorld();
      w.elf().z = 20;
      const from = { ...w.elf() };
      w.hold({ roll: true, ...held }, 1).run(ROLL.steps - 1);
      expect(w.elf().x - from.x).toBeCloseTo(x * ROLL.along);
      expect(w.elf().z - from.z).toBeCloseTo(z * ROLL.across);
      expect(w.elf().action.kind).toBe('idle');
    }
  });

  it('cannot be hurt in its first half, can in its second, and goes through enemies', () => {
    for (const [ago, hits] of [[0, 0], [ROLL.safe - 2, 0], [ROLL.safe, 1]]) {
      const w = makeWorld();
      const foe = w.put('knifer', { ahead: 50, mind: null });
      const { windup } = attacks.get('knifer.cuts');
      w.hold({ roll: true }, 1).run(ago);
      foe.x = w.elf().x + 15;
      // Its one dangerous step is the next.
      foe.action = { kind: 'attack', attack: 'knifer.cuts', by: 'own', link: 0, windup, step: windup - 1, struck: [] };
      w.run(1);
      expect(w.count('hit')).toBe(hits);
    }
    const w = makeWorld();
    const foe = w.put('knifer', { ahead: 30, mind: null });
    w.press({ roll: true }).run(ROLL.steps);
    expect(w.elf().x).toBeGreaterThan(foe.x);
  });
});

describe('poise', () => {
  it('holds until it is worn down, and then the enemy staggers and is open', () => {
    const w = armed('sword', false);
    const foe = w.put('blade', { ahead: 28, mind: null, health: 500, poise: 12, shaken: 999 });
    const { staggers } = fighters.get('blade');
    w.press({ light: true }).until('hit');
    expect(foe.action.kind).toBe('idle');
    w.press({ light: true }).until('staggered');
    expect(foe.action).toMatchObject({ kind: 'stagger', length: staggers });
    expect(w.count('hit')).toBe(2);
    const { step } = foe.action;
    w.press({ light: true }).until('hit');
    expect(foe.action.kind).toBe('stagger');
    expect(foe.action.step).toBeGreaterThan(step);
    w.run(LENGTHS.stagger);
    expect(foe.action.kind).toBe('idle');
    expect(foe.poise).toBe(fighters.get('blade').poise);
  });

  it('comes back, but not until a while after the last hit', () => {
    const w = armed('sword', false);
    const foe = w.put('blade', { ahead: 30, mind: null });
    const whole = foe.poise;
    w.press({ light: true }).until('hit');
    const { poise } = foe;
    expect(poise).toBe(whole - 6);
    w.run(POISE.rest);
    expect(foe.poise).toBe(poise);
    w.run(40);
    expect(foe.poise).toBe(whole);
  });

  it('a steady one staggers where another would fall', () => {
    const w = armed('twinhead', false);
    const foe = w.put('grusk', { ahead: 40, mind: null, poise: 5 });
    w.press({ heavy: true });
    expect(w.until('hit').knocksDown).toBe(false);
    expect(foe.action.kind).toBe('stagger');
  });

  it('nobody down or getting up can be hit', () => {
    const w = armed('twinhead', false);
    const foe = w.put('blade', { ahead: 30, mind: null, health: 500 });
    w.press({ heavy: true }).until('knockedDown');
    const { health } = foe;
    foe.vx = 0;
    while (['down', 'rise'].includes(foe.action.kind)) {
      expect(foe.health).toBe(health);
      mash(w, 'light', 1);
      mash(w, 'light', 4);
    }
    expect(w.count('attackStarted')).toBeGreaterThan(1);
  });

  it('the elf flinches at any hit', () => {
    const w = makeWorld();
    w.put('knifer', { ahead: 25 });
    w.until('hit');
    expect(w.elf().action.kind).toBe('hurt');
    expect(w.count('staggered')).toBe(0);
  });
});

describe('swapping', () => {
  it('goes round in order, and back', () => {
    const w = makeWorld();
    const seen = (['swap', 'swap', 'swap', 'swapBack', 'swapBack'] as const).map((button) => w.press({ [button]: true }).elf().weapon);
    expect(seen).toEqual(['twinhead', 'spear', 'sword', 'spear', 'twinhead']);
    expect(w.count('attackStarted')).toBe(0);
  });

  it.each(['light', 'heavy'] as const)('during a %s becomes a swap strike, once that could hit and no sooner', (button) => {
    const w = armed('sword');
    const { id, windup } = button === 'light' ? weapons.get('sword').light[0] : weapons.get('sword').heavy;
    w.hold({ [button]: true }, 1);
    // Pressed all through the wind-up.
    mash(w, 'swap', windup - 1);
    expect(w.count('swapped')).toBe(0);
    mash(w, 'swap', 20);
    expect(w.all('hit')[0].attack).toBe(id);
    expect(w.all('swapStrike')).toMatchObject([{ weapon: 'twinhead' }]);
    expect(started(w)).toEqual([id, 'twinhead.swap']);
  });

  it('strikes for free, gives stamina back, and the chain goes on from its second hit', () => {
    const w = armed('sword');
    w.press({ light: true }).until('hit');
    Object.assign(w.elf(), { stamina: 20, rest: 500 });
    w.press({ swap: true }).run(1);
    expect(w.elf().stamina).toBe(20 + STAMINA.swapStrike);
    mash(w, 'light', 60);
    expect(started(w).slice(0, 3)).toEqual(['sword.light1', 'twinhead.swap', 'twinhead.light2']);
  });

  it('only changes weapons after another swap strike', () => {
    const w = armed('sword');
    w.press({ light: true }).until('hit');
    mash(w, 'swap', 60);
    expect(w.count('swapStrike')).toBe(1);
    expect(w.count('swapped')).toBeGreaterThan(1);
  });

  it('hits harder than a light, with every weapon', () => {
    for (const { light, swapStrike } of weapons.all) expect(swapStrike.harm).toBeGreaterThan(Math.max(...light.map((a) => a.harm)));
  });
});

describe('the combo', () => {
  it('counts for each player alone, and ends after a moment', () => {
    const w = makeWorld({ players: 2 });
    w.put('dummy', { ahead: 28, beside: -10 });
    w.elf(1).weapon = 'twinhead';
    for (let i = 0; i < 40; i++) w.both([{}, { light: i % 6 < 3 }], 1);
    expect(w.state.players.map((p) => p.combo.count)).toEqual([0, 1]);
    const ended = w.until('comboEnded', COMBO.lasts + 60);
    expect(ended).toMatchObject({ player: 1 });
    expect(w.state.players[1].combo).toMatchObject({ count: 0, best: ended.count });
  });

  it('ends when its player is hit', () => {
    const w = makeWorld();
    w.state.players[0].combo = { count: 9, left: 500, best: 9 };
    w.put('knifer', { ahead: 25 });
    w.until('hit');
    expect(w.all('comboEnded')).toEqual([{ type: 'comboEnded', count: 9, player: 0 }]);
  });

  it('gives more Faith and Sparks the longer it is, and none for straw', () => {
    const gained = (def: string, count: number) => {
      const w = makeWorld();
      w.state.players[0].combo = { count, left: 100, best: count };
      w.put(def, { ahead: 28, mind: null });
      w.press({ light: true }).until('hit');
      return [w.state.players[0].faith, w.state.sparks];
    };
    const [few, many] = [gained('knifer', 0), gained('knifer', 50)];
    expect(many[0]).toBeGreaterThan(few[0]);
    expect(many[1]).toBeGreaterThan(few[1]);
    expect(few[0]).toBeGreaterThan(0);
    expect(gained('dummy', 50)).toEqual([0, 0]);
  });
});

describe('Dawnburst', () => {
  const ready = (players = 1) => {
    const w = makeWorld({ players });
    w.state.players[0].faith = 100;
    return w;
  };

  it('needs a full meter, and empties it', () => {
    const w = makeWorld();
    w.state.players[0].faith = 99;
    w.press({ power: true }).run(60);
    expect(w.count('powerCast')).toBe(0);
    w.state.players[0].faith = 100;
    w.press({ power: true }).run(60);
    expect(w.all('powerCast')).toMatchObject([{ player: 0, power: 'dawnburst', radius: DAWNBURST.radius }]);
    expect(w.state.players[0].faith).toBe(0);
  });

  it('heals the players in it by a third, and staggers the enemies in it', () => {
    const w = ready(2);
    w.elf(0).health = w.elf(1).health = 30;
    const [near, far] = [w.put('knifer', { ahead: 60, mind: null }), w.put('blade', { ahead: 150, mind: null })];
    w.press({ power: true }).until('powerCast');
    expect([w.elf(0).health, w.elf(1).health]).toEqual([63, 63]);
    expect([near.action.kind, far.action.kind]).toEqual(['stagger', 'idle']);
  });

  it('takes half of a boss\'s poise, and only breaks it if there was no more', () => {
    const w = ready();
    const grusk = w.put('grusk', { ahead: 60, mind: null });
    const { poise } = grusk;
    w.press({ power: true }).until('powerCast');
    expect(grusk).toMatchObject({ poise: poise / 2, action: { kind: 'idle' } });
    w.run(60);
    w.state.players[0].faith = 100;
    grusk.poise = poise / 2;
    w.press({ power: true }).until('powerCast');
    expect(grusk.action.kind).toBe('stagger');
  });

  it('raises a fallen player at half health', () => {
    const w = ready(2);
    Object.assign(w.elf(1), { health: 0, action: { kind: 'dead', step: 0, length: 50 } });
    w.run(1);
    expect(w.state.players[1].fallen).toBe(true);
    w.press({ power: true }).until('raised');
    expect(w.state.players[1].fallen).toBe(false);
    expect(w.elf(1).health).toBe(50);
    w.run(60);
    expect(w.elf(1).action.kind).toBe('idle');
  });

  it('leaves the weapons aglow for a while, against the dead only', () => {
    const harm = (def: string, glow: number) => {
      const w = makeWorld();
      w.elf().glow = glow;
      w.put(def, { ahead: 28, mind: null });
      return w.press({ light: true }).until('hit').harm;
    };
    expect(harm('blade', 100)).toBeGreaterThan(harm('blade', 0));
    expect(harm('grusk', 100)).toBe(harm('grusk', 0));
    const w = ready();
    w.press({ power: true }).until('powerCast');
    expect(w.elf().glow).toBe(DAWNBURST.glow.steps);
    w.run(DAWNBURST.glow.steps + 1);
    expect(w.elf().glow).toBe(0);
  });
});

describe('a Dewflask', () => {
  it('heals, and heals a friend near by a little', () => {
    const w = makeWorld({ players: 2 });
    w.elf(0).health = w.elf(1).health = 20;
    w.press({ flask: true }).until('flaskDrunk');
    expect([w.elf(0).health, w.elf(1).health]).toEqual([20 + 100 * FLASK.heals, 20 + 100 * SHARED_FLASK.heals]);
    expect(w.state.players.map((p) => p.flasks)).toEqual([PLAYERS.flasks - 1, PLAYERS.flasks]);
  });

  it('is not drunk in full health, nor when there is none', () => {
    const w = makeWorld();
    w.press({ flask: true }).run(60);
    w.elf().health = 20;
    w.state.players[0].flasks = 0;
    w.press({ flask: true }).run(60);
    expect(w.count('flaskDrunk')).toBe(0);
    expect(w.elf().health).toBe(20);
  });

  it('can be knocked from the hand, and is kept then', () => {
    const w = makeWorld();
    w.elf().health = 60;
    const foe = w.put('knifer', { ahead: 25, mind: null });
    const { windup } = attacks.get('knifer.cuts');
    foe.action = { kind: 'attack', attack: 'knifer.cuts', by: 'own', link: 0, windup, step: windup - 10, struck: [] };
    w.press({ flask: true }).run(12);
    expect(w.count('hit')).toBe(1);
    w.run(60);
    expect(w.count('flaskDrunk')).toBe(0);
    expect(w.state.players[0].flasks).toBe(PLAYERS.flasks);
  });
});
