import { registry } from '../core/registry';
import { fighters } from './fighters';
import type { AttackDef } from './types';
import { weapons } from './weapons';

/** Every attack of every weapon and every fighter, by id. Nothing is added here by hand. */
export const attacks = registry<AttackDef>('attack', [
  ...weapons.all.flatMap((w) => [...w.light, w.heavy, w.swapStrike]),
  ...fighters.all.flatMap((f) => f.attacks),
]);
