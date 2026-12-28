// Toll, Charge, Skyfire and Crown.
import { gifted } from './change';
import { describe, expect, it } from 'vitest';
import { attacks } from '../attacks';
import { FIRST_HANDS, movesOf, weaponFor, weapons } from '../weapons';

const MOVES = movesOf(FIRST_HANDS);
const SPEAR = movesOf({ hit: 'spear', big: 'sword' });
import { attackOf, raiseAllPiles } from '../../sim';
import { worldOf } from '../../sim/create';
import { makeWorld } from '../../sim/test-kit';

const holding = (held: Record<string, string[]>) => makeWorld({ players: [{ name: 'A', cls: 'cleric', gifts: held }] });
const WEAPONS = weapons.all.map((w) => w.id);
/** One blow with each weapon, just as its move begins: a cut, the sweep, a lunge. */
const BLOWS: Record<string, string> = { sword: MOVES.chain[0], twinhead: MOVES.early, spear: SPEAR.dash, fangs: 'fangs.cut1', reaper: 'reaper.sweep1', chainstar: 'chainstar.lash1' };

describe('Toll', () => {
  it('breaks a guard that holds without it', () => {
    for (const [held, breaks] of [[{}, false], [{ sword: ['toll'] }, true], [{ spear: ['toll'] }, false]] as const) {
      const w = holding(structuredClone(held) as Record<string, string[]>);
      w.put('blade', { ahead: 28, action: { kind: 'guard', step: 0 }, memory: { until: 1e9 }, turn: { mine: false, left: 1e6 } });
      w.strike(BLOWS.sword);
      w.run(12);
      expect([w.count('hit'), w.count('guarded')]).toEqual(breaks ? [1, 0] : [0, 1]);
    }
  });

  it('staggers a Blade in fewer blows, with every weapon, and does no more harm', () => {
    const blows = (weapon: string, held: Record<string, string[]>) => {
      const w = holding(held);
      const foe = w.put('blade', { ahead: 30, mind: null, health: 1e6 });
      let count = 0;
      while (!w.count('staggered') && count < 20) {
        Object.assign(foe, { x: w.elf().x + 30, vx: 0 });
        w.strike(BLOWS[weapon]);
        w.run(60);
        count++;
      }
      return { count, harm: w.all('hit')[0].harm };
    };
    for (const weapon of WEAPONS) {
      const [without, wth] = [blows(weapon, {}), blows(weapon, { [weapon]: ['toll'] })];
      expect(wth.count, weapon).toBeLessThan(without.count);
      expect(wth.harm).toBe(without.harm);
    }
  });

  it('changes only the weapon it was given to, and nothing in the tables', () => {
    const before = JSON.stringify(weapons.all);
    const w = holding({ sword: ['toll'] });
    w.press({ light: true });
    expect(attackOf(w.elf())!.def.poiseHarm).toBe(attacks.get(BLOWS.sword).poiseHarm * 2);
    w.run(60);
    w.strike(BLOWS.spear);
    expect(attackOf(w.elf())!.def).toBe(attacks.get(BLOWS.spear));
    expect(JSON.stringify(weapons.all)).toBe(before);
    expect(JSON.parse(JSON.stringify(w.state))).toEqual(w.state);
  });
});

describe('Crown', () => {
  /** A Knifer felled by a weapon that holds it, or does not. */
  const fell = (weapon: string, held: Record<string, string[]>) => {
    const w = holding(held);
    const foe = w.put('knifer', { ahead: 30, mind: null, health: 1 });
    w.strike(BLOWS[weapon]);
    return { w, foe, pile: w.until('becamePile') };
  };

  it('the fallen stay down, and feed Faith, with every weapon', () => {
    for (const weapon of WEAPONS) {
      const [without, wth] = [fell(weapon, {}), fell(weapon, { [weapon]: ['crown'] })];
      // Whoever is crushed stays down anyway.
      expect([without.pile.rises, wth.pile.rises], weapon).toEqual([attacks.get(BLOWS[weapon]).kind !== 'crush', false]);
      const { feeds, blesses } = gifted(attacks.get(BLOWS[weapon]), ['crown']);
      expect(feeds).toBe(12);
      expect(wth.w.state.players[0].meter - without.w.state.players[0].meter).toBe(feeds! + blesses!);
    }
  });

  it('they stay down for a boss who calls them too, and others do not', () => {
    for (const [held, up] of [[{}, 1], [{ sword: ['crown'] }, 0]] as const) {
      const { w, foe } = fell('sword', structuredClone(held) as Record<string, string[]>);
      w.run(40);
      expect(raiseAllPiles(worldOf(w.state, w.events))).toBe(up);
      expect(foe.action.kind).toBe(up ? 'rise' : 'pile');
    }
  });
});

