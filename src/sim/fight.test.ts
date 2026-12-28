// The elf's fight, GDD §3.2 to §3.4 and §3.6.
import { describe, expect, it } from 'vitest';
import type { Button, InputFrame } from '../core/types';
import { attacks } from '../data/attacks';
import { PILES } from '../data/crowd';
import { DAWNBURST, SHARED_FLASK } from '../data/classes/cleric';
import { fighters } from '../data/fighters';
import { COMBO, FLASK, LENGTHS, PLAYERS, POISE, ROLL, HELD, STAMINA } from '../data/tuning';
import { difficulties } from '../data/difficulties';
import { FIRST_HANDS, movesOf } from '../data/weapons';
import { attackOf } from '.';
import { isOpen } from './actions';
import { makeWorld, type TestWorld } from './test-kit';

const started = (w: TestWorld) => w.all('attackStarted').map((e) => e.attack);
/** Presses again and again, as somebody who mashes does. */
function mash(w: TestWorld, button: Button, steps: number, held: Partial<InputFrame> = {}) {
  for (let i = 0; i < steps; i++) w.hold({ ...held, [button]: i % 6 < 3 }, 1);
  return w;
}
/** With a straw dummy in reach. */
function armed(dummy = true) {
  const w = makeWorld();
  if (dummy) w.put('dummy', { ahead: 30 });
  return w;
}
/** So many cuts that land, each pressed in good time. */
function cut(w: TestWorld, many: number) {
  for (let i = 0; i < many; i++) w.press({ light: true }).until('hit');
  return w;
}
const MOVES = movesOf(FIRST_HANDS);
const { chain } = MOVES;
const KNIGHT = difficulties.get('knight').grace;

describe('the chain', () => {
  it('goes through all four cuts and round again', () => {
    expect(started(mash(armed(), 'light', 400)).slice(0, 5)).toEqual([...chain, chain[0]]);
  });

  it('goes on for a moment after a cut is over, longer on Squire, and then begins again', () => {
    const { steps } = attacks.get(chain[0]);
    for (const [wait, next] of [[steps + KNIGHT - 5, chain[1]], [steps + KNIGHT + 5, chain[0]]] as const) {
      const w = armed(false);
      w.press({ light: true }).run(wait).press({ light: true });
      expect(started(w)).toEqual([chain[0], next]);
    }
    expect(difficulties.get('squire').grace).toBeGreaterThan(KNIGHT);
  });

  it('cannot be cut short before its step, but by Big', () => {
    for (const button of ['light', 'roll', 'flask', 'power'] as const) {
      const w = armed(false);
      Object.assign(w.state.players[0], { meter: 100 });
      w.elf().health = 50;
      w.press({ light: true });
      mash(w, button, attacks.get(chain[0]).cancelFrom - 3);
      expect(w.elf().action).toMatchObject({ kind: 'attack', attack: chain[0] });
    }
  });

  it('turns round between hits, and not in the middle of one', () => {
    const w = armed(false);
    w.press({ light: true }).hold({ moveX: -1 }, 4);
    expect(w.elf().facing).toBe(1);
    w.hold({ moveX: -1, light: true }, 12);
    expect(started(w)).toHaveLength(2);
    expect(w.elf().facing).toBe(-1);
  });

  it('is lost when the elf is hit', () => {
    const w = armed(false);
    w.press({ light: true });
    w.elf().action = { kind: 'hurt', step: 0, length: 1 };
    w.run(3).press({ light: true });
    expect(started(w)).toEqual([chain[0], chain[0]]);
  });
});

