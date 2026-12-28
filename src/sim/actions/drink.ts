import { SHARED_FLASK } from '../../data/classes/cleric';
import { classes } from '../../data/classes';
import { FLASK } from '../../data/tuning';
import { bodyOf } from '../body';
import { at, elfOf, heal, idle, isAlive, playerOf } from '../fighter';
import type { Fighter, SimState } from '../types';
import { slide } from './lasting';
import type { ActionRule } from './types';

/** Whom a player's Dewflask does good, and how much: the player, and for one with the Cleric's knack whoever is near. */
export function drinkers(state: SimState, player: number): Array<{ elf: Fighter; share: number }> {
  const me = elfOf(state, player);
  if (!me) return [];
  const shares = classes.get(state.players[player].cls).knack.id === 'shared-flask';
  const near = state.players.flatMap((_, other) => {
    const elf = other === player ? undefined : elfOf(state, other);
    return shares && elf && isAlive(elf) && Math.hypot(elf.x - me.x, elf.z - me.z) <= SHARED_FLASK.near ? [{ elf, share: SHARED_FLASK.heals }] : [];
  });
  return [{ elf: me, share: FLASK.heals * bodyOf(state, me, 'flask') }, ...near];
}

/** Stands still, and can be hit. The flask is spent when it does its work. */
export const drink: ActionRule<'drink'> = {
  kind: 'drink',
  open: () => true,
  free: () => false,
  step({ state, emit }, f, { step, length }) {
    slide(f);
    const player = playerOf(state, f.id);
    if (step === FLASK.at && player >= 0) {
      state.players[player].flasks--;
      for (const { elf, share } of drinkers(state, player)) heal(elf, share);
      emit({ type: 'flaskDrunk', player, at: at(f) });
    }
    if (step >= length) idle(f);
  },
};
