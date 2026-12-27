import { registry } from '../../core/registry';
import type { GiftDef } from '../types';
import { crown } from './crown';
import { toll } from './toll';

/** Gifts by weapon id: what a player's weapons hold, oldest first. */
export type Gifts = Record<string, string[]>;

export const gifts = registry<GiftDef>('gift', [toll, crown]);

/** The gift a boss leaves, if he has one yet. */
export const giftFrom = (boss: string | undefined): GiftDef | undefined => gifts.all.find((g) => g.from === boss);

/** From `sword:toll,spear:charge`, as scripts and the address write it. */
export function readGifts(text: string): Gifts {
  const out: Gifts = {};
  for (const [weapon, gift] of text.split(',').filter(Boolean).map((pair) => pair.split(':'))) (out[weapon] ??= []).push(gifts.get(gift).id);
  return out;
}