describe('a finisher', () => {
  it.each([[1, MOVES.early], [2, MOVES.early], [3, MOVES.late], [4, MOVES.late]])('after %i cuts is %s, and comes out as the cut lands', (many, move) => {
    const w = cut(armed(), many).press({ heavy: true }).run(4);
    expect(started(w).at(-1)).toBe(move);
    expect(w.all('finisher')).toMatchObject([{ attack: move, weapon: 'twinhead' }]);
    expect(w.elf().weapon).toBe('twinhead');
    expect(w.elf().stamina).toBe(PLAYERS.stamina - attacks.get(move).stamina);
  });

  it('pressed early waits until the cut could hit, and no longer', () => {
    const w = armed(false);
    w.hold({ light: true }, 1).press({ heavy: true });
    w.run(attacks.get(chain[0]).windup - 3);
    expect(started(w)).toEqual([chain[0]]);
    w.run(2);
    expect(started(w)).toEqual([chain[0], MOVES.early]);
  });

  it('counts a Hit that was pressed too fast to come out: three and Big is the slam, however quick the hand', () => {
    const w = armed();
    for (let i = 0; i < 3; i++) w.press({ light: true }).run(4);
    w.press({ heavy: true }).run(20);
    expect(started(w)).toEqual([chain[0], chain[1], MOVES.late]);
  });

  it('has the times of the first version\'s swap strike, whose feel it keeps', () => {
    expect(attacks.get(MOVES.early)).toMatchObject({ steps: 46, windup: 13, cancelFrom: 28, hold: 6, moves: [{ from: 2, to: 14, speed: 1.5 }], spans: [{ from: 13, to: 22 }] });
    expect(attacks.get(MOVES.late).windup).toBe(13);
  });

  it('that lands lets a Hit bring the sword back at once, and the chain begins again; one that misses does not', () => {
    for (const lands of [true, false]) {
      const w = cut(armed(), 1);
      if (!lands) w.state.fighters.pop();
      w.press({ heavy: true });
      const { returns, cancelFrom } = attacks.get(MOVES.early);
      while (attackOf(w.elf())?.def.id !== MOVES.early || attackOf(w.elf())!.at < returns! - 1) w.run(1);
      w.press({ light: true });
      expect(attackOf(w.elf())!.def.id).toBe(lands ? MOVES.back : MOVES.early);
      w.run(cancelFrom - returns!);
      expect(attackOf(w.elf())!.def.id).toBe(MOVES.back);
      w.run(14).press({ light: true });
      expect(started(w).at(-1)).toBe(chain[1]);
    }
  });

  it('has to be earned: Big after one is the slow hammer', () => {
    const w = cut(armed(), 1);
    mash(w, 'heavy', 60);
    expect(started(w)).toEqual([chain[0], MOVES.early, MOVES.standing]);
  });

  it('is refused without stamina, and the cuts go on', () => {
    const w = cut(armed(), 1);
    Object.assign(w.elf(), { stamina: 0, rest: 500 });
    w.press({ heavy: true }).run(8).press({ light: true });
    expect(w.count('winded')).toBe(1);
    expect(started(w)).toEqual([chain[0], chain[1]]);
  });
});

describe('Hit out of a roll, and held', () => {
  it('a Hit at any time in a roll, or just after, is the dash blow, and counts as the first cut', () => {
    for (const wait of [2, ROLL.steps - 6, ROLL.steps + ROLL.after - 4]) {
      const w = armed(false).press({ roll: true }).run(wait);
      w.press({ light: true }).run(ROLL.steps);
      expect(started(w), `after ${wait}`).toEqual([MOVES.dash]);
      w.press({ light: true }).run(8).press({ heavy: true }).run(8);
      expect(started(w)).toEqual([MOVES.dash, chain[1], MOVES.early]);
    }
    const late = armed(false).press({ roll: true }).run(ROLL.steps + ROLL.after + 4).press({ light: true });
    expect(started(late)).toEqual([chain[0]]);
  });

  it('a dash blow turns to somebody behind when there is nobody in front, unless he is steering', () => {
    for (const [held, facing] of [[{}, -1], [{ moveX: 1 }, 1]] as const) {
      const w = makeWorld();
      w.put('knifer', { ahead: -20, mind: null });
      w.press({ roll: true, moveX: 1 }).run(ROLL.steps);
      w.press({ light: true, ...held });
      expect(w.elf().facing).toBe(facing);
    }
  });

  it('held, a Hit is a cut at once, then the weapon drawn back until it is let go', () => {
    const w = armed(false);
    w.hold({ light: true }, 2);
    expect(started(w)).toEqual([chain[0]]);
    w.hold({ light: true }, 80);
    expect(w.elf()).toMatchObject({ weapon: 'sword', action: { kind: 'aim' } });
    expect(started(w)).toHaveLength(1);
    w.run(2);
    expect(started(w)).toEqual([chain[0], MOVES.held]);
  });

  it('let go too soon, the held blow still comes, once the weapon is back; a tap is never one', () => {
    const w = armed(false).hold({ light: true }, HELD.holds + 4).run(MOVES.draws + 2);
    expect(started(w)).toEqual([chain[0], MOVES.held]);
    const tap = armed(false).hold({ light: true }, HELD.holds - 3).run(60);
    expect(started(tap)).toEqual([chain[0]]);
  });

  it('while it is held he can walk slowly, turn, and roll out of it', () => {
    const w = armed(false).hold({ light: true }, 40);
    const { x } = w.elf();
    w.hold({ light: true, moveX: -1 }, 10);
    expect(x - w.elf().x).toBeCloseTo(10 * fighters.get('elf').speed.along * HELD.walks);
    expect(w.elf().facing).toBe(-1);
    w.hold({ light: true, roll: true }, 1);
    expect(w.elf().action.kind).toBe('roll');
  });
});

