// The weapons to find, the places they are in, and tempering: GDD §11.2.
import { describe, expect, it } from 'vitest';
import { attacks } from '../data/attacks';
import { ROAD_OF_STAGES, stages } from '../data/stages';
import { TEMPER, TEMPER_COSTS, VIEW } from '../data/tuning';
import type { Hands } from '../data/types';
import { armoury, weapons } from '../data/weapons';
import { createWatch, lureNow } from '../watch';
import { attackOf, joinPlayer, temper, temperCost } from '.';
import { makeWorld } from './test-kit';

const holding = (hands: Hands) => makeWorld({ players: [{ name: 'A', cls: 'cleric', hands }] });

describe('the weapons to find', () => {
  it('stand one to a place, and nobody has one from the start', () => {
    const stood = ROAD_OF_STAGES.flatMap((s) => s.sides ?? []).map((s) => s.stand.weapon);
    const hidden = weapons.all.filter((w) => w.hidden).map((w) => w.id);
    expect(stood.toSorted()).toEqual(hidden.toSorted());
    expect(armoury()).toEqual(['sword', 'twinhead', 'spear']);
    expect(armoury(hidden)).toHaveLength(6);
  });

  it('are each a short way past a Beacon, so that a fall costs little', () => {
    for (const { sides = [], beacons, encounters } of ROAD_OF_STAGES) for (const { way } of sides) {
      const last = beacons.filter((b) => b.x < way.x).at(-1)!;
      expect(way.x - last.x).toBeLessThan(VIEW.width / 3);
      expect(encounters.some((e) => e.at > last.x - VIEW.width / 2 && e.at < way.x - VIEW.width / 2)).toBe(false);
    }
  });
});

describe('Fangs', () => {
  it('go through whoever is there, and he turns to them from behind', () => {
    const w = holding({ hit: 'fangs', big: 'sword' });
    const foe = w.put('blade', { ahead: 40, mind: null, health: 1e5, poise: 1e5 });
    w.strike('fangs.through').run(30);
    expect(w.elf().x).toBeGreaterThan(foe.x);
    expect(w.elf().facing).toBe(-1);
    expect(w.count('hit')).toBe(1);
    const alone = holding({ hit: 'fangs', big: 'sword' });
    alone.strike('fangs.through').run(30);
    expect(alone.elf().facing).toBe(1);
  });

  it('strike five times in a flurry, and knock down only with the last, whatever they hold', () => {
    const w = makeWorld({ players: [{ name: 'A', cls: 'cleric', hands: { hit: 'sword', big: 'fangs' }, gifts: { fangs: ['charge'] } }] });
    w.put('knifer', { ahead: 34, mind: null, health: 1e5 });
    w.strike('fangs.flurry').run(50);
    expect(w.all('hit').map((e) => e.knocksDown)).toEqual([false, false, false, false, true]);
  });
});

describe('the Reaper', () => {
  it('drags in whoever is far off, from every side of the blade, and not one who stands like a rock', () => {
    const w = holding({ hit: 'sword', big: 'reaper' });
    const far = w.put('knifer', { ahead: 96, beside: 14, mind: null, health: 1e5 });
    const near = w.put('blade', { ahead: 60, beside: -12, mind: null, health: 1e5 });
    const rock = w.put('grusk', { ahead: 80, mind: null, health: 1e5 });
    const { x } = rock;
    w.strike('reaper.gather').run(60);
    for (const f of [far, near]) expect(Math.abs(f.x - w.elf().x), f.def).toBeLessThan(48);
    expect(rock.x).toBe(x);
  });
});

describe('the Chainstar', () => {
  const whirl = (heavy: boolean, steps: number) => {
    const w = holding({ hit: 'sword', big: 'chainstar' });
    w.put('dummy', { ahead: 30 });
    // The press that began it, still down.
    w.state.players[0].last.heavy = heavy;
    w.strike('chainstar.whirl').hold({ heavy }, steps);
    return w;
  };

  it('goes round for as long as Big is held and there is breath, and once if it is not', () => {
    const { whirls, spans } = attacks.get('chainstar.whirl');
    expect(whirls).toMatchObject({ from: spans[0].from, to: spans[0].to });
    const [once, held] = [whirl(false, 200), whirl(true, 400)];
    expect(once.count('hit')).toBe(1);
    expect(held.count('hit')).toBeGreaterThan(4);
    expect(held.count('winded')).toBe(1);
    expect(held.elf().action.kind).not.toBe('attack');
  });

  it('lets him walk as he whirls, and is heard each time it comes round', () => {
    const w = holding({ hit: 'sword', big: 'chainstar' });
    const watch = createWatch();
    watch.look(w.state);
    w.state.players[0].last.heavy = true;
    w.strike('chainstar.whirl');
    const { x } = w.elf();
    let heard = 0;
    for (let i = 0; i < 60; i++) heard += watch.look(w.hold({ heavy: true, moveX: 1 }, 1).state).filter((s) => s.type === 'swing').length;
    expect(attackOf(w.elf())?.def.id).toBe('chainstar.whirl');
    expect(heard).toBeGreaterThanOrEqual(3);
    expect(w.elf().x - x).toBeGreaterThan(40);
  });

  it('comes round behind a guard', () => {
    const w = holding({ hit: 'chainstar', big: 'sword' });
    w.put('blade', { ahead: 40, action: { kind: 'guard', step: 0 }, memory: { until: 1e9 }, turn: { mine: false, left: 1e6 } });
    w.press({ light: true }).run(24);
    expect([w.count('hit'), w.count('guarded')]).toEqual([1, 0]);
  });
});