describe('Toll', () => {
  it('brings down a foot or a rein sooner, with every weapon', () => {
    for (const weapon of weapons.all) for (const { id } of weapon.attacks) expect(gifted(attacks.get(id), ['toll']).wrecks, id).toBeGreaterThan(1);
    const harm = (held: Record<string, string[]>) => {
      const w = holding(held);
      const f = w.put('skarn', { ahead: 0, mind: null });
      const foot = f.parts.find((p) => p.id === 'near-foot')!;
      Object.assign(w.elf(), { x: f.x + f.facing * foot.x, z: f.z + foot.z });
      w.strike(MOVES.chain[0]).until('hit');
      return foot.maxHealth - foot.health!;
    };
    expect(harm({ sword: ['toll'] })).toBeGreaterThan(harm({}));
  });
});

describe('Charge', () => {
  /** How far one blow carries him with nobody near, and what becomes of a Knifer in front of him. */
  const blow = (attack: string, gifts: string[]) => {
    const w = holding({ [weaponFor(attack)!.id]: gifts });
    const { x } = w.elf();
    w.strike(attack);
    w.run(50);
    const far = w.elf().x - x;
    const foe = w.put('knifer', { ahead: 34, mind: null, health: 1e6 });
    w.strike(attack);
    w.until('hit');
    return { far, foe: foe.action.kind };
  };

  it.each([['sword', MOVES.chain[3]], ['twinhead', MOVES.early], ['twinhead', MOVES.late], ['spear', SPEAR.dash], ['spear', SPEAR.held], ['fangs', 'fangs.leap'], ['reaper', 'reaper.circle'], ['reaper', 'reaper.gather'], ['chainstar', 'chainstar.whirl'], ['chainstar', 'chainstar.throw']])('the %s carries him in and rides a Knifer down: %s', (_, attack) => {
    const [plain, charged] = [blow(attack, []), blow(attack, ['charge'])];
    expect(charged.far - plain.far).toBeGreaterThan(25);
    expect(charged.foe).toBe('down');
  });

  it('each cut goes after them, and leaves them on their feet for the next', () => {
    const [plain, charged] = [blow(BLOWS.sword, []), blow(BLOWS.sword, ['charge'])];
    expect(charged.far - plain.far).toBeGreaterThan(9);
    expect(charged.foe).toBe('stagger');
  });

  it('does not ride down somebody large', () => {
    const w = holding({ twinhead: ['charge'] });
    const foe = w.put('grusk', { ahead: 40, mind: null });
    w.strike(MOVES.late);
    w.until('hit');
    expect(foe.action.kind).toBe('idle');
  });
});

describe('Skyfire', () => {
  it('a hit goes on burning, a kill by it is the player’s, and the heavy makes fire', () => {
    const w = holding({ spear: ['skyfire'] });
    const foe = w.put('knifer', { ahead: 40, mind: null });
    w.strike(SPEAR.dash);
    w.until('hit');
    const { health } = foe;
    w.until('burned');
    expect(w.state.players[0].combo.count).toBe(1);
    w.run(130);
    expect(health - foe.health).toBe(12);
    expect(foe.burn).toBeNull();
    foe.health = 1;
    foe.burn = { harm: 2, every: 1, steps: 5, by: w.elf().id };
    expect(w.until('died').by).toBe(w.elf().id);
    w.run(40);
    w.strike(SPEAR.dash);
    w.run(40);
    expect(w.count('patchLaid')).toBe(0);
    // Its great blow, and as that lands.
    w.strike(SPEAR.held);
    w.until('patchLaid');
    expect(attackOf(w.elf())!.at).toBe(attacks.get(SPEAR.held).windup);
    expect(w.count('patchLaid')).toBe(1);
  });

  it('quick blows do not put off the burn', () => {
    const w = holding({ sword: ['skyfire'] });
    w.put('dummy', { ahead: 26, health: 1e6 });
    for (let i = 0; i < 200; i++) w.hold({ light: i % 8 < 4 }, 1);
    expect(w.count('hit')).toBeGreaterThan(8);
    expect(w.count('burned')).toBeGreaterThan(4);
  });

  it('the flame of a great blow goes along the road, harms each foe in its way once, and no friend', () => {
    for (const weapon of weapons.all) for (const attack of weapon.great) {
      const w = holding({ [weapon.id]: ['skyfire'] });
      const far = [130, 190].map((ahead) => w.put('blade', { ahead, mind: null, health: 1e4 }));
      const { health } = w.elf();
      w.strike(attack).run(110);
      for (const f of far) expect(w.all('hit').filter((e) => e.whom === f.id && e.attack.startsWith('blaze')), attack).toHaveLength(1);
      expect(w.elf().health).toBe(health);
    }
  });

  it('they add up on one weapon', () => {
    const w = holding({ sword: ['toll', 'skyfire', 'crown'] });
    w.press({ light: true });
    expect(attackOf(w.elf())!.def).toMatchObject({ breaksGuard: true, forGood: true, feeds: 12, burns: { harm: 2 } });
  });
});