it('the sword is in his hand again soon after anything else', () => {
  const w = armed(false).press({ heavy: true }).run(attacks.get(MOVES.standing).steps);
  expect(w.elf().weapon).toBe('twinhead');
  w.run(PLAYERS.sheathes + 2);
  expect(w.elf().weapon).toBe('sword');
});

describe('what each move reaches', () => {
  /** Who is hit by the last thing done, of enemies put at these places. */
  function reached(play: (w: TestWorld) => void, attack: string, places: Array<{ ahead: number; beside?: number }>) {
    const w = armed(false);
    const foes = places.map((place) => w.put('dummy', place).id);
    play(w);
    w.run(80);
    return places.filter((_, i) => w.all('hit').some((e) => e.whom === foes[i] && e.attack === attack));
  }
  const [near, far, side, back] = [{ ahead: 28 }, { ahead: 78 }, { ahead: 28, beside: 16 }, { ahead: -30 }];
  const all = [near, far, side, back];

  it('a cut one, the sweep and the spin all around, the dash whoever is in front', () => {
    expect(reached((w) => w.press({ light: true }), chain[0], all)).toEqual([near]);
    expect(reached((w) => w.press({ light: true }).run(4).press({ heavy: true }), MOVES.early, all)).toEqual([near, side, back]);
    expect(reached((w) => w.hold({ light: true }, 40), MOVES.held, all)).toEqual([near, side, back]);
    expect(reached((w) => void w.strike(MOVES.dash), MOVES.dash, all)).toEqual([near]);
  });

  it('the hammer side knocks down what is under it, and only shakes what is around', () => {
    for (const cuts of [0, 3]) {
      const w = armed(false);
      const under = w.put('blade', { ahead: 30, mind: null, health: 500, poise: 40 });
      const around = w.put('blade', { ahead: 70, beside: 18, mind: null, health: 500, poise: 12, shaken: 999 });
      cut(w, cuts).press({ heavy: true }).until('knockedDown');
      const move = cuts ? MOVES.late : MOVES.standing;
      const hit = (id: number) => w.all('hit').filter((e) => e.whom === id && e.attack === move);
      expect(hit(under.id)).toMatchObject([{ kind: 'crush', fit: 'right', knocksDown: true }]);
      expect(hit(around.id)).toMatchObject([{ knocksDown: false }]);
      expect(hit(around.id)[0].harm).toBeLessThan(hit(under.id)[0].harm * 0.6);
      expect([under.action.kind, around.action.kind]).toEqual(['down', 'stagger']);
    }
  });
});

