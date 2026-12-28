// Things that fly. An attack `makes` one (`AttackDef.makes`), or any rule throws one with `throwMissile`.
import { missiles } from '../data/missiles';
import { fighters } from '../data/fighters';
import { ROAD, VIEW } from '../data/tuning';
import { isOpen } from './actions';
import { arrive } from './arrive';
import { attackOf } from './attack-clock';
import { hurtBox, overlap, placeUnder, strikeBoxes, type WorldBox } from './boxes';
import { fighterOf, isAlive } from './fighter';
import { awayFrom, deal } from './hits';
import { layPatch } from './patches';
import { placeOfPart } from './parts';
import { boxOfThing, rocksOf } from './rocks';
import type { Fighter, Missile, Point, Side, SimEventOf, Team, World } from './types';

export interface Throw {
  from: Point;
  /** The way it goes, if it is not thrown at anybody. */
  dir?: Side;
  /** Where it is to come down: a missile that `falls` lands there if it is in reach, a level one passes through. */
  to?: { x: number; z: number };
  by?: Fighter | null;
  /** Whom it is after, for one that `follows`. */
  after?: Fighter;
  /** On whose side it is, if nobody threw it. */
  team?: Team;
}

export function throwMissile({ state, emit }: World, id: string, { from, dir = 1, to, by = null, after, team = by?.team ?? 'crown' }: Throw): Missile {
  const { speed, rises = 0, falls = 0, follows } = missiles.get(id);
  let [vx, vz] = [dir * speed, 0];
  if (to) {
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    // Until it is back on the ground, or for a level one until it is there.
    const steps = falls ? (rises + Math.sqrt(rises * rises + 2 * falls * from.y)) / falls : Math.max(1, Math.abs(dx) / speed);
    vx = Math.max(-speed, Math.min(speed, dx / steps));
    vz = dz / steps;
  }
  const missile: Missile = { id: state.nextId++, missile: id, team, by: by?.id ?? null, x: from.x, y: from.y, z: from.z, vx, vy: rises, vz, step: 0, passed: [], ...(follows && after ? { after: after.id } : {}) };
  state.missiles.push(missile);
  emit({ type: 'missileThrown', id: missile.id, missile: id, who: missile.by, at: { ...from } });
  return missile;
}

export function missileBox({ missile, x, y, z }: Pick<Missile, 'missile' | 'x' | 'y' | 'z'>): WorldBox {
  const { width, height, depth } = missiles.get(missile).size;
  return { x0: x - width / 2, x1: x + width / 2, y0: y - height / 2, y1: y + height / 2, z0: z - depth / 2, z1: z + depth / 2 };
}

/** How far beside a blow a pod may be and still be sent back: whoever swings anywhere near one means it. */
const NEAR = { x: 16, y: 14, z: 13 };
/** Steps it takes to be back at whoever threw it. */
const BACK = 26;

/** Whoever is striking so near to it that it goes back where it came from. */
function strikerAt(state: World['state'], m: Missile, box: WorldBox): Fighter | undefined {
  // All the way from where whoever strikes set out, too: one that lay at their very feet is not to be leapt over.
  const under = (f: Fighter, s: WorldBox): WorldBox => {
    const { def, at } = attackOf(f)!;
    const come = f.facing * def.moves.reduce((sum, { from, to, speed }) => sum + Math.max(0, speed) * Math.max(0, Math.min(to, at) - from), 0);
    const { x0, x1 } = hurtBox(f);
    return { ...s, x0: Math.min(s.x0, x0, x0 - come), x1: Math.max(s.x1, x1, x1 - come) };
  };
  const wide: WorldBox = { x0: box.x0 - NEAR.x, x1: box.x1 + NEAR.x, y0: box.y0 - NEAR.y, y1: box.y1 + NEAR.y, z0: box.z0 - NEAR.z, z1: box.z1 + NEAR.z };
  return state.fighters.find((f) => f.team !== m.team && strikeBoxes(f).some((s) => overlap(under(f, s.box), wide)));
}

/** Turns one that `returns` round: at the first part of its thrower that can be hurt, or at the middle of it. It cannot miss, but by what moves away meanwhile. */
export function sendBack({ state, emit }: World, m: Missile, by: Fighter): void {
  const was = m.missile;
  const next = missiles.get(missiles.get(was).returns!);
  const thrower = fighterOf(state, m.by);
  const part = thrower?.parts.find((p) => p.there && !p.warded);
  const to = !thrower ? { x: m.x + by.facing * 300, y: 60, z: m.z } : part ? placeOfPart(thrower, part) : { x: thrower.x, y: thrower.y + fighters.get(thrower.def).size.height / 2, z: thrower.z };
  Object.assign(m, { missile: next.id, team: by.team, by: by.id, step: 0, passed: [], vx: (to.x - m.x) / BACK, vy: (to.y - m.y) / BACK + ((next.falls ?? 0) * (BACK + 1)) / 2, vz: (to.z - m.z) / BACK });
  delete m.left;
  state.hold = Math.max(state.hold, missiles.get(was).hold);
  emit({ type: 'missileSentBack', id: m.id, missile: was, who: by.id, whom: thrower?.id ?? null, at: { x: m.x, y: m.y, z: m.z }, dir: m.vx < 0 ? -1 : 1 });
}

