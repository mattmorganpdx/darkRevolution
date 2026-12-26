import { ROAD, VIEW } from '../../data/tuning';
import { elfOf, isAlive } from '../fighter';
import type { System } from '.';
import { holdsRoad } from './encounters';

/** Follows the foremost player to the right, never back, never past the next encounter, and never leaving anybody behind. */
export const scroll: System = ({ state, stage }) => {
  if (state.stage.locked) return;
  const xs = state.players.flatMap((_, player) => {
    const elf = elfOf(state, player);
    return elf && isAlive(elf) ? [elf.x] : [];
  });
  if (!xs.length) return;
  const next = stage.encounters.find((e) => !state.stage.cleared.includes(e.id));
  const furthest = Math.min(Math.max(...xs) - ROAD.lead, Math.min(...xs) - ROAD.margin, stage.length - VIEW.width, next?.at ?? Infinity);
  state.stage.scroll = Math.max(state.stage.scroll, Math.min(furthest, state.stage.scroll + ROAD.glide));
  // Those who only stand there are left behind.
  state.fighters = state.fighters.filter((f) => f.team === 'elves' || holdsRoad(f) || f.x > state.stage.scroll - ROAD.beyond / 2);
};