describe('the small light', () => {
  const by = (found: string[] = []) => {
    const moor = stages.get('barrow-moor');
    const [side] = moor.sides!;
    const w = makeWorld({ stage: moor.id, found });
    w.state.stage.scroll = side.way.x - 240;
    return { w, side };
  };
  it('goes in where the way is, for as long as there is something to be found', () => {
    const { w, side } = by();
    const seen = Array.from({ length: 300 }, (_, step) => lureNow({ ...w.state, step }));
    const out = seen.filter((l) => l !== null);
    expect(out.length).toBeGreaterThan(100);
    expect(Math.abs(out.at(-1)!.x - side.way.x)).toBeLessThan(8);
    expect(out.some((l) => l.z < 34)).toBe(true);
    expect(lureNow(by(['fangs']).w.state)).toBeNull();
    w.state.stage.locked = true;
    expect(lureNow({ ...w.state, step: 40 })).toBeNull();
  });
});

describe('tempering', () => {
  it('is paid for in Sparks, each step dearer, up to the last', () => {
    const w = makeWorld();
    w.state.sparks = TEMPER_COSTS.reduce((a, b) => a + b) + 10;
    TEMPER_COSTS.forEach((cost, i) => {
      expect(temperCost(w.state, 0, 'sword')).toBe(cost);
      const { sparks } = w.state;
      expect(temper(w.state, 0, 'sword')).toBe(true);
      expect(w.state.sparks).toBe(sparks - cost);
      expect(w.state.players[0].tempers.sword).toBe(i + 1);
    });
    expect(TEMPER_COSTS).toHaveLength(TEMPER.length - 1);
    expect(temperCost(w.state, 0, 'sword')).toBeNull();
    expect(temper(w.state, 0, 'sword')).toBe(false);
    expect(w.state.sparks).toBe(10);
    expect(temper(w.state, 0, 'spear')).toBe(false);
    expect(w.state.players[0].tempers.spear).toBeUndefined();
  });

  it('is for both who play, as the Sparks are', () => {
    const w = makeWorld();
    w.state.sparks = 1e5;
    temper(w.state, 0, 'spear');
    joinPlayer(w.state, 1, { name: 'B', cls: 'cleric' });
    temper(w.state, 1, 'spear');
    expect(w.state.players.map((p) => p.tempers.spear)).toEqual([1, 1]);
    temper(w.state, 0, 'spear');
    expect(w.state.players.map((p) => p.tempers.spear)).toEqual([2, 2]);
  });

  it('is felt in the smallest cut too', () => {
    const harm = (times: number) => {
      const w = makeWorld({ players: [{ name: 'A', cls: 'cleric', tempers: { fangs: times } }] });
      w.put('grusk', { ahead: 30, mind: null });
      return w.strike('fangs.cut1').until('hit').harm;
    };
    const steps = [0, 1, 2, 3].map(harm);
    expect(steps).toEqual(steps.toSorted((a, b) => a - b));
    expect(new Set(steps).size).toBe(4);
  });
});

it('Root on the Reaper: they are dragged in first, and held where they come to', () => {
  const w = makeWorld({ players: [{ name: 'A', cls: 'cleric', hands: { hit: 'sword', big: 'reaper' }, gifts: { reaper: ['root'] } }] });
  const foe = w.put('knifer', { ahead: 96, mind: null, health: 1e5 });
  w.strike('reaper.gather').run(60);
  const { x } = foe;
  expect(Math.abs(x - w.elf().x)).toBeLessThan(48);
  expect(foe.rooted).toBeGreaterThan(0);
  w.run(10);
  expect(foe.x).toBe(x);
});

it('a whirl leaves a Cinderhand one fire, however often it goes round', () => {
  const w = makeWorld({ players: [{ name: 'A', cls: 'cinderhand', hands: { hit: 'sword', big: 'chainstar' } }] });
  w.put('dummy', { ahead: 30 });
  w.press({ light: true }).until('hit');
  w.hold({ heavy: true }, 90);
  expect(w.all('hit').filter((e) => e.attack === 'chainstar.whirl').length).toBeGreaterThan(2);
  expect(w.count('patchLaid')).toBe(1);
});
