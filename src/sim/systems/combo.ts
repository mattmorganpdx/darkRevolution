import { classes } from '../../data/classes';
import { fighters } from '../../data/fighters';
import { COMBO } from '../../data/tuning';
import { fighterOf, playerOf } from '../fighter';
import { weapons } from '../../data/weapons';
import type { Fighter, PlayerSlot, SimState, World } from '../types';
import type { System } from '.';

/** Whether every weapon has hit in it. */
export const hasAll = ({ used = [] }: PlayerSlot['combo']): boolean => used.length >= weapons.all.length;
/** What a hit gives to somebody with such a combo, or with none. */
export function rankOf(combo: PlayerSlot['combo'] | undefined): (typeof COMBO.ranks)[number] {
  if (!combo) return COMBO.ranks[0];
  const count = combo.count + (hasAll(combo) ? COMBO.allThree : 0);
  return COMBO.ranks.findLast((r) => count >= r.from) ?? COMBO.ranks[0];
}

/** Counts each player's hits in a row, and gives Faith and Sparks for them. Things that leave no Sparks count, but give nothing. */
export const combo: System = (world, events) => {
  const { state, emit } = world;
  for (const { combo: now } of state.players) if (now.count > 0) now.left--;

  for (const event of events) {
    if (event.type !== 'hit') continue;
    const player = playerOf(state, event.who);
    if (player >= 0) {
      const slot = state.players[player];
      const { combo: now, tally } = slot;
      if (event.weapon) tally.hits[event.weapon] = (tally.hits[event.weapon] ?? 0) + 1;
      now.count++;
      if (event.weapon && !now.used?.includes(event.weapon)) now.used = [...(now.used ?? []), event.weapon];
      now.left = COMBO.lasts;
      now.best = Math.max(now.best, now.count);
      emit({ type: 'comboChanged', count: now.count, player });
      if (isFoe(state, event.whom)) {
        const { faith, sparks } = rankOf(now);
        slot.faith = Math.min(classes.get(slot.cls).meter.full, slot.faith + faith);
        if (pays(state, fighterOf(state, event.whom)!)) state.sparks += sparks;
      }
    }
  }
  // Being hit ends it, even in the step of a hit of one's own.
  const hit = new Set(events.flatMap((e) => (e.type === 'hit' ? [playerOf(state, e.whom)] : [])));
  state.players.forEach(({ combo: now }, player) => {
    if (now.count > 0 && (now.left <= 0 || hit.has(player))) end(world, player);
  });
};

const isFoe = (state: SimState, id: number): boolean => fighters.get(fighterOf(state, id)?.def ?? 'dummy').sparks > 0;
/** One that has left its Sparks before, and came back after a fall, has none left to give. */
export const pays = ({ stage }: SimState, f: Fighter): boolean => !f.spawn || !stage.paid.includes(f.spawn);

function end({ state, emit }: World, player: number): void {
  const { combo: now } = state.players[player];
  emit({ type: 'comboEnded', count: now.count, player });
  now.count = now.left = 0;
  now.used = [];
}
