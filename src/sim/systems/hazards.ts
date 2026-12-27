import { ROAD, VIEW } from '../../data/tuning';
import { elfOf, isAlive } from '../fighter';
import { fighters } from '../../data/fighters';
import type { Rng } from '../../core/rng';
import type { SimState } from '../types';
import { layPatch } from '../patches';
import type { System } from '.';

/** How far from every player one that `spares` them falls. */
const CLEAR = 80;

/** An enemy who stands clear of the players, or else empty road. Null if there is none to be found. */
function clearOfElves(state: Readonly<SimState>, rng: Rng): { x: number; z: number } | null {
  const elves = state.players.flatMap((_, player) => elfOf(state, player) ?? []);
  const { scroll } = state.stage;
  const clear = ({ x }: { x: number }) => x > scroll && x < scroll + VIEW.width && elves.every((e) => Math.abs(e.x - x) >= CLEAR);
  const foes = state.fighters.filter((f) => f.team === 'crown' && fighters.get(f.def).mind && isAlive(f) && clear(f));
  if (foes.length) return rng.pick(foes);
  const places = Array.from({ length: 6 }, () => ({ x: scroll + VIEW.width * (0.1 + 0.8 * rng.float()), z: ROAD.depth * rng.float() })).filter(clear);
  return places[0] ?? null;
}

/** The road's own fire: a vent in a place, or something that falls from the sky (`StageDef.hazards`). */
export const hazards: System = (world) => {
  const { state, stage, difficulty, rng } = world;
  const { scroll } = state.stage;
  stage.hazards?.forEach((place, i) => {
    const { patch, every, x, z, seeks, spares, until, between: [from, to] = [-Infinity, Infinity] } = difficulty.mild ? { ...place, ...place.mild } : place;
    if (until && !state.things.some((t) => t.place === until)) {
      if (state.patches.length) state.patches = state.patches.filter((p) => p.patch !== patch || p.x !== x || p.by !== null);
      return;
    }
    if (scroll < from || scroll > to) return;
    if (--state.stage.hazards[i] > 0) return;
    state.stage.hazards[i] = every;
    const elves = state.players.flatMap((_, player) => elfOf(state, player) ?? []).filter(isAlive);
    const under = spares ? clearOfElves(state, rng) : seeks && elves.length ? rng.pick(elves) : null;
    if (spares && !under) return;
    const at = { x: x ?? under?.x ?? scroll + VIEW.width * (0.1 + 0.8 * rng.float()), z: z ?? under?.z ?? ROAD.depth * rng.float() };
    if (at.x > scroll - ROAD.beyond && at.x < scroll + VIEW.width + ROAD.beyond) layPatch(world, patch, at);
  });
};
