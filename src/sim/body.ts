import { classes } from '../data/classes';
import type { BodyChange } from '../data/types';
import { playerOf } from './fighter';
import type { Fighter, SimState } from './types';

/** What a player's class multiplies one of the elf's own numbers by (`ClassDef.body`). 1 for everybody else. */
export function bodyOf(state: SimState, f: Pick<Fighter, 'id'>, what: BodyChange): number {
  const slot = state.players[playerOf(state, f.id)];
  return (slot && classes.get(slot.cls).body?.[what]) ?? 1;
}
