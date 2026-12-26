import { registry } from '../core/registry';
import { fighters } from './fighters';
import { missiles } from './missiles';
import { patches } from './patches';
import type { AttackDef, StrikeDef } from './types';
import { weapons } from './weapons';

/** Every attack of every weapon and every fighter, by id. Nothing is added here by hand. */
export const attacks = registry<AttackDef>('attack', [
  ...weapons.all.flatMap((w) => [...w.light, w.heavy, w.swapStrike]),
  ...fighters.all.flatMap((f) => f.attacks),
]);

/** What hit somebody, by the id a `hit` event gives: an attack, a thing that flew or a patch of ground. The last two have no wind-up. */
export const strikeOf = (id: string): StrikeDef & { windup?: number } => (missiles.has(id) ? missiles.get(id) : patches.has(id) ? patches.get(id) : attacks.get(id));
