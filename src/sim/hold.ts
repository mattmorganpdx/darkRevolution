import { HOLD } from '../data/tuning';
import type { AttackDef } from '../data/types';
import type { Fit } from './types';

/** Steps the whole game holds still for a hit: what the attack says, more for the right kind of harm, more again for the blow that fells. */
export function holdOf({ hold }: Pick<AttackDef, 'hold'>, fit: Fit, fells: boolean): number {
  if (hold <= 0) return 0;
  return Math.min(HOLD.most, Math.round(hold * HOLD.fit[fit]) + (fells ? HOLD.fells : 0));
}
