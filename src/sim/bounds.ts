import { BOSS } from '../data/crowd';
import { fighters } from '../data/fighters';
import { ROAD, VIEW } from '../data/tuning';
import type { Fighter, World } from './types';

/** Where the road ends, or the side place the players are in. */
export const endOfRoad = ({ state, stage }: Pick<World, 'state' | 'stage'>): number => (state.stage.side ? state.stage.scroll + VIEW.width : stage.length);

/** How far along the road a fighter may be: players and bosses stay on the screen, others may be a little off it, and one that is bound goes no further than its chains. */
export function roadFor({ state, stage }: Pick<World, 'state' | 'stage'>, f: Fighter): [from: number, to: number] {
  const { scroll } = state.stage;
  const { boss, mount, bound } = fighters.get(f.def);
  if (f.rides !== null) return [-Infinity, Infinity];
  if (bound && f.memory.home !== undefined) {
    const { home } = f.memory;
    return [Math.max(scroll - ROAD.beyond, home - bound.leash), Math.min(scroll + VIEW.width + ROAD.beyond, endOfRoad({ state, stage }) + (state.stage.side ? ROAD.beyond : 0), home + bound.leash)];
  }
  const inside = f.team === 'elves' ? ROAD.margin : boss && f.action.kind !== 'enter' ? BOSS.inside : -(mount?.beyond ?? ROAD.beyond);
  return [scroll + inside, Math.min(scroll + VIEW.width, endOfRoad({ state, stage })) - inside];
}
