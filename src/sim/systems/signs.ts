import type { Button } from '../../core/types';
import { SIGNS, VIEW } from '../../data/tuning';
import { elfOf, playerOf } from '../fighter';
import type { SimEvent, SimState } from '../types';
import type { System } from '.';

/** Signs go by doing: one that is in sight has done its work once somebody does what it says. */
export const signs: System = ({ state, stage }, events) => {
  const { heeded, scroll } = state.stage;
  if (!heeded.includes(null)) return;
  const done = new Set(events.flatMap((e) => doneBy(state, e) ?? []));
  const walks = state.players.some((_, player) => {
    const action = elfOf(state, player)?.action;
    return action?.kind === 'move' && action.step >= SIGNS.walked;
  });
  stage.signs.forEach(({ x, action }, i) => {
    if (heeded[i] !== null || !action || x > scroll + VIEW.width) return;
    if (action === 'move' ? walks : done.has(action)) heeded[i] = state.step;
  });
};

function doneBy(state: SimState, event: SimEvent): Button[] | undefined {
  switch (event.type) {
    case 'attackStarted': {
      const player = playerOf(state, event.who);
      const action = elfOf(state, player)?.action;
      return action?.kind === 'attack' && (action.by === 'light' || action.by === 'heavy') ? [action.by] : undefined;
    }
    case 'rolled': return ['roll'];
    case 'swapped': case 'swapStrike': return ['swap', 'swapBack'];
    case 'powerCast': return ['power'];
    case 'flaskDrunk': return ['flask'];
  }
}
