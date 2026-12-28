import { NO_INPUT, type Axis, type InputFrame } from '../core/types';
import { stages } from '../data/stages';
import { FALLS, VIEW } from '../data/tuning';
import { fighters } from '../data/fighters';
import { coldBeaconBy, elfOf, hurtBoxes, isAlive, partBox, type WorldBox } from '../sim';
import { rocksOf } from '../sim/rocks';
import type { Fighter, Missile, SimState } from '../sim/types';
import { missiles } from '../data/missiles';

/** A part of a boss that is higher than this is out of reach of anything an elf swings. */
const REACH = 56;

/** The nearest thing that flies back when it is hit, if it is low enough to be hit, or will be in a moment. */
export function podBy(state: SimState, me: Fighter): Missile | undefined {
  const far = (m: Missile) => Math.abs(m.x - me.x) + 2 * Math.abs(m.z - me.z);
  return state.missiles.filter((m) => m.team !== me.team && missiles.get(m.missile).returns && (m.left !== undefined || (m.vy < 0 && m.y < 110))).sort((a, b) => far(a) - far(b))[0];
}

/** Where a blow would do anything to it now, or will in a moment: a giant's head that is on its way down. */
const softPlaces = (f: Fighter): WorldBox[] =>
  f.action.kind === 'stoop' && f.action.step < f.action.length / 2
    ? f.parts.filter((p) => p.health === null).map((p) => partBox(f, p))
    : hurtBoxes(f).filter(({ part, box }) => {
      const own = f.parts.find((p) => p.id === part);
      if (own && box.y0 > REACH) return false;
      return !own?.warded && (!f.warded || own?.health != null);
    }).map(({ box }) => box);

export const canHurt = (f: Fighter): boolean => softPlaces(f).length > 0;

/** Where to hit somebody: their body, or the nearest part that can be hurt. */
export function aimAt(me: Fighter, f: Fighter): { x: number; z: number; width: number } {
  if (!f.parts.length) return { x: f.x, z: f.z, width: fighters.get(f.def).size.width };
  const places = softPlaces(f)
    .map((box) => ({ x: (box.x0 + box.x1) / 2, z: (box.z0 + box.z1) / 2, width: box.x1 - box.x0 }));
  const far = (p: { x: number; z: number }) => Math.abs(p.x - me.x) + 2 * Math.abs(p.z - me.z);
  return places.length ? places.reduce((a, b) => (far(b) < far(a) ? b : a)) : { x: f.x, z: f.z, width: fighters.get(f.def).size.width };
}

/** Enemies worth fighting: not the toll-dummy by the road, nor a pile. One that nothing can hurt now is only there to be kept away from. */
export function foesOf(state: SimState): Fighter[] {
  const { standing } = stages.get(state.stage.id);
  return state.fighters.filter((f) => f.team === 'crown' && isAlive(f) && !standing.some((s) => s.fighter === f.def));
}

const towards = (me: Fighter, x: number, z: number, near: { x: number; z: number }): InputFrame | null => {
  const [dx, dz] = [x - me.x, z - me.z];
  if (Math.abs(dx) < near.x && Math.abs(dz) < near.z) return null;
  return { ...NO_INPUT, moveX: (Math.abs(dx) < near.x ? 0 : Math.sign(dx)) as Axis, moveZ: (Math.abs(dz) < near.z ? 0 : Math.sign(dz)) as Axis };
};

/** What any player does once there is nobody to fight: raise a fallen partner, light a Beacon, or else walk on. */
export function errand(state: SimState, player: number): InputFrame {
  const me = elfOf(state, player);
  if (!me || !isAlive(me)) return { ...NO_INPUT };
  const fallen = state.players.findIndex((p, other) => other !== player && p.fallen);
  if (fallen >= 0) {
    const them = elfOf(state, fallen)!;
    // With a rock right between them: round it on their side, or one goes back and forth before it for ever.
    const rock = rocksOf(state).find((r) => Math.abs(r.x - me.x) < 20 && Math.sign(r.z - me.z) !== Math.sign(r.z - them.z));
    if (rock) return { ...NO_INPUT, moveX: them.x < rock.x ? -1 : 1 };
    return towards(me, them.x, them.z, { x: FALLS.near.x * 0.8, z: FALLS.near.z * 0.8 }) ?? { ...NO_INPUT, power: true };
  }
  if (coldBeaconBy(state, player)) return { ...NO_INPUT, light: state.step % 8 < 4 };
  const cold = stages.get(state.stage.id).beacons.find((b) => !state.stage.lit.includes(b.id) && Math.abs(b.x - me.x) < 60);
  return (cold && towards(me, cold.x, cold.z, { x: 20, z: 20 })) ?? { ...NO_INPUT, moveX: 1 };
}

/** What on the road is to be cut because something hangs on it (`HazardPlace.until`), if it is in sight. */
const chainIn = (state: SimState) => {
  const { hazards = [] } = stages.get(state.stage.id);
  return state.things.find((t) => t.place && t.x > state.stage.scroll + 10 && t.x < state.stage.scroll + VIEW.width - 10 && hazards.some((h) => h.until === t.place));
};

/** Goes to it and cuts it, if it is no further off than this along the road. */
export function cutChain(state: SimState, player: number, within = 200): InputFrame | null {
  const me = elfOf(state, player);
  const chain = chainIn(state);
  if (!me || !chain || Math.abs(chain.x - me.x) > within) return null;
  const dx = chain.x - me.x;
  const side: Axis = dx < 0 ? -1 : 1;
  if (Math.abs(dx) > 24) return { ...NO_INPUT, moveX: side };
  return { ...NO_INPUT, light: !state.players[player].last.light, moveX: me.facing === side ? 0 : side };
}
