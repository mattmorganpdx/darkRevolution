import { describe, expect, it } from 'vitest';
import { backdrops } from '../render/backdrop';
import { giants } from '../render/giants';
import { rigs } from '../render/rig';
import { minds } from '../sim/ai';
import { attacks } from './attacks';
import { fighters } from './fighters';
import { standIns } from './fighters/stand-ins';
import { gifts } from './gifts';
import { ROAD_OF_STAGES, stages } from './stages';
import { missiles } from './missiles';
import { patches } from './patches';
import { things } from './things';
import { ROAD, VIEW } from './tuning';
import { weapons } from './weapons';

describe('every attack', () => {
  it.each(attacks.all.map((a) => [a.id, a] as const))('%s adds up', (_, a) => {
    const makes = a.makes ?? [];
    expect(a.spans.length + makes.length).toBeGreaterThan(0);
    expect(a.windup).toBe(Math.min(...a.spans.map((s) => s.from), ...makes.map((m) => m.at)));
    expect(makes.map((m) => m.at)).toEqual(makes.map((m) => m.at).toSorted((x, y) => x - y));
    for (const m of makes) expect(m.at < a.steps && ('missile' in m ? missiles.has(m.missile) : 'patch' in m ? patches.has(m.patch) : 'calls' in m ? fighters.has(m.calls) : m.knits > 0)).toBe(true);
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
    expect(rigs.has(f.rig) || giants.has(f.rig)).toBe(true);
    const parts = (f.parts ?? []).map((p) => p.id);
    for (const id of [...(f.bars?.health ?? []), ...(f.bars?.poise ?? []), ...(f.parts ?? []).flatMap((p) => p.brings?.part ?? []), ...f.attacks.flatMap((a) => a.spans.flatMap((s) => s.part ?? []))]) expect(parts).toContain(id);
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
        expect(spawn.from === 'bound', `${spawn.fighter} in ${e.id}`).toBe(!!fighters.get(spawn.fighter).bound);
      }
      if (e.boss) expect(fighters.get(e.boss).boss).toBe(true);
    }
    for (const t of s.things) expect(things.has(t.thing)).toBe(true);
    for (const h of s.hazards ?? []) expect(patches.has(h.patch) && h.every > 0 && (!h.until || s.things.some((t) => t.id === h.until))).toBe(true);
    if (s.exit) expect(s.exit.x).toBeLessThan(s.length - ROAD.margin);
    // There is a way past every rock for the largest who walks, and two of them are never a trap between them.
    const rocks = s.things.filter((t) => things.get(t.thing).solid).toSorted((a, b) => a.x - b.x);
    for (const [i, rock] of rocks.entries()) {
      const { width, depth } = things.get(rock.thing).size;
      expect(Math.max(rock.z, ROAD.depth - rock.z) - depth / 2, `${rock.thing} at ${rock.x} in ${s.id}`).toBeGreaterThanOrEqual(9);
      if (rocks[i + 1]) expect(rocks[i + 1].x - rock.x, `between rocks at ${rock.x} in ${s.id}`).toBeGreaterThanOrEqual(width + 48);
    }
    for (const { x, z } of [...s.things, ...s.beacons, ...s.standing]) expect(x > 0 && x < s.length && z >= 0 && z <= ROAD.depth).toBe(true);
  }
});

it('what is left behind and what is given are there, and said in few words', () => {
  for (const m of missiles.all) if (m.leaves) expect(patches.has(m.leaves)).toBe(true);
  for (const g of gifts.all) {
    expect(fighters.get(g.from).boss).toBe(true);
    expect(g.line.split(' ').length, g.line).toBeLessThanOrEqual(6);
    for (const weapon of Object.keys(g.on ?? {})) expect(weapons.has(weapon)).toBe(true);
  }
});

it('a stage that is offered has bosses and enemies of its own, and no stand-in', () => {
  const placeholders = standIns.map((f) => f.id).filter((id) => fighters.get(id) === standIns.find((f) => f.id === id));
  for (const s of ROAD_OF_STAGES) if (!s.unfinished) for (const { fighter } of s.encounters.flatMap((e) => e.waves.flatMap((w) => w.spawns))) expect(placeholders).not.toContain(fighter);
});
