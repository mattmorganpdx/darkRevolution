// A class's meter and its two spells (GDD §11.3).
import { classes } from '../data/classes';
import { FALLS, SPELLS } from '../data/tuning';
import type { SpellDef } from '../data/types';
import { elfOf, isAlive } from './fighter';
import { powers } from './powers';
import type { SimState } from './types';

/** Puts so much into a player's meter, or takes it out. Nothing for whoever is no player. */
export function fill(state: SimState, player: number, by = 0): void {
  const slot = state.players[player];
  if (slot && by) slot.meter = Math.max(0, Math.min(classes.get(slot.cls).meter.full, slot.meter + by));
}

/** Whether a player stands so near a fallen friend that Power, held, raises them. */
export function besideFallen(state: SimState, player: number): boolean {
  const elf = elfOf(state, player);
  return !!elf && isAlive(elf) && state.players.some((slot, other) => {
    const them = other === player || !slot.fallen ? undefined : elfOf(state, other);
    return !!them && Math.abs(elf.x - them.x) <= FALLS.near.x && Math.abs(elf.z - them.z) <= FALLS.near.z;
  });
}

/** What Power would cast now, and what of the meter it costs; or null. For the rule, the HUD and the bots. The lesser is not wasted where it would do nothing, nor cast by somebody who holds Power for a friend. */
export function spellOf(state: SimState, player: number): { is: 'lesser' | 'great'; spell: SpellDef; costs: number } | null {
  const slot = state.players[player];
  const elf = elfOf(state, player);
  if (!slot || !elf) return null;
  const { meter: { full }, spells } = classes.get(slot.cls);
  if (slot.meter >= full) return { is: 'great', spell: spells.great, costs: full };
  const costs = full * SPELLS.lesser;
  if (slot.meter < costs || besideFallen(state, player) || powers.get(spells.lesser.id).helps?.(state, elf) === false) return null;
  return { is: 'lesser', spell: spells.lesser, costs };
}
