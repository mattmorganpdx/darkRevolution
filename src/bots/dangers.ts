// What a bot sees coming that is nobody's blow: things in the air, and ground that harms.
import { patches } from '../data/patches';
import type { Axis } from '../core/types';
import { hurtBox, livesNow } from '../sim';
import { overlap, type WorldBox } from '../sim/boxes';
import { missileBox } from '../sim/missiles';
import { isUnder } from '../sim/patches';
import { goRound } from '../sim/rocks';
import { stages } from '../data/stages';
import type { Fighter, Patch, SimState } from '../sim/types';

/** Steps until something in the air or on the ground reaches whoever stays where they are, or null if nothing does within `most`. And the way it comes from. */
export function reachesIn(state: SimState, me: Fighter, most: number): { steps: number; from: 1 | -1 } | null {
  const mine = hurtBox(me);
  let soonest: { steps: number; from: 1 | -1 } | null = null;
  const sees = (steps: number, x: number) => {
    if (!soonest || steps < soonest.steps) soonest = { steps, from: x < me.x ? -1 : 1 };
  };
  for (const m of state.missiles) {
    if (m.team === me.team) continue;
    for (let k = 0; k <= most; k++) {
      if (!overlap(missileBox({ ...m, x: m.x + m.vx * k, z: m.z + m.vz * k }), mine)) continue;
      sees(k, m.x);
      break;
    }
  }
  for (const p of state.patches) {
    const { harms, moves = 0 } = patches.get(p.patch);
    if (harms === 'enemies' || p.struck.some((s) => s.id === me.id)) continue;
    for (let k = 0; k <= most; k++) {
      const then: Patch = { ...p, step: p.step + k, x: p.x + p.dir * moves * Math.max(0, Math.min(k, p.step + k - p.warns)) };
      if (!livesNow(then) || !isUnder(then, mine)) continue;
      sees(k, p.x);
      break;
    }
  }
  return soonest;
}

/** The way out of a patch that is under somebody, warning or burning, by the shortest way. Null if they stand well. */
export function wayOut(state: SimState, me: Fighter): { moveX: Axis; moveZ: Axis } | null {
  const mine = hurtBox(me);
  const wide: WorldBox = { ...mine, x0: mine.x0 - 3, x1: mine.x1 + 3 };
  const under = state.patches.find((p) => {
    const { harms, lives, moves } = patches.get(p.patch);
    return harms !== 'enemies' && lives > 0 && !moves && isUnder(p, wide);
  });
  if (!under) return null;
  const { shape } = patches.get(under.patch);
  // Out of a ring or a wall that is all there is, there is no way but through.
  if (shape.is !== 'spot') return null;
  return { moveX: me.x < under.x ? -1 : 1, moveZ: me.z < under.z ? (me.z > 6 ? -1 : 0) : me.z < 58 ? 1 : 0 };
}

/** Round whatever rock is in the way to `goal`, or to wherever one is going. */
export const pastRocks = <T extends { moveX: Axis; moveZ: Axis }>(state: SimState, me: Fighter, want: T, goal?: { x: number; z: number } | null): T =>
  state.things.length ? { ...want, ...goRound({ state, stage: stages.get(state.stage.id) }, me, want, goal) } : want;
