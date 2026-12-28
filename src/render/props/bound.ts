// Those whom the wall has: the ones who hang there and have not woken, the ones who were pulled back, and the chains of
// those who are out on the road.
import { ROAD, VIEW } from '../../data/tuning';
import { fighters } from '../../data/fighters';
import { THRONE } from '../../data/fighters/marrow-king';
import { stages } from '../../data/stages';
import { hangingOf, hidingOf, isAlive } from '../../sim';
import { worldOf } from '../../sim/create';
import { addFighter } from '../../sim/fighter';
import type { Fighter, SimState } from '../../sim/types';
import { hangChain } from '../links';
import { rigs } from '../rig';
import { drawFigure, keepFigure } from '../rig/figure';
import { show, type Picture } from '../rig/plate';
import type { Look } from '../rig/types';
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

/** A boss who sits at the end of the road is there, asleep in the dark, before his screen locks; and so is one who looks like an oak. */
export const sleepers = ({ state }: RoadFrame): Fighter[] =>
  stages.get(state.stage.id).encounters.flatMap(({ id, at, boss }) => {
    const { seated, comes } = fighters.get(boss ?? 'dummy');
    if (!boss || (!seated && comes?.from !== 'rooted') || state.stage.cleared.includes(id) || state.stage.encounter?.id === id || at > state.stage.scroll + VIEW.width) return [];
    if (comes?.from === 'rooted') return [figureOf(state, boss, { x: at + comes.x, facing: 1, action: { kind: 'enter', from: 'rooted', step: 0, length: 1 } })];
    return [figureOf(state, boss, { x: at + VIEW.width / 2, y: THRONE.y, facing: -1, action: { kind: 'enter', from: 'seat', step: 0, length: THRONE.enters } })];
  });

/** They hardly move, so each is painted anew only now and then. By where it hangs, and whether it is spent. */
const kept = new Map<string, { picture: Picture; time: number }>();
const GOOD_FOR = 6;
function drawHung({ ctx, time }: RoadFrame, look: Look, id: string, x: number, y: number): void {
  let was = kept.get(id);
  if (!was || time < was.time || time - was.time >= GOOD_FOR) {
    const picture = keepFigure(was?.picture ?? null, look, look.fighter.facing, rigs.get(look.def.rig).pose(look), {});
    if (!picture) return drawFigure(ctx, look, x, y);
    kept.set(id, (was = { picture, time }));
  }
  show(ctx, was.picture, x, y);
}

export const hangers = (frame: RoadFrame): Standing[] => {
  const { state, camera, time, options } = frame;
  return hangingOf(worldOf(state, [])).flatMap(({ fighter, x, spent }) => {
    const place = project(camera, x, 0, ROAD.depth);
    if (place.x < -60 || place.x > VIEW.width + 60) return [];
    const f = hung(state, fighter, x, spent);
    const look: Look = { fighter: f, def: fighters.get(fighter), time, colour: null, lessFlashing: options.lessFlashing };
    return [{ z: WALL, draw: () => drawHung(frame, look, `${state.stage.id} ${x} ${spent}`, place.x, place.y) }];
  });
};

/** Whoever stands among the stumps and has not come yet. Until its fight begins it is no fighter, but it is drawn as the same one. */
export const hiders = (frame: RoadFrame): Standing[] => {
  const { state, camera, time, options } = frame;
  return hidingOf(worldOf(state, [])).flatMap(({ fighter, x, z }) => {
    const place = project(camera, x, 0, z);
    if (place.x < -40 || place.x > VIEW.width + 40) return [];
    const f = figureOf(state, fighter, { x, z, facing: -1, action: { kind: 'enter', from: 'hidden', step: 0, length: fighters.get(fighter).hides!.rises } });
    const look: Look = { fighter: f, def: fighters.get(fighter), time, colour: null, lessFlashing: options.lessFlashing };
    return [{
      z,
      draw() {
        shadeUnder(frame, x, z, fighters.get(fighter).size.width);
        drawHung(frame, look, `${state.stage.id} ${x}`, place.x, place.y);
      },
    }];
  });
};

/** As every thing on the road has. */
function shadeUnder({ ctx, camera }: RoadFrame, at: number, z: number, width: number): void {
  const { x, y } = project(camera, at, 0, z);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x - width / 2 - 2, y - 1, width + 4, 3);
  ctx.fillRect(x - width / 2, y - 2, width, 5);
}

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