describe('stamina', () => {
  it('is spent by heavies and rolls, waits, and refills', () => {
    const w = armed(false);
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
      const w = armed();
      Object.assign(w.elf(), { stamina: 0, rest: 100 });
      w.press({ [button]: true });
      expect(w.elf().action.kind).toBe('idle');
      expect(w.count('winded')).toBe(1);
      w.press({ light: true });
      expect(started(w)).toEqual(['sword.light1']);
    }
  });

  it('lets the last of it do anything, and then takes longer', () => {
    const w = armed(false);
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
    const w = armed(false);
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
    const w = armed(false);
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
    const w = armed(false);
    const foe = w.put('grusk', { ahead: 40, mind: null, poise: 5 });
    w.press({ heavy: true });
    expect(w.until('hit').knocksDown).toBe(false);
    expect(foe.action.kind).toBe('stagger');
  });

  it('nobody down can be hit, and an enemy can as soon as he begins to get up', () => {
    const w = armed(false);
    const foe = w.put('blade', { ahead: 30, mind: null, health: 500 });
    w.press({ heavy: true }).until('knockedDown');
    const { health } = foe;
    foe.vx = 0;
    while (foe.action.kind === 'down') {
      expect(foe.health).toBe(health);
      mash(w, 'light', 1);
      mash(w, 'light', 4);
    }
    expect(w.count('attackStarted')).toBeGreaterThan(1);
    mash(w, 'light', 20);
    expect(foe.health).toBeLessThan(health);
  });

  it('nobody hurts an elf who is getting up, nor somebody who stands up out of his bones', () => {
    const w = makeWorld();
    w.elf().action = { kind: 'rise', step: 0, length: LENGTHS.rise };
    expect(isOpen(w.elf())).toBe(false);
    const foe = w.put('blade', { mind: null, action: { kind: 'rise', step: 0, length: PILES.rise } });
    expect(isOpen(foe)).toBe(false);
    foe.action = { kind: 'rise', step: 0, length: LENGTHS.rise };
    expect(isOpen(foe)).toBe(true);
  });

  it('the elf flinches at any hit', () => {
    const w = makeWorld();
    w.put('knifer', { ahead: 25 });
    w.until('hit');
    expect(w.elf().action.kind).toBe('hurt');
    expect(w.count('staggered')).toBe(0);
  });
});

describe('the combo', () => {
  it('counts for each player alone, and ends after a moment', () => {
    const w = makeWorld({ players: 2 });
    w.put('dummy', { ahead: 28, beside: -10 });
      for (let i = 0; i < 40; i++) w.both([{}, { light: i % 6 < 3 }], 1);
    expect(w.state.players.map((p) => p.combo.count)).toEqual([0, 3]);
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

  it('is worth more once both hands have hit in it', () => {
    const w = armed(false);
    const foe = w.put('grusk', { ahead: 90, mind: null });
    w.press({ roll: true, moveX: 1 }).run(22).press({ light: true }).until('hit');
    foe.x = w.elf().x + 40;
    // Pressed as the lunge lands, and it all flows.
    cut(w, 2).press({ heavy: true }).until('hit');
    expect(w.state.players[0].combo.used).toEqual(['sword', 'twinhead']);
    const { meter } = w.state.players[0];
    // The fifth hit gives what the thirteenth would.
    w.run(20);
    cut(w, 1);
    expect(w.state.players[0].combo.count).toBe(5);
    expect(w.state.players[0].meter - meter).toBe(COMBO.ranks[1].meter);
    w.run(COMBO.lasts + 5);
    expect(w.state.players[0].combo).toMatchObject({ count: 0, used: [] });
  });

  it('gives more Faith and Sparks the longer it is, and none for straw', () => {
    const gained = (def: string, count: number) => {
      const w = makeWorld();
      w.state.players[0].combo = { count, left: 100, best: count };
      w.put(def, { ahead: 28, mind: null });
      w.press({ light: true }).until('hit');
      return [w.state.players[0].meter, w.state.sparks];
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
    w.state.players[0].meter = 100;
    return w;
  };

  it('needs a full meter, and empties it', () => {
    const w = makeWorld();
    w.state.players[0].meter = 99;
    w.press({ power: true }).run(60);
    expect(w.count('powerCast')).toBe(0);
    w.state.players[0].meter = 100;
    w.press({ power: true }).run(60);
    expect(w.all('powerCast')).toMatchObject([{ player: 0, power: 'dawnburst', radius: DAWNBURST.radius }]);
    expect(w.state.players[0].meter).toBe(0);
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
    w.state.players[0].meter = 100;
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
