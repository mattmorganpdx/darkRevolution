import { PILES } from '../../data/crowd';
import { at, begin } from '../fighter';
import { slide } from './lasting';
import type { ActionRule } from './types';

/** A heap of bones. Any hit scatters one that would have got up. When it gets up or is gone is for `../systems/piles.ts`. */
export const pile: ActionRule<'pile'> = {
  kind: 'pile',
  open: (_, { rises, step }) => rises && step >= PILES.settles,
  free: () => false,
  step: (_, f) => slide(f),
  struck({ state, emit }, f, action) {
    begin(f, { ...action, step: PILES.settles, rises: false, length: PILES.lies });
    state.hold = Math.max(state.hold, PILES.hold);
    emit({ type: 'pileDestroyed', who: f.id, dust: false, at: at(f) });
    return true;
  },
};
