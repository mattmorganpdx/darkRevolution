import { LENGTHS } from '../data/tuning';
import { at, begin, elfOf } from './fighter';
import type { World } from './types';

/** Gets a fallen player up where they lie, at half health. `by` is the player who raised them. */
export function raise({ state, emit }: World, player: number, by: number): void {
  const slot = state.players[player];
  const elf = elfOf(state, player);
  if (!elf || !slot.fallen) return;
  slot.fallen = false;
  slot.raising = 0;
  elf.health = Math.ceil(elf.maxHealth / 2);
  begin(elf, { kind: 'rise', step: 0, length: LENGTHS.rise });
  emit({ type: 'raised', player, by, at: at(elf) });
}
