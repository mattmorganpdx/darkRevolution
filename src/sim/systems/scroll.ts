import { ROAD, VIEW } from '../../data/tuning';
import { elfOf, isAlive } from '../fighter';
import type { System } from '.';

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
  state.stage.scroll = Math.max(state.stage.scroll, furthest);
};
