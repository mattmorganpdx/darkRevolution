import { ENDING, ROAD } from '../../data/tuning';
import { elfOf, isAlive } from '../fighter';
import type { System } from '.';

/**
 * The stage is done when every encounter is, and then: when everybody who stands has walked out, if it has an exit; a
 * moment after the last, if there was a boss in it; otherwise when a player reaches the end of the road.
 */
export const ending: System = ({ state, stage, emit }) => {
  if (state.outcome !== 'playing' || state.stage.cleared.length < stage.encounters.length) return;
  const elves = state.players.flatMap((_, player) => elfOf(state, player) ?? []).filter(isAlive);
  const { exit } = stage;
  const done = exit
    ? elves.length > 0 && elves.every((elf) => elf.x >= exit.x)
    : stage.encounters.at(-1)?.boss ? state.stage.quiet >= ENDING && elves.length > 0 : elves.some((elf) => elf.x >= stage.length - ROAD.exit);
  if (!done) return;
  state.outcome = 'cleared';
  emit({ type: 'stageCleared', stage: stage.id });
};
