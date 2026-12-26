import { describe, expect, it } from 'vitest';
import { backdrops } from '../render/backdrop';
import { rigs } from '../render/rig';
import { minds } from '../sim/ai';
import { attacks } from './attacks';
import { fighters } from './fighters';
import { stages } from './stages';
import { things } from './things';
import { ROAD, VIEW } from './tuning';
import { weapons } from './weapons';

describe('every attack', () => {
  it.each(attacks.all.map((a) => [a.id, a] as const))('%s adds up', (_, a) => {
    expect(a.spans.length).toBeGreaterThan(0);
    expect(a.windup).toBe(Math.min(...a.spans.map((s) => s.from)));
    for (const { from, to, box } of a.spans) {
      expect(from).toBeLessThan(to);
      expect(to).toBeLessThanOrEqual(a.steps);
      expect(box.x0 < box.x1 && box.y0 < box.y1 && box.z > 0).toBe(true);
    }
    for (const { from, to } of a.moves) expect(from >= 0 && from < to && to <= a.steps).toBe(true);
    expect(a.cancelFrom).toBeGreaterThanOrEqual(a.windup);
    expect(a.cancelFrom).toBeLessThanOrEqual(a.steps);
  });
});

it('every fighter names weapons, a mind and a rig that there are', () => {
  for (const f of fighters.all) {
    for (const id of f.weapons) expect(weapons.has(id)).toBe(true);
    if (f.mind) expect(minds.has(f.mind)).toBe(true);
    expect(rigs.has(f.rig)).toBe(true);
  }
});

it('every stage names what there is, in places on its road', () => {
  for (const s of stages.all) {
    expect(backdrops.has(s.backdrop)).toBe(true);
    expect(s.encounters.map((e) => e.at)).toEqual(s.encounters.map((e) => e.at).toSorted((a, b) => a - b));
    for (const e of s.encounters) {
      expect(e.at).toBeLessThanOrEqual(s.length - VIEW.width);
      for (const spawn of e.waves.flatMap((w) => w.spawns)) {
        expect(fighters.has(spawn.fighter)).toBe(true);
        expect(spawn.z >= 0 && spawn.z <= ROAD.depth).toBe(true);
      }
      if (e.boss) expect(fighters.get(e.boss).boss).toBe(true);
    }
    for (const t of s.things) expect(things.has(t.thing)).toBe(true);
    for (const { x, z } of [...s.things, ...s.beacons, ...s.standing]) expect(x > 0 && x < s.length && z >= 0 && z <= ROAD.depth).toBe(true);
  }
});
