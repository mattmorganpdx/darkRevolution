import { attacks } from '../data/attacks';
import { patches } from '../data/patches';
import { hurtBox } from './boxes';
import { isUnder, livesNow } from './patches';
import type { Fighter, World } from './types';

/** However much holds on to somebody, they are never brought to a stand. */
const LEAST = 0.35;

/** What is left of somebody's walking speed: less in thorns (`PatchDef.slows`), and less for each that holds on to them (`ClingDef.slows`). */
export function dragOn({ state }: Pick<World, 'state'>, f: Fighter): number {
  let left = 1;
  for (const p of state.patches) {
    const { slows, harms } = patches.get(p.patch);
    if (slows === undefined || !livesNow(p) || (harms !== 'both' && (harms === 'players') !== (f.team === 'elves'))) continue;
    if (isUnder(p, hurtBox(f))) left = Math.min(left, slows);
  }
  for (const { action } of state.fighters) if (action.kind === 'cling' && action.to === f.id) left *= attacks.get(action.attack).clings!.slows;
  return Math.max(LEAST, left);
}