/** It comes to rest on the road. */
function land({ emit, difficulty }: World, m: Missile): void {
  const { size, lies } = missiles.get(m.missile);
  Object.assign(m, { y: size.height / 2, z: Math.max(0, Math.min(ROAD.depth, m.z)), vx: 0, vy: 0, vz: 0, left: Math.round(lies! * Math.max(1, difficulty.enemyWindup)) });
  emit({ type: 'missileLanded', id: m.id, missile: m.missile, at: { x: m.x, y: 0, z: m.z } });
}

/** What was in it climbs out where it lay, if there are not enough of them already. However many come, their Sparks are paid once. */
function hatch(world: World, m: Missile): void {
  const { state } = world;
  const { fighter, most } = missiles.get(m.missile).hatches!;
  if (state.fighters.filter((f) => f.def === fighter && isAlive(f)).length >= most + state.players.filter((p) => p.joined).length - 1) return;
  const come = arrive(world, { fighter, from: 'ground', z: m.z });
  Object.assign(come, { x: m.x, spawn: `${state.stage.encounter?.id ?? ''}:${m.missile}:${fighter}` });
}

/** Over somebody's head: what is lower than this comes straight down. */
const OVER = 52;
/** So far before them it comes down, where a blow would reach it. */
const BEFORE = 16;

/** One that `follows` drifts after whoever it was thrown at. */
function drift({ state }: World, m: Missile, follows: number): void {
  const whom = m.y > OVER && m.vy < 0 ? fighterOf(state, m.after ?? null) : undefined;
  if (!whom || !isAlive(whom)) return;
  const { scroll } = state.stage;
  // Where it would be once it is down, against where they stand now.
  const { falls = 0 } = missiles.get(m.missile);
  const steps = (m.vy + Math.sqrt(m.vy * m.vy + 2 * falls * m.y)) / falls;
  const x = Math.max(scroll + ROAD.margin, Math.min(scroll + VIEW.width - ROAD.margin, whom.x + whom.facing * BEFORE));
  m.x += Math.max(-follows, Math.min(follows, x - m.x - m.vx * steps));
  m.z += Math.max(-follows, Math.min(follows, whom.z - m.z - m.vz * steps));
}

/** Moves everything in the air, and sees what it has come to. */
export function fly(world: World): void {
  const { state, emit } = world;
  state.missiles = state.missiles.filter((m) => {
    const def = missiles.get(m.missile);
    m.step++;
    if (m.left === undefined) {
      m.vy -= def.falls ?? 0;
      m.x += m.vx;
      m.y += m.vy;
      m.z += m.vz;
      if (def.follows) drift(world, m, def.follows);
      if (def.lies && m.y <= def.size.height / 2) land(world, m);
    } else m.left--;
    const { scroll } = state.stage;
    if (m.step > def.lasts || m.x < scroll - 2 * ROAD.beyond || m.x > scroll + VIEW.width + 2 * ROAD.beyond) return false;
    const how = endOf(world, m);
    if (!how) return true;
    emit({ type: 'missileEnded', id: m.id, missile: m.missile, how, at: { x: m.x, y: Math.max(0, m.y), z: m.z } });
    if (def.leaves && how !== 'struck') layPatch(world, def.leaves, { x: m.x, z: Math.max(0, Math.min(ROAD.depth, m.z)), dir: m.vx < 0 ? -1 : 1, by: fighterOf(state, m.by) });
    if (how === 'opened' && def.hatches) hatch(world, m);
    return false;
  });
}

function endOf(world: World, m: Missile): SimEventOf<'missileEnded'>['how'] | null {
  const { state } = world;
  const def = missiles.get(m.missile);
  const box = missileBox(m);
  if (def.returns) {
    const by = strikerAt(state, m, box);
    if (by) {
      sendBack(world, m, by);
      return null;
    }
  }
  if (m.left !== undefined) return m.left <= 0 ? 'opened' : null;
  if (def.clearable && state.fighters.some((f) => f.team !== m.team && attackOf(f)?.def.clears && strikeBoxes(f).some((s) => overlap(s.box, box)))) return 'struck';
  if (rocksOf(state).some((rock) => overlap(boxOfThing(rock), box))) return 'rock';
  const dir: Side = m.vx < 0 ? -1 : 1;
  for (const whom of state.fighters) {
    if (whom.team === m.team || m.passed.includes(whom.id)) continue;
    // What goes on through whoever is in its way goes past what cannot be hurt, to what can.
    const found = placeUnder(whom, (each) => overlap(each, box));
    const place = def.through && whom.parts.some((p) => p.id === found?.part && p.warded) ? undefined : found;
    if (!place) continue;
    // Whoever rolls through it is through it, even if the roll ends inside.
    if (whom.action.kind === 'roll' && !isOpen(whom)) m.passed.push(whom.id);
    // Bones on the ground do not stop it.
    if (whom.action.kind === 'pile' || !deal(world, { by: fighterOf(state, m.by) ?? null, whom, part: place.part, def, weapon: null, box, dir: def.falls ? awayFrom(m.x - m.vx, whom, dir) : dir })) continue;
    m.passed.push(whom.id);
    // A boss is the end of it all the same: that is who it was meant for.
    if (!def.through || fighters.get(whom.def).boss) return 'hit';
  }
  return m.y <= 0 ? 'ground' : null;
}
