import { BOSS } from '../data/crowd';
import { fighters } from '../data/fighters';
import { ROAD, VIEW } from '../data/tuning';
import type { Fighter, World } from './types';

/** How far along the road a fighter may be: players and bosses stay on the screen, others may be a little off it. */
export function roadFor({ state, stage }: Pick<World, 'state' | 'stage'>, f: Fighter): [from: number, to: number] {
  const { scroll } = state.stage;
  const { boss, mount } = fighters.get(f.def);
  if (f.rides !== null) return [-Infinity, Infinity];
  const inside = f.team === 'elves' ? ROAD.margin : boss && f.action.kind !== 'enter' ? BOSS.inside : -(mount?.beyond ?? ROAD.beyond);
  return [scroll + inside, Math.min(scroll + VIEW.width, stage.length) - inside];
}
