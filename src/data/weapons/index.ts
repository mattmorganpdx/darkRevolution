import { registry } from '../../core/registry';
import type { Hands, WeaponDef } from '../types';
import { chainstar } from './chainstar';
import { fangs } from './fangs';
import { reaper } from './reaper';
import { spear } from './spear';
import { sword } from './sword';
import { twinhead } from './twinhead';

export const weapons = registry<WeaponDef>('weapon', [sword, twinhead, spear, fangs, reaper, chainstar]);

/** What is in whose hands before anybody has been to the rack. */
export const FIRST_HANDS: Readonly<Hands> = { hit: sword.id, big: twinhead.id };

/** After so many hits Big is the late finisher (GDD §3.4), or after the last of a chain that is shorter. */
export const LATE = 3;
export const lateFrom = (weapon: WeaponDef): number => Math.min(LATE, weapon.hit.chain.length);

/** Every move of a pair, by what it is (GDD §11.1). What begins each is in `src/sim/commands.ts`. */
export function movesOf(hands: Readonly<Hands>) {
  const [first, second] = [weapons.get(hands.hit), weapons.get(hands.big)];
  return { ...first.hit, back: first.hit.back ?? first.hit.chain[0], ...second.big, lateFrom: lateFrom(first) };
}

const weaponOf = new Map(weapons.all.flatMap((w) => w.attacks.map((a) => [a.id, w] as const)));
/** The weapon an attack is made with, if it is one of the elf's. */
export const weaponFor = (attack: string): WeaponDef | undefined => weaponOf.get(attack);

/** All that somebody can put in his hands who has found these. */
export const armoury = (found: readonly string[] = []): string[] => weapons.all.filter((w) => !w.hidden || found.includes(w.id)).map((w) => w.id);

/** The pair, if it is one that he can carry; or else the first. */
export function handsFrom(hands: Partial<Hands> | null | undefined, found?: readonly string[]): Hands {
  const has = armoury(found);
  const { hit = '', big = '' } = hands ?? {};
  return hit !== big && has.includes(hit) && has.includes(big) ? { hit, big } : { ...FIRST_HANDS };
}

/** The pair with a weapon put in one of the hands. If the other holds it, they change over. */
export const putIn = (hands: Hands, hand: keyof Hands, weapon: string): Hands => {
  const other = hand === 'hit' ? 'big' : 'hit';
  return { ...hands, [hand]: weapon, ...(hands[other] === weapon ? { [other]: hands[hand] } : {}) };
};

/** From `spear,twinhead`, as scripts and the address write it: the Hit hand first. */
export function readHands(text: string | null | undefined): Hands | undefined {
  if (!text) return undefined;
  const [hit, big] = text.split(',').map((id) => weapons.get(id).id);
  if (!big || hit === big) throw new Error(`"${text}" is not two weapons`);
  return { hit, big };
}
