import { ROAD } from '../../data/tuning';
import { elfOf, isAlive } from '../fighter';
import type { System } from '.';

/** The stage is done when a player reaches the end of the road with nothing left to fight. */
export const ending: System = ({ state, stage, emit }) => {
  if (state.outcome !== 'playing' || state.stage.cleared.length < stage.encounters.length) return;
  const there = state.players.some((_, player) => {
    const elf = elfOf(state, player);
    return !!elf && isAlive(elf) && elf.x >= stage.length - ROAD.exit;
  });
  if (!there) return;
  state.outcome = 'cleared';
  emit({ type: 'stageCleared', stage: stage.id });
};
