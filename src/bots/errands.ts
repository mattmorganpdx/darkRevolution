import { NO_INPUT, type Axis, type InputFrame } from '../core/types';
import { stages } from '../data/stages';
import { FALLS } from '../data/tuning';
import { coldBeaconBy, elfOf, isAlive } from '../sim';
import type { Fighter, SimState } from '../sim/types';

/** Enemies worth fighting: not the toll-dummy by the road, nor a pile. */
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
    return towards(me, them.x, them.z, { x: FALLS.near.x / 2, z: FALLS.near.z / 2 }) ?? { ...NO_INPUT, power: true };
  }
  if (coldBeaconBy(state, player)) return { ...NO_INPUT, light: state.step % 8 < 4 };
  const cold = stages.get(state.stage.id).beacons.find((b) => !state.stage.lit.includes(b.id) && Math.abs(b.x - me.x) < 60);
  return (cold && towards(me, cold.x, cold.z, { x: 20, z: 20 })) ?? { ...NO_INPUT, moveX: 1 };
}
