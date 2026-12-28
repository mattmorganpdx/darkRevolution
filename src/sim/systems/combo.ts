import { strikeOf } from '../../data/attacks';
import { classes } from '../../data/classes';
import { fighters } from '../../data/fighters';
import { COMBO } from '../../data/tuning';
import { elfOf, fighterOf, playerOf } from '../fighter';
import { meters } from '../meters';
import { fill } from '../spells';
import type { Fighter, PlayerSlot, SimState, World } from '../types';
import type { System } from '.';

/** Whether both hands have hit in it. */
export function usesBoth(state: SimState, player: number): boolean {
  const { used = [] } = state.players[player].combo;
  const hands = elfOf(state, player)?.hands;
  return !!hands && used.includes(hands.hit) && used.includes(hands.big);
}
/** What a hit gives to somebody with such a combo, or with none. */
export function rankOf(state: SimState, player: number): (typeof COMBO.ranks)[number] {
  if (player < 0) return COMBO.ranks[0];
  const count = state.players[player].combo.count + (usesBoth(state, player) ? COMBO.bothHands : 0);
  return COMBO.ranks.findLast((r) => count >= r.from) ?? COMBO.ranks[0];
}

/** Counts each player's hits in a row, and fills their meters and gives Sparks for them. Things that leave no Sparks count, but give nothing. */
export const combo: System = (world, events) => {
  const { state, emit } = world;
  for (const { combo: now } of state.players) if (now.count > 0) now.left--;

  for (const event of events) {
    if (event.type !== 'hit') continue;
    const player = event.who === event.whom ? -1 : playerOf(state, event.who);
    if (player >= 0) {
      const slot = state.players[player];
      const { combo: now, tally } = slot;
      if (strikeOf(event.attack).spell) {
        if (now.count > 0) now.left = COMBO.lasts;
        continue;
      }
      if (event.weapon) tally.hits[event.weapon] = (tally.hits[event.weapon] ?? 0) + 1;
      now.count++;
      if (event.weapon && !now.used?.includes(event.weapon)) now.used = [...(now.used ?? []), event.weapon];
      now.left = COMBO.lasts;
      now.best = Math.max(now.best, now.count);
      emit({ type: 'comboChanged', count: now.count, player });
      if (isFoe(state, event.whom)) {
        const { meter, sparks } = rankOf(state, player);
        fill(state, player, ruleOf(slot).landed(world, player, event, meter));
        if (pays(state, fighterOf(state, event.whom)!)) state.sparks += sparks;
      }
    }
  }
  for (const event of events) {
    const player = event.type === 'hit' && event.who !== event.whom ? playerOf(state, event.whom) : -1;
    if (event.type === 'hit' && player >= 0) fill(state, player, ruleOf(state.players[player]).taken?.(world, player, event));
  }
  state.players.forEach((slot, player) => slot.joined && fill(state, player, ruleOf(slot).step?.(world, player)));
  // Being hit ends it, even in the step of a hit of one's own. One's own fire does not.
  const hit = new Set(events.flatMap((e) => (e.type === 'hit' && e.who !== e.whom ? [playerOf(state, e.whom)] : [])));
  state.players.forEach(({ combo: now }, player) => {
    if (now.count > 0 && (now.left <= 0 || hit.has(player))) end(world, player);
  });
};

const ruleOf = (slot: PlayerSlot) => meters.get(classes.get(slot.cls).meter.rule);
const isFoe = (state: SimState, id: number): boolean => fighters.get(fighterOf(state, id)?.def ?? 'dummy').sparks > 0;
/** One that has left its Sparks before, and came back after a fall, has none left to give. */
export const pays = ({ stage }: SimState, f: Fighter): boolean => !f.spawn || !stage.paid.includes(f.spawn);

function end({ state, emit }: World, player: number): void {
  const { combo: now } = state.players[player];
  emit({ type: 'comboEnded', count: now.count, player });
  now.count = now.left = 0;
  now.used = [];
}
