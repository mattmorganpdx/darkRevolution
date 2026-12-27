import { registry } from '../../core/registry';
import type { WeaponDef } from '../types';
import { spear } from './spear';
import { sword } from './sword';
import { twinhead } from './twinhead';

export const weapons = registry<WeaponDef>('weapon', [sword, twinhead, spear]);

/** Which of the elf's attacks is which move (GDD §3.4). What begins each is in `src/sim/commands.ts`. */
export const MOVES = {
  /** Hit, and Hit again. */
  chain: ['sword.light1', 'sword.light2', 'sword.light3', 'sword.light4'],
  /** Hit, straight after a blow of the Twinhead: the chain's first cut. */
  back: 'sword.back',
  /** Big, after a cut or two, and after so many as `slamsFrom`. */
  sweep: 'twinhead.sweep',
  slam: 'twinhead.slam',
  slamsFrom: 3,
  /** Big, from standing. */
  hammer: 'twinhead.heavy',
  /** Hit, out of a roll. */
  lunge: 'spear.lunge',
  /** Hit, held and let go. */
  thrust: 'spear.thrust',
} as const;

const weaponOf = new Map(weapons.all.flatMap((w) => w.attacks.map((a) => [a.id, w] as const)));
/** The weapon an attack is made with, if it is one of the elf's. */
export const weaponFor = (attack: string): WeaponDef | undefined => weaponOf.get(attack);
