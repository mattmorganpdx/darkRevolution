import { fighters } from '../data/fighters';
import { FALLS, LENGTHS, PLAYERS } from '../data/tuning';
import { at, begin, elfOf } from './fighter';
import type { World } from './types';

/** Gets a fallen player up where they lie, at half health. `by` is the player who raised them. */
export function raise(world: World, player: number, by: number): void {
  if (!standUp(world, player)) return;
  world.emit({ type: 'raised', player, by, at: at(elfOf(world.state, player)!) });
}

/** The same without a word about who did it. False if they had not fallen. */
export function standUp({ state }: World, player: number): boolean {
  const slot = state.players[player];
  const elf = elfOf(state, player);
  if (!elf || !slot.fallen) return false;
  slot.fallen = false;
  slot.raising = 0;
  Object.assign(elf, { health: Math.ceil(elf.maxHealth * FALLS.health), stamina: PLAYERS.stamina, poise: fighters.get(elf.def).poise, vx: 0, vz: 0, waiting: null });
  begin(elf, { kind: 'rise', step: 0, length: LENGTHS.getUp });
  return true;
}
