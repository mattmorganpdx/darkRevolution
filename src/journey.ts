// The way through the whole game: which stage comes next, what a fallen boss leaves, and the wheel. Pure: `game.ts` keeps
// the one that is being played, and saves it.
import type { Journey, Traveller } from './core/types';
import { giftFrom, gifts, type Gifts } from './data/gifts';
import type { GiftDef, StageDef } from './data/types';
import { ROAD_OF_STAGES } from './data/stages';
import { fighters } from './data/fighters';

export const traveller = (name: string, cls: string, held: Gifts = {}): Traveller => ({ name, cls, gifts: structuredClone(held), given: [], owed: [] });

export const newJourney = (difficulty: string, players: Traveller[], revolution = 1): Journey => ({ revolution, difficulty, finished: [], players, together: players.length > 1 });

/** The stages the game offers, in order. With `all`, those too that say they are `unfinished`. */
export const offered = (all = false): StageDef[] => ROAD_OF_STAGES.filter((s) => all || !s.unfinished);

/** The stage to go on to; `wheel` once all of them are finished; or null if the rest are not made yet. */
export function nextOf({ finished }: Journey, all = false): string | 'wheel' | null {
  const open = offered(all);
  return open.find((s) => !finished.includes(s.id))?.id ?? (open.length === ROAD_OF_STAGES.length ? 'wheel' : null);
}

/** The stages that can be chosen from the list: those finished in this Revolution, and the next. */
export function reachedOf(journey: Journey, all = false): string[] {
  const next = nextOf(journey, all);
  return offered(all).map((s) => s.id).filter((id) => id === next || journey.finished.includes(id));
}

/** Weapons that can still take a gift. */
export const takers = (who: Traveller, gift: string): string[] => fighters.get('elf').weapons.filter((weapon) => !who.gifts[weapon]?.includes(gift));

/** Finishes a stage, and with it whatever its boss leaves. */
export function finish(journey: Journey, stage: StageDef, present: readonly number[]): void {
  if (!ROAD_OF_STAGES.some((s) => s.id === stage.id)) return;
  if (!journey.finished.includes(stage.id)) journey.finished.push(stage.id);
  owe(journey, stage, present);
}

/** Each who was there is owed what a stage's boss leaves, once a Revolution, while a weapon can take it. */
export function owe(journey: Journey, stage: StageDef, present: readonly number[]): void {
  for (const { boss } of stage.encounters) {
    const gift = giftFrom(boss);
    if (!gift) continue;
    for (const player of present) {
      const who = journey.players[player];
      if (who && !who.given.includes(gift.id) && !who.owed.includes(gift.id) && takers(who, gift.id).length) who.owed.push(gift.id);
    }
  }
}

/** The gift a player has to give next. One that no longer is, or that no weapon can take, is passed over. */
export const owedTo = (who: Traveller | undefined): GiftDef | null => {
  const id = who?.owed.find((each) => gifts.has(each) && takers(who, each).length);
  return id === undefined ? null : gifts.get(id);
};

/** For good. */
export function give(who: Traveller, weapon: string): void {
  const gift = owedTo(who);
  if (!gift || !takers(who, gift.id).includes(weapon)) return;
  who.owed = who.owed.filter((each) => each !== gift.id);
  who.given.push(gift.id);
  (who.gifts[weapon] ??= []).push(gift.id);
}

/** The road begins again, harder. Every gift is kept, and every boss has his to give once more. */
export function turnWheel(journey: Journey): void {
  journey.revolution++;
  journey.finished = [];
  for (const who of journey.players) who.given = [];
}

/** Whether there is anything to lose by beginning anew. */
export const hasCome = (journey: Journey | null): boolean =>
  !!journey && (journey.finished.length > 0 || journey.revolution > 1 || journey.players.some((p) => p.owed.length > 0 || Object.values(p.gifts).some((held) => held.length > 0)));
