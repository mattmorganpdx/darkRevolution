import { registry } from '../../core/registry';
import type { Action } from '../../sim/types';
import type { GiftDef } from '../types';
import { weaponFor } from '../weapons';
import { crown } from './crown';
import { charge } from './charge';
import { skyfire } from './skyfire';
import { toll } from './toll';

/** Gifts by weapon id: what a player's weapons hold, oldest first. */
export type Gifts = Record<string, string[]>;

export const gifts = registry<GiftDef>('gift', [toll, charge, skyfire, crown]);

/** The gift a boss leaves, if he has one yet. */
export const giftFrom = (boss: string | undefined): GiftDef | undefined => gifts.all.find((g) => g.from === boss);

/** How far the gifts of a weapon carry the elf into the blow he has begun, beside its own moves. */
export const carriedBy = (action: Action | undefined): number =>
  action?.kind !== 'attack' ? 0 : (action.gifts ?? []).reduce((sum, id) => {
    const weapon = weaponFor(action.attack);
    const { every, heavy } = gifts.get(id).on?.[weapon?.id ?? ''] ?? gifts.get(id);
    return sum + (every?.carries ?? 0) + (weapon?.great.includes(action.attack) ? (heavy?.carries ?? 0) : 0);
  }, 0);
/** Enough of it to be seen and heard as a charge. */
export const isCharge = (action: Action | undefined): boolean => carriedBy(action) >= 30;

/** From `sword:toll,spear:charge`, as scripts and the address write it. */
export function readGifts(text: string): Gifts {
  const out: Gifts = {};
  for (const [weapon, gift] of text.split(',').filter(Boolean).map((pair) => pair.split(':'))) (out[weapon] ??= []).push(gifts.get(gift).id);
  return out;
}
