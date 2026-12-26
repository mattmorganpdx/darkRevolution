import { PICKUPS, PLAYERS } from '../../data/tuning';
import { elfOf, isAlive } from '../fighter';
import type { Fighter, Pickup, PlayerSlot, SimState } from '../types';
import type { System } from '.';

/** Taken by walking over them. What a player has no use for stays on the road. */
export const pickups: System = ({ state, emit }) => {
  state.pickups = state.pickups.filter((pickup) => {
    const player = state.players.findIndex((slot, i) => {
      const elf = elfOf(state, i);
      return !!elf && isAlive(elf) && Math.abs(elf.x - pickup.x) <= PICKUPS.near.x && Math.abs(elf.z - pickup.z) <= PICKUPS.near.z && take(state, slot, elf, pickup);
    });
    if (player < 0) return true;
    emit({ type: 'pickedUp', player, kind: pickup.kind, amount: pickup.amount, at: { x: pickup.x, y: 0, z: pickup.z } });
    return false;
  });
};

function take(state: SimState, slot: PlayerSlot, elf: Fighter, { kind, amount }: Pickup): boolean {
  switch (kind) {
    case 'sparks':
      state.sparks += amount;
      return true;
    case 'flask':
      if (slot.flasks >= PLAYERS.flasks) return false;
      slot.flasks = Math.min(PLAYERS.flasks, slot.flasks + amount);
      return true;
    case 'health':
      if (elf.health >= elf.maxHealth) return false;
      elf.health = Math.min(elf.maxHealth, elf.health + amount);
      return true;
  }
}
