import { BOSS } from '../data/crowd';
import { fighters } from '../data/fighters';
import { ROAD, VIEW } from '../data/tuning';
import type { Fighter, World } from './types';

/** How far along the road a fighter may be: players and bosses stay on the screen, others may be a little off it. */
export function roadFor({ state, stage }: Pick<World, 'state' | 'stage'>, f: Fighter): [from: number, to: number] {
  const { scroll } = state.stage;
  const inside = f.team === 'elves' ? ROAD.margin : fighters.get(f.def).boss && f.action.kind !== 'enter' ? BOSS.inside : -ROAD.beyond;
  return [scroll + inside, Math.min(scroll + VIEW.width, stage.length) - inside];
}
