// The four classes and their spells (GDD §11.3), each played on an empty road.
import { describe, expect, it } from 'vitest';
import { classes } from '../data/classes';
import { BRAND, HEAT } from '../data/classes/cinderhand';
import { FOCUS } from '../data/classes/ranger';
import { RESOLVE, STAND } from '../data/classes/warden';
import { missiles } from '../data/missiles';
import { patches } from '../data/patches';
import { FALLS } from '../data/tuning';
import { besideFallen, equip, layPatch, rackBy, spellOf, throwMissile } from '.';
import { worldOf } from './create';
import { powers } from './powers';
import { makeWorld, type TestWorld } from './test-kit';

const play = (cls: string, meter = 0, difficulty = 'knight', friend?: string): TestWorld => {
  const w = makeWorld({ difficulty, players: [cls, ...(friend ? [friend] : [])].map((c, i) => ({ name: `P${i}`, cls: c })) });
  w.state.players[0].meter = meter;
  return w;
};
const others = classes.all.slice(1).map((c) => c.id);

it('every class has a rule for its meter and two spells that there are, and only the first costs nothing', () => {
  for (const { spells, body, cost, id } of classes.all) {
    for (const { id: spell } of Object.values(spells)) expect(powers.has(spell)).toBe(true);
    expect(cost === null, id).toBe(id === 'cleric');
    expect(!body, id).toBe(id === 'cleric');
  }
});

describe.each(classes.all.map((c) => c.id))('Power, for a %s', (cls) => {
  const { lesser, great } = classes.get(cls).spells;

  it('casts what is ready, once there is somebody to cast it at', () => {
    for (const [meter, spell] of [[50, lesser], [100, great]] as const) {
      const w = play(cls, meter);
      w.elf().health = 40;
      w.put('blade', { ahead: 44, mind: null });
      w.press({ power: true }).run(60);
      expect(w.all('powerCast').map((e) => e.power)).toEqual([spell.id]);
    }
  });

  it('raises a fallen friend when it is held beside him, and spends nothing that would not', () => {
    for (const meter of [60, 100]) {
      const w = play(cls, meter, 'knight', 'cleric');
      w.put('blade', { ahead: 200, mind: null });
      Object.assign(w.elf(1), { x: w.elf().x + 10, z: w.elf().z, health: 0, action: { kind: 'dead', step: 0, length: 50 } });
      w.run(1);
      expect(besideFallen(w.state, 0)).toBe(true);
      w.hold({ power: true }, FALLS.raise + 40);
      expect(w.count('raised')).toBe(1);
      expect(w.count('powerCast')).toBe(meter === 100 && powers.get(great.id).raises ? 1 : 0);
    }
  });
});

it('nothing is spent with nobody in sight, nor told of', () => {
  for (const cls of others) for (const meter of [60, 100]) {
    const w = play(cls, meter);
    expect(spellOf(w.state, 0)).toBeNull();
    w.press({ power: true }).run(60);
    expect(w.state.players[0].meter).toBeCloseTo(meter, -1);
    expect(w.count('powerCast')).toBe(0);
  }
});

it('the rack stays shut while a combo runs, for who presses Power then means a spell', () => {
  const w = makeWorld({ stage: 'cinder-road' });
  w.run(5);
  expect(rackBy(w.state, 0)).toBeDefined();
  w.state.players[0].combo.count = 3;
  expect(rackBy(w.state, 0)).toBeUndefined();
});

describe('the Warden', () => {
  it('fills Resolve with what he takes', () => {
    const w = play('warden');
    const foe = w.put('knifer', { ahead: 20, target: w.elf().id, turn: { mine: true, left: 99 } });
    const { harm } = w.until('hit');
    expect(w.state.players[0].meter).toBeCloseTo(harm * RESOLVE.harm);
    expect(foe.team).toBe('crown');
  });

  it('Stands: is hurt less, and goes on with his blow', () => {
    const struck = (stands: number) => {
      const w = play('warden');
      w.elf().stands = stands;
      w.strike('twinhead.heavy').run(6);
      throwMissile(worldOf(w.state, w.events), 'lance', { from: { x: w.elf().x + 30, y: 24, z: w.elf().z }, dir: -1 });
      const { harm } = w.until('hit', 20);
      return { harm, doing: w.elf().action.kind };
    };
    const [plain, stood] = [struck(0), struck(100)];
    expect(plain.doing).toBe('down');
    expect(stood.doing).toBe('attack');
    expect(stood.harm).toBe(Math.round(missiles.get('lance').harm * STAND.takes));
  });

  it('draws enemies from a friend who is nearer to them', () => {
    const w = play('warden', 0, 'knight', 'cleric');
    w.elf(1).x = w.elf().x + 150;
    const foe = w.put('knifer', { ahead: 200 });
    w.run(2);
    expect(foe.target).toBe(w.elf(1).id);
    w.elf().stands = 100;
    w.run(2);
    expect(foe.target).toBe(w.elf().id);
  });

  it('shelters whoever stands in his Bulwark, and throws enemies out of it', () => {
    const w = play('warden', 100, 'knight', 'cleric');
    w.elf(1).x = w.elf().x + 30;
    const foe = w.put('blade', { ahead: 40, mind: null });
    w.press({ power: true }).until('patchLit');
    w.run(30);
    expect(foe.x - w.elf().x).toBeGreaterThan(patches.get('bulwark').shape.is === 'spot' ? 70 : 0);
    throwMissile(worldOf(w.state, w.events), 'arrow', { from: { x: w.elf(1).x + 30, y: 24, z: w.elf(1).z }, dir: -1 });
    const from = w.all('hit').length;
    w.run(12);
    expect(w.all('hit').slice(from).find((e) => e.whom === w.elf(1).id)?.harm).toBe(Math.round(missiles.get('arrow').harm * patches.get('bulwark').shelters!));
  });
});

