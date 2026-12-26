// Things that fly. An attack `makes` one (`AttackDef.makes`), or any rule throws one with `throwMissile`.
import { missiles } from '../data/missiles';
import { ROAD, VIEW } from '../data/tuning';
import { isOpen } from './actions';
import { attackOf } from './attack-clock';
import { hurtBoxes, overlap, strikeBoxes, type WorldBox } from './boxes';
import { fighterOf } from './fighter';
import { awayFrom, deal } from './hits';
import { layPatch } from './patches';
import { boxOfThing, rocksOf } from './rocks';
import type { Fighter, Missile, Point, Side, SimEventOf, Team, World } from './types';

export interface Throw {
  from: Point;
  /** The way it goes, if it is not thrown at anybody. */
  dir?: Side;
  /** Where it is to come down: a missile that `falls` lands there if it is in reach, a level one passes through. */
  to?: { x: number; z: number };
  by?: Fighter | null;
  /** On whose side it is, if nobody threw it. */
  team?: Team;
}

export function throwMissile({ state, emit }: World, id: string, { from, dir = 1, to, by = null, team = by?.team ?? 'crown' }: Throw): Missile {
  const { speed, rises = 0, falls = 0 } = missiles.get(id);
  let [vx, vz] = [dir * speed, 0];
  if (to) {
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    // Until it is back on the ground, or for a level one until it is there.
    const steps = falls ? (rises + Math.sqrt(rises * rises + 2 * falls * from.y)) / falls : Math.max(1, Math.abs(dx) / speed);
    vx = Math.max(-speed, Math.min(speed, dx / steps));
    vz = dz / steps;
  }
  const missile: Missile = { id: state.nextId++, missile: id, team, by: by?.id ?? null, x: from.x, y: from.y, z: from.z, vx, vy: rises, vz, step: 0, passed: [] };
  state.missiles.push(missile);
  emit({ type: 'missileThrown', id: missile.id, missile: id, who: missile.by, at: { ...from } });
  return missile;
}

export function missileBox({ missile, x, y, z }: Pick<Missile, 'missile' | 'x' | 'y' | 'z'>): WorldBox {
  const { width, height, depth } = missiles.get(missile).size;
  return { x0: x - width / 2, x1: x + width / 2, y0: y - height / 2, y1: y + height / 2, z0: z - depth / 2, z1: z + depth / 2 };
}

/** Moves everything in the air, and sees what it has come to. */
export function fly(world: World): void {
  const { state, emit } = world;
  state.missiles = state.missiles.filter((m) => {
    const def = missiles.get(m.missile);
    m.step++;
    m.vy -= def.falls ?? 0;
    m.x += m.vx;
    m.y += m.vy;
    m.z += m.vz;
    const { scroll } = state.stage;
    if (m.step > def.lasts || m.x < scroll - 2 * ROAD.beyond || m.x > scroll + VIEW.width + 2 * ROAD.beyond) return false;
    const how = endOf(world, m);
    if (!how) return true;
    emit({ type: 'missileEnded', id: m.id, missile: m.missile, how, at: { x: m.x, y: Math.max(0, m.y), z: m.z } });
    if (def.leaves && how !== 'struck') layPatch(world, def.leaves, { x: m.x, z: Math.max(0, Math.min(ROAD.depth, m.z)), dir: m.vx < 0 ? -1 : 1, by: fighterOf(state, m.by) });
    return false;
  });
}

function endOf(world: World, m: Missile): SimEventOf<'missileEnded'>['how'] | null {
  const { state } = world;
  const def = missiles.get(m.missile);
  const box = missileBox(m);
  if (def.clearable && state.fighters.some((f) => f.team !== m.team && attackOf(f)?.def.clears && strikeBoxes(f).some((s) => overlap(s.box, box)))) return 'struck';
  if (rocksOf(state).some((rock) => overlap(boxOfThing(rock), box))) return 'rock';
  const dir: Side = m.vx < 0 ? -1 : 1;
  for (const whom of state.fighters) {
    if (whom.team === m.team || m.passed.includes(whom.id)) continue;
    const place = hurtBoxes(whom).find((each) => overlap(each.box, box));
    if (!place) continue;
    // Whoever rolls through it is through it, even if the roll ends inside.
    if (whom.action.kind === 'roll' && !isOpen(whom)) m.passed.push(whom.id);
    // Bones on the ground do not stop it.
    if (whom.action.kind === 'pile' || !deal(world, { by: fighterOf(state, m.by) ?? null, whom, part: place.part, def, weapon: null, box, dir: def.falls ? awayFrom(m.x - m.vx, whom, dir) : dir })) continue;
    m.passed.push(whom.id);
    if (!def.through) return 'hit';
  }
  return m.y <= 0 ? 'ground' : null;
}
