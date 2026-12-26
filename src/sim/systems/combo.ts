import { playerOf } from '../fighter';
import type { System } from '.';

// PLACEHOLDER: counts players' hits, for the results. The combo that `state.combo` and its events are for comes with the elf's fight (M1).
export const combo: System = ({ state }, events) => {
  for (const event of events) {
    if (event.type !== 'hit') continue;
    const tally = state.players[playerOf(state, event.who)]?.tally;
    if (tally && event.weapon) tally.hits[event.weapon] = (tally.hits[event.weapon] ?? 0) + 1;
  }
};
