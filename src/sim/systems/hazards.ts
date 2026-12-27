import { ROAD, VIEW } from '../../data/tuning';
import { elfOf, isAlive } from '../fighter';
import { layPatch } from '../patches';
import type { System } from '.';

/** The road's own fire: a vent in a place, or something that falls from the sky (`StageDef.hazards`). */
export const hazards: System = (world) => {
  const { state, stage, rng } = world;
  const { scroll } = state.stage;
  stage.hazards?.forEach(({ patch, every, x, z, seeks, until, between: [from, to] = [-Infinity, Infinity] }, i) => {
    if (until && !state.things.some((t) => t.place === until)) {
      if (state.patches.length) state.patches = state.patches.filter((p) => p.patch !== patch || p.x !== x || p.by !== null);
      return;
    }
    if (scroll < from || scroll > to) return;
    if (--state.stage.hazards[i] > 0) return;
    state.stage.hazards[i] = every;
    const elves = state.players.flatMap((_, player) => elfOf(state, player) ?? []).filter(isAlive);
    const under = seeks && elves.length ? rng.pick(elves) : null;
    const at = { x: x ?? under?.x ?? scroll + VIEW.width * (0.1 + 0.8 * rng.float()), z: z ?? under?.z ?? ROAD.depth * rng.float() };
    if (at.x > scroll - ROAD.beyond && at.x < scroll + VIEW.width + ROAD.beyond) layPatch(world, patch, at);
  });
};
