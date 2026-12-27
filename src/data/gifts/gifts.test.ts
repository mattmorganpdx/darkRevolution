// Toll, Charge and Crown, and the shape of a gift: the one still to come is made here, to show that it is only a table.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fighters } from '../fighters';
import type { GiftDef } from '../types';
import { weapons } from '../weapons';
import { attackOf, raiseAllPiles } from '../../sim';
import { worldOf } from '../../sim/create';
import { makeWorld } from '../../sim/test-kit';
import { gifts } from '.';

const TO_COME: GiftDef[] = [
  {
    id: 'skyfire', name: 'Skyfire', from: 'skarn', line: 'Burns foes. Big hits throw fire.', colour: '#4fa0ff',
    every: { gives: { burns: { harm: 2, every: 20, steps: 120 } } },
    // The patch would be one of its own that harms enemies.
    heavy: { makes: [{ at: 24, patch: 'skyfire', x: 40 }] },
  },
];
const withThem = () => {
  const { get } = gifts;
  vi.spyOn(gifts, 'get').mockImplementation((id) => TO_COME.find((g) => g.id === id) ?? get(id));
};
afterEach(() => vi.restoreAllMocks());

const holding = (held: Record<string, string[]>, weapon = 'sword') => {
  const w = makeWorld({ players: [{ name: 'A', cls: 'cleric', gifts: held }] });
  w.elf().weapon = weapon;
  return w;
};

describe('Toll', () => {
  it('breaks a guard that holds without it', () => {
    for (const [held, breaks] of [[{}, false], [{ sword: ['toll'] }, true], [{ spear: ['toll'] }, false]] as const) {
      const w = holding(structuredClone(held) as Record<string, string[]>);
      w.put('blade', { ahead: 28, action: { kind: 'guard', step: 0 }, memory: { until: 1e9 }, turn: { mine: false, left: 1e6 } });
      w.press({ light: true }).run(12);
      expect([w.count('hit'), w.count('guarded')]).toEqual(breaks ? [1, 0] : [0, 1]);
    }
  });

  it('staggers a Blade in fewer blows, with every weapon, and does no more harm', () => {
    const blows = (weapon: string, held: Record<string, string[]>) => {
      const w = holding(held, weapon);
      const foe = w.put('blade', { ahead: 30, mind: null, health: 1e6 });
      let count = 0;
      while (!w.count('staggered') && count < 20) {
        w.elf().chain = null;
        Object.assign(foe, { x: w.elf().x + 30, vx: 0 });
        w.press({ light: true }).run(60);
        count++;
      }
      return { count, harm: w.all('hit')[0].harm };
    };
    for (const weapon of ['sword', 'spear', 'twinhead']) {
      const [without, wth] = [blows(weapon, {}), blows(weapon, { [weapon]: ['toll'] })];
      expect(wth.count, weapon).toBeLessThan(without.count);
      expect(wth.harm).toBe(without.harm);
    }
  });

  it('changes only the weapon it was given to, and nothing in the tables', () => {
    const before = JSON.stringify(weapons.all);
    const w = holding({ sword: ['toll'] });
    w.press({ light: true });
    expect(attackOf(w.elf())!.def.poiseHarm).toBe(weapons.get('sword').light[0].poiseHarm * 2);
    w.run(60);
    w.elf().weapon = 'spear';
    w.press({ light: true });
    expect(attackOf(w.elf())!.def).toBe(weapons.get('spear').light[0]);
    expect(JSON.stringify(weapons.all)).toBe(before);
    expect(JSON.parse(JSON.stringify(w.state))).toEqual(w.state);
  });
});

describe('Crown', () => {
  /** A Knifer felled by a weapon that holds it, or does not. */
  const fell = (weapon: string, held: Record<string, string[]>) => {
    const w = holding(held, weapon);
    const foe = w.put('knifer', { ahead: 30, mind: null, health: 1 });
    w.press({ light: true });
    return { w, foe, pile: w.until('becamePile') };
  };

  it('the fallen stay down, and feed Faith, with every weapon', () => {
    for (const weapon of ['sword', 'twinhead', 'spear']) {
      const [without, wth] = [fell(weapon, {}), fell(weapon, { [weapon]: ['crown'] })];
      expect([without.pile.rises, wth.pile.rises], weapon).toEqual([true, false]);
      expect(wth.w.state.players[0].faith - without.w.state.players[0].faith).toBe(12);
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

describe('Charge', () => {
  it.each(['sword', 'twinhead', 'spear'])('the first blow of the %s out of a roll carries him forward and knocks down', (weapon) => {
    const strike = (rolls: boolean) => {
      const w = holding({ [weapon]: ['charge'] }, weapon);
      if (rolls) w.press({ roll: true, moveX: 1 }).run(24);
      const { x } = w.elf();
      const foe = w.put('knifer', { ahead: weapon === 'spear' ? 92 : 70, mind: null, health: 1e6 });
      w.press({ light: true }).run(28);
      return { by: w.elf().x - x, down: foe.action.kind === 'down', hits: w.count('hit') };
    };
    expect(strike(false)).toMatchObject({ down: false, hits: 0 });
    const lunge = strike(true);
    expect(lunge).toMatchObject({ down: true, hits: 1 });
    expect(lunge.by).toBeGreaterThan(25);
  });

  it('is for the first blow only, and only soon after the roll', () => {
    const w = holding({ sword: ['charge'] });
    const harm = () => attackOf(w.elf())!.def.harm;
    const plain = weapons.get('sword').light[0].harm;
    w.press({ roll: true, moveX: 1 }).run(24).press({ light: true });
    expect(harm()).toBeGreaterThan(plain * 2);
    w.run(14).press({ light: true }).run(2);
    expect(harm()).toBe(weapons.get('sword').light[1].harm);
    w.run(60).press({ roll: true, moveX: 1 }).run(24 + 20).press({ light: true });
    expect(harm()).toBe(plain);
  });
});

describe('the gift to come is only a table', () => {
  it('Skyfire: a hit goes on burning, a kill by it is the player’s, and the heavy makes fire', () => {
    withThem();
    const w = holding({ spear: ['skyfire'] }, 'spear');
    const foe = w.put('knifer', { ahead: 40, mind: null });
    w.press({ light: true }).until('hit');
    const { health } = foe;
    w.until('burned');
    expect(w.state.players[0].combo.count).toBe(1);
    w.run(130);
    expect(health - foe.health).toBe(12);
    expect(foe.burn).toBeNull();
    foe.health = 1;
    foe.burn = { harm: 2, every: 1, steps: 5, by: w.elf().id };
    expect(w.until('died').by).toBe(w.elf().id);
    w.press({ heavy: true }).until('patchLaid');
    expect(w.count('patchLaid')).toBe(1);
  });

  it('they add up on one weapon', () => {
    withThem();
    const w = holding({ sword: ['toll', 'skyfire', 'crown'] });
    w.press({ light: true });
    expect(attackOf(w.elf())!.def).toMatchObject({ breaksGuard: true, forGood: true, feeds: 12, burns: { harm: 2 } });
    expect(fighters.get('elf').weapons).toHaveLength(3);
  });
});
