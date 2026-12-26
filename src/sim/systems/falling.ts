import { at, elfOf } from '../fighter';
import type { System } from '.';

// PLACEHOLDER: a player who falls stays down until all have. Get-ups, raising, piles and dropped Sparks (GDD §3.5) come later in M1.
export const falling: System = ({ state, emit }) => {
  state.players.forEach((slot, player) => {
    const elf = elfOf(state, player);
    if (elf?.action.kind !== 'dead' || slot.fallen) return;
    slot.fallen = true;
    slot.tally.falls++;
    emit({ type: 'playerFell', player, at: at(elf) });
  });
  state.fighters = state.fighters.filter((f) => f.team === 'elves' || f.action.kind !== 'dead' || f.action.step < f.action.length);
  const elves = state.players.flatMap((_, player) => elfOf(state, player) ?? []);
  if (elves.length && elves.every((f) => f.action.kind === 'dead' && f.action.step >= f.action.length)) {
    state.outcome = 'fallen';
    emit({ type: 'allFell' });
  }
};