it('nothing stops a blow within a Bulwark, a friend\'s neither', () => {
  const struck = (sheltered: boolean) => {
    const w = play('warden', 0, 'knight', 'cleric');
    const friend = w.elf(1);
    if (sheltered) layPatch(worldOf(w.state, w.events), 'bulwark', { x: friend.x, z: friend.z, by: w.elf() });
    w.run(2);
    throwMissile(worldOf(w.state, w.events), 'lance', { from: { x: friend.x + 30, y: 24, z: friend.z }, dir: -1 });
    w.until('hit', 20);
    return friend.action.kind;
  };
  expect(struck(false)).toBe('down');
  expect(struck(true)).toBe('idle');
});

describe('the Ranger', () => {
  const gained = (ahead: number, attack: string) => {
    const w = play('ranger');
    w.put('grusk', { ahead, mind: null });
    w.strike(attack).until('hit');
    return w.state.players[0].meter;
  };

  it('fills Focus with hits from far off, and out of a roll', () => {
    expect(gained(50, 'spear.jab1') / gained(20, 'sword.light1')).toBeCloseTo(FOCUS.keen / FOCUS.near);
    expect(gained(26, 'sword.dash')).toBe(gained(50, 'spear.jab1'));
  });

  it('shoots through all in a line, behind him too', () => {
    const w = play('ranger', 60);
    const foes = [-60, -120].map((ahead) => w.put('blade', { ahead, beside: 6, mind: null }));
    w.press({ power: true }).run(50);
    expect(new Set(w.all('hit').map((e) => e.whom))).toEqual(new Set(foes.map((f) => f.id)));
    expect(w.state.players[0].meter).toBe(10);
  });
});

describe('the Cinderhand', () => {
  it('cools when he stops, but not from a full meter', () => {
    const [half, full] = [play('cinderhand', 60), play('cinderhand', 100)];
    half.run(100);
    full.run(100);
    expect(half.state.players[0].meter).toBeCloseTo(60 - 100 * HEAT.cools);
    expect(full.state.players[0].meter).toBe(100);
  });

  it('Brands so many hits, and no more', () => {
    const w = play('cinderhand', 60);
    const foe = w.put('grusk', { ahead: 34, mind: null });
    w.press({ power: true }).run(30);
    expect(w.elf().brands).toBe(BRAND.hits);
    w.press({ light: true }).until('hit');
    expect(foe.burn).toMatchObject({ harm: BRAND.burns.harm });
    expect(w.elf().brands).toBe(BRAND.hits - 1);
  });

  it('leaves a little fire with every finisher, and nobody else does', () => {
    const fires = (cls: string) => {
      const w = play(cls);
      w.press({ light: true }).run(8).press({ heavy: true }).run(30);
      expect(w.count('finisher')).toBe(1);
      return w.all('patchLaid').filter((e) => e.patch === 'cinders').length;
    };
    expect(classes.all.map((c) => fires(c.id))).toEqual([0, 0, 0, 1]);
  });

  it('is burned by his own Pyre and by nobody\'s but his, does not lose his combo to it, and as a Squire never falls to it', () => {
    const w = play('cinderhand', 0, 'knight', 'cleric');
    const world = worldOf(w.state, w.events);
    w.elf(1).x = w.elf().x + 20;
    layPatch(world, 'pyre', { x: w.elf().x, z: w.elf().z, by: w.elf() });
    Object.assign(w.state.players[0].combo, { count: 5, left: 100 });
    w.run(40);
    expect(w.elf().health).toBeLessThan(w.elf().maxHealth);
    expect(w.elf(1).health).toBe(w.elf(1).maxHealth);
    expect(w.state.players[0].combo.count).toBe(5);
    expect(w.elf().action.kind).toBe('idle');

    const squire = play('cinderhand', 0, 'squire');
    squire.elf().health = 3;
    layPatch(worldOf(squire.state, squire.events), 'pyre', { x: squire.elf().x, z: squire.elf().z, by: squire.elf() });
    squire.run(patches.get('pyre').lives + 5);
    expect(squire.elf().health).toBeGreaterThan(0);
  });
});

it('what a spell does keeps a combo going, and is no part of it', () => {
  for (const [cls, patch] of [['ranger', 'volley'], ['cinderhand', 'pyre'], ['warden', 'bulwark']] as const) {
    const w = play(cls);
    w.put('blade', { ahead: 40, mind: null, health: 1e4 });
    Object.assign(w.state.players[0].combo, { count: 25, left: 60 });
    layPatch(worldOf(w.state, w.events), patch, { x: w.elf().x + 40, z: w.elf().z, by: w.elf() });
    w.run(90);
    expect(w.count('hit'), patch).toBeGreaterThan(1);
    expect(w.state.players[0]).toMatchObject({ meter: 0, combo: { count: 25 } });
    expect(w.state.sparks).toBe(0);
  }
});

it('another class in the middle of a spell takes nothing of the last with it', () => {
  const w = play('warden');
  w.elf().stands = 100;
  equip(w.state, 0, { cls: 'ranger' });
  expect(w.elf().stands).toBe(0);
});
