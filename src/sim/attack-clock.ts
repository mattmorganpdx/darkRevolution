import { attacks } from '../data/attacks';
import type { AttackDef } from '../data/types';
import type { AttackNow, Fighter } from './types';

/** Turns steps since an attack began into a step of its `AttackDef`: a stretched wind-up only goes by more slowly. */
export function attackStep(step: number, windup: number, def: AttackDef): number {
  return step < windup ? Math.floor((step * def.windup) / windup) : step - windup + def.windup;
}

/** The attack a fighter is in the middle of. For the rules, the poses and the debug overlay alike. */
export function attackOf(fighter: Pick<Fighter, 'action'>): AttackNow | null {
  const { action } = fighter;
  if (action.kind !== 'attack') return null;
  const def = attacks.get(action.attack);
  return { def, at: attackStep(action.step, action.windup, def) };
}
