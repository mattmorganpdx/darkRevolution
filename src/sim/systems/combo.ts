import { classes } from '../../data/classes';
import { fighters } from '../../data/fighters';
import { COMBO } from '../../data/tuning';
import { fighterOf, playerOf } from '../fighter';
import type { Fighter, SimState, World } from '../types';
import type { System } from '.';

/** What a hit gives to somebody with this many in a row. */
export const rankOf = (count: number): (typeof COMBO.ranks)[number] => COMBO.ranks.findLast((r) => count >= r.from) ?? COMBO.ranks[0];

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
      now.left = COMBO.lasts;
      now.best = Math.max(now.best, now.count);
      emit({ type: 'comboChanged', count: now.count, player });
      if (isFoe(state, event.whom)) {
        const { faith, sparks } = rankOf(now.count);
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
}
