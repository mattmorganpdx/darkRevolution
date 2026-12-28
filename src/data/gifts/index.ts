import { registry } from '../../core/registry';
import type { Action } from '../../sim/types';
import type { GiftChange, GiftDef } from '../types';
import { weaponFor } from '../weapons';
import { crown } from './crown';
import { charge } from './charge';
import { root } from './root';
import { skyfire } from './skyfire';
import { toll } from './toll';

/** Gifts by weapon id: what a player's weapons hold, oldest first. */
export type Gifts = Record<string, string[]>;

export const gifts = registry<GiftDef>('gift', [toll, charge, skyfire, crown, root]);

/** The gift a boss leaves, if he has one yet. */
export const giftFrom = (boss: string | undefined): GiftDef | undefined => gifts.all.find((g) => g.from === boss);

/** What a gift changes in an attack, one after another: whichever weapon of the elf's it is of. */
export function changesOf(gift: string, attack: string): GiftChange[] {
  const weapon = weaponFor(attack);
  const def = gifts.get(gift);
  const { every, links = every, heavy } = def.on?.[weapon?.id ?? ''] ?? def;
  const isLink = !!weapon && weapon.hit.chain.slice(0, -1).includes(attack);
  return [isLink ? links : every, weapon?.great.includes(attack) ? heavy : undefined].filter((change) => change !== undefined);
}

/** How far the gifts of a weapon carry the elf into the blow he has begun, beside its own moves. */
export const carriedBy = (action: Action | undefined): number =>
  action?.kind !== 'attack' ? 0 : (action.gifts ?? []).flatMap((id) => changesOf(id, action.attack)).reduce((sum, { carries = 0 }) => sum + carries, 0);
/** Enough of it to be seen and heard as a charge. */
export const isCharge = (action: Action | undefined): boolean => carriedBy(action) >= 30;

/** From `sword:toll,spear:charge`, as scripts and the address write it. */
export function readGifts(text: string): Gifts {
  const out: Gifts = {};
  for (const [weapon, gift] of text.split(',').filter(Boolean).map((pair) => pair.split(':'))) (out[weapon] ??= []).push(gifts.get(gift).id);
  return out;
}
