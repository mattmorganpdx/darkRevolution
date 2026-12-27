// Those whom the wall has: the ones who hang there and have not woken, the ones who were pulled back, and the chains of
// those who are out on the road.
import { ROAD, VIEW } from '../../data/tuning';
import { fighters } from '../../data/fighters';
import { THRONE } from '../../data/fighters/marrow-king';
import { stages } from '../../data/stages';
import { hangingOf, isAlive } from '../../sim';
import { worldOf } from '../../sim/create';
import { addFighter } from '../../sim/fighter';
import type { Fighter, SimState } from '../../sim/types';
import { hangChain } from '../links';
import { drawFigure } from '../rig/figure';
import type { RoadFrame } from '../types';
import { isHanging, project } from '../view';
import type { Standing } from '.';

/** Behind everybody who stands on the road. */
const WALL = ROAD.depth + 1;

/** One that is only a picture: made by the sim's own rule, on a road of its own, for the state has nobody there. */
function figureOf(state: SimState, def: string, at: Partial<Fighter>): Fighter {
  const { difficulty } = worldOf(state, []);
  return Object.assign(addFighter({ state: { ...state, fighters: [] }, difficulty }, def, 'crown', { z: ROAD.depth }), { id: -Math.round(at.x!), mind: null }, at);
}

const hung = (state: SimState, def: string, x: number, spent: boolean): Fighter => {
  const { bound, falls } = fighters.get(def);
  return figureOf(state, def, { x, facing: Math.round(x / 10) % 2 ? 1 : -1, action: spent ? { kind: 'dead', step: falls!.steps, length: falls!.steps } : { kind: 'enter', from: 'bound', step: 0, length: bound!.tears } });
};

/** A boss who sits at the end of the road is there, asleep in the dark, before his screen locks. */
export const sleepers = ({ state }: RoadFrame): Fighter[] =>
  stages.get(state.stage.id).encounters.flatMap(({ id, at, boss }) => {
    if (!boss || !fighters.get(boss).seated || state.stage.cleared.includes(id) || state.stage.encounter?.id === id || at > state.stage.scroll + VIEW.width) return [];
    return [figureOf(state, boss, { x: at + VIEW.width / 2, y: THRONE.y, facing: -1, action: { kind: 'enter', from: 'seat', step: 0, length: THRONE.enters } })];
  });

export const hangers = ({ ctx, state, camera, time, options }: RoadFrame): Standing[] =>
  hangingOf(worldOf(state, [])).flatMap(({ fighter, x, spent }) => {
    const place = project(camera, x, 0, ROAD.depth);
    if (place.x < -60 || place.x > VIEW.width + 60) return [];
    const f = hung(state, fighter, x, spent);
    return [{ z: WALL, draw: () => drawFigure(ctx, { fighter: f, def: fighters.get(fighter), time, colour: null, lessFlashing: options.lessFlashing }, place.x, place.y) }];
  });

/** Two chains from where it hung to its back. The nearer it is to the end of them, the straighter. */
export const tethers = ({ ctx, state, camera }: RoadFrame): Standing[] =>
  state.fighters.flatMap((f) => {
    const { bound } = fighters.get(f.def);
    if (!bound || f.memory.home === undefined || isHanging(f)) return [];
    const back = project(camera, f.x - f.facing * 9, isAlive(f) ? 36 : 28, f.z);
    const slack = Math.max(4, 34 * (1 - Math.abs(f.x - f.memory.home) / bound.leash));
    return [{
      z: f.z + 0.5,
      draw() {
        for (const [aside, up, less] of [[-18, 66, 0], [18, 58, 8]]) {
          const from = project(camera, f.memory.home + aside, up, ROAD.depth);
          hangChain(ctx, [from.x, from.y], [back.x, back.y + less], slack);
        }
      },
    }];
  });
