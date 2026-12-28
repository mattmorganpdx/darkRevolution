// The way through the whole game: which stage comes next, what a fallen boss leaves, and the wheel. Pure: `game.ts` keeps
// the one that is being played, and saves it.
import type { Journey, Traveller } from './core/types';
import { giftFrom, gifts, type Gifts } from './data/gifts';
import type { GiftDef, Hands, StageDef } from './data/types';
import { ROAD_OF_STAGES } from './data/stages';
import { armoury } from './data/weapons';

/** Somebody who sets out, with what they begin with. */
export const traveller = (name: string, cls: string, { gifts: held = {}, hands = null, tempers = {} }: { gifts?: Gifts; hands?: Hands | null; tempers?: Record<string, number> } = {}): Traveller => ({ name, cls, hands: hands && { ...hands }, tempers: { ...tempers }, gifts: structuredClone(held), given: [], owed: [] });

export const newJourney = (difficulty: string, players: Traveller[], revolution = 1): Journey => ({ revolution, difficulty, sparks: 0, finished: [], players, together: players.length > 1 });

/** The stages the game offers, in order. With `all`, those too that say they are `unfinished`. */
export const offered = (all = false, road: readonly StageDef[] = ROAD_OF_STAGES): StageDef[] => road.filter((s) => all || !s.unfinished);

/** The stage to go on to; `wheel` once all of them are finished; or null if the rest are not made yet. */
export function nextOf({ finished }: Journey, all = false, road: readonly StageDef[] = ROAD_OF_STAGES): string | 'wheel' | null {
  const open = offered(all, road);
  // One in between that is not made yet is stepped over: it is the last that turns the wheel.
  return open.find((s) => !finished.includes(s.id))?.id ?? (open.at(-1) === road.at(-1) ? 'wheel' : null);
}

/** The stages that can be chosen from the list: as far as the one after the last that is finished in this Revolution. One that has come into the road since, behind that, is among them. */
export function reachedOf({ finished }: Journey, all = false, road: readonly StageDef[] = ROAD_OF_STAGES): string[] {
  const ids = offered(all, road).map((s) => s.id);
  return ids.slice(0, ids.findLastIndex((id) => finished.includes(id)) + 2);
}

/** Weapons that can still take a gift, of all that are his: those `found` too. */
export const takers = (who: Traveller, gift: string, found?: readonly string[]): string[] => armoury(found).filter((weapon) => !who.gifts[weapon]?.includes(gift));

/** Finishes a stage, and with it whatever its boss leaves. */
export function finish(journey: Journey, stage: StageDef, present: readonly number[], found?: readonly string[]): void {
  if (!ROAD_OF_STAGES.some((s) => s.id === stage.id)) return;
  if (!journey.finished.includes(stage.id)) journey.finished.push(stage.id);
  owe(journey, stage, present, found);
}

/** Each who was there is owed what a stage's boss leaves, once a Revolution, while a weapon can take it. */
export function owe(journey: Journey, stage: StageDef, present: readonly number[], found?: readonly string[]): void {
  for (const { boss } of stage.encounters) {
    const gift = giftFrom(boss);
    if (!gift) continue;
    for (const player of present) {
      const who = journey.players[player];
      if (who && !who.given.includes(gift.id) && !who.owed.includes(gift.id) && takers(who, gift.id, found).length) who.owed.push(gift.id);
    }
  }
}

/** The gift a player has to give next. One that no longer is, or that no weapon can take, is passed over. */
export const owedTo = (who: Traveller | undefined, found?: readonly string[]): GiftDef | null => {
  const id = who?.owed.find((each) => gifts.has(each) && takers(who, each, found).length);
  return id === undefined ? null : gifts.get(id);
};

/** For good. */
export function give(who: Traveller, weapon: string, found?: readonly string[]): void {
  const gift = owedTo(who, found);
  if (!gift || !takers(who, gift.id, found).includes(weapon)) return;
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
  !!journey && (journey.finished.length > 0 || journey.revolution > 1 || journey.players.some((p) => p.owed.length > 0 || Object.values(p.gifts).some((held) => held.length > 0) || Object.values(p.tempers).some((times) => times > 0)));
