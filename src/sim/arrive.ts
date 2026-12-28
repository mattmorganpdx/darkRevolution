import { ARRIVE, DESCENT, ENTRANCE } from '../data/crowd';
import { fighters } from '../data/fighters';
import { PUSH, ROAD, VIEW } from '../data/tuning';
import { OAK } from '../data/fighters/harrowroot';
import { THRONE } from '../data/fighters/marrow-king';
import type { Spawn } from '../data/types';
import { addFighter, at, begin, elfOf, isAlive } from './fighter';
import type { Fighter, World } from './types';

/** Brings an enemy onto the road the way its `Spawn` says. Until it has arrived it is in the action `enter`. */
export function arrive(world: World, spawn: Spawn): Fighter {
  const { fighter } = spawn;
  const { seated, comes } = fighters.get(fighter);
  const { from, x, z } = { ...spawn, ...comes, ...(seated ? { from: 'seat' as const } : {}) };
  const { scroll } = world.state.stage;
  const { speed: { along }, bound, hides } = fighters.get(fighter);
  const walks = from === 'left' || from === 'right';
  const place = {
    left: () => scroll - ARRIVE.outside,
    right: () => scroll + VIEW.width + ARRIVE.outside,
    ground: () => clearOf(world, scroll + (x ?? VIEW.width / 2)),
    wall: () => clearOf(world, scroll + (x ?? VIEW.width / 2)),
    gate: () => scroll + (x ?? VIEW.width / 2),
    above: () => scroll + (x ?? VIEW.width / 2),
    rooted: () => scroll + (x ?? VIEW.width / 2),
    seat: () => scroll + VIEW.width / 2,
    bound: () => scroll + (x ?? VIEW.width / 2),
    hidden: () => scroll + (x ?? VIEW.width / 2),
  }[from]();
  const length = from === 'above' ? DESCENT.steps : from === 'rooted' ? OAK.wakes.steps : from === 'seat' ? THRONE.enters : from === 'gate' ? ENTRANCE.opens + ENTRANCE.walks + ENTRANCE.stands : from === 'bound' ? bound!.tears : from === 'hidden' ? Math.round(hides!.rises * Math.max(1, world.difficulty.enemyWindup)) : walks ? Math.ceil((ARRIVE.outside + ARRIVE.inside) / along) : from === 'ground' ? ARRIVE.climb : Math.ceil(Math.sqrt((2 * ARRIVE.wall) / PUSH.gravity)) + ARRIVE.land;
  const f = addFighter(world, fighter, 'crown', { x: place, y: from === 'wall' ? ARRIVE.wall : from === 'seat' ? THRONE.y : 0, z: ['gate', 'seat', 'bound'].includes(from) ? ROAD.depth : z, facing: from === 'rooted' || (place < scroll + VIEW.width / 2 && from !== 'above') ? 1 : -1 });
  begin(f, { kind: 'enter', step: 0, length, from });
  // Until it wakes it has not come: `actions/enter.ts` says when.
  if (from === 'bound' || from === 'rooted') f.memory.home = place;
  if (from !== 'bound' && from !== 'hidden') world.emit({ type: 'enemyEntered', who: f.id, def: f.def, from, at: at(f) });
  return f;
}

/** The nearest place to `x` on the screen that is not on top of a player. */
function clearOf({ state }: World, x: number): number {
  const elves = state.players.flatMap((_, player) => elfOf(state, player) ?? []).filter(isAlive);
  const { scroll } = state.stage;
  const free = (place: number) => place >= scroll + ARRIVE.inside && place <= scroll + VIEW.width - ARRIVE.inside && elves.every((e) => Math.abs(e.x - place) >= ARRIVE.clear);
  return [x, ...elves.flatMap((e) => [e.x - ARRIVE.clear, e.x + ARRIVE.clear])].filter(free).toSorted((a, b) => Math.abs(a - x) - Math.abs(b - x))[0] ?? x;
}
