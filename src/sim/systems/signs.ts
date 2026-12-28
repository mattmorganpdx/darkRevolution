import { SIGNS, VIEW } from '../../data/tuning';
import type { Lesson } from '../../data/types';
import { movesOf } from '../../data/weapons';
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

function doneBy(state: SimState, event: SimEvent): Lesson[] | undefined {
  switch (event.type) {
    case 'attackStarted': {
      const player = playerOf(state, event.who);
      const action = elfOf(state, player)?.action;
      if (action?.kind !== 'attack' || action.by === 'own') return undefined;
      const { late, dash, held } = movesOf(elfOf(state, player)!.hands!);
      const move = ({ [late]: 'finish', [dash]: 'dash', [held]: 'held' } as Record<string, Lesson>)[event.attack];
      return [action.by === 'light' ? 'light' : 'heavy', ...(move ? [move] : [])];
    }
    case 'rolled': return ['roll'];
    case 'powerCast': return ['power'];
    case 'flaskDrunk': return ['flask'];
  }
}
