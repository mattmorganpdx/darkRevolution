import { registry } from '../../core/registry';
import type { Action } from '../../sim/types';
import type { GiftDef } from '../types';
import { crown } from './crown';
import { charge } from './charge';
import { skyfire } from './skyfire';
import { toll } from './toll';

/** Gifts by weapon id: what a player's weapons hold, oldest first. */
export type Gifts = Record<string, string[]>;

export const gifts = registry<GiftDef>('gift', [toll, charge, skyfire, crown]);

/** The gift a boss leaves, if he has one yet. */
export const giftFrom = (boss: string | undefined): GiftDef | undefined => gifts.all.find((g) => g.from === boss);

/** An attack that a gift makes a lunge of, because it came out of a roll. For the picture and the sound of it. */
export const isLunge = (action: Action | undefined): boolean => action?.kind === 'attack' && !!action.rolled && !!action.gifts?.some((id) => gifts.get(id).afterRoll);

/** From `sword:toll,spear:charge`, as scripts and the address write it. */
export function readGifts(text: string): Gifts {
  const out: Gifts = {};
  for (const [weapon, gift] of text.split(',').filter(Boolean).map((pair) => pair.split(':'))) (out[weapon] ??= []).push(gifts.get(gift).id);
  return out;
}
