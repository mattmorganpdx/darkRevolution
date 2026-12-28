import { FOCUS } from '../../data/classes/ranger';
import { weaponFor } from '../../data/weapons';
import { elfOf } from '../fighter';
import type { MeterRule } from './types';

/** The Ranger's: hits from far off (a pod sent back is one), dash blows and held ones. Any other gives less. Some comes by itself in a fight, and a hit taken takes some away. */
export const focus: MeterRule = {
  id: 'focus',
  landed({ state }, player, hit, worth) {
    const set = weaponFor(hit.attack)?.hit;
    const keen = set?.dash === hit.attack || set?.held === hit.attack || Math.abs(hit.at.x - elfOf(state, player)!.x) >= FOCUS.far;
    return worth * (keen ? FOCUS.keen : FOCUS.near);
  },
  // While there is a fight he waits for his moment.
  step: ({ state }) => (state.stage.encounter ? FOCUS.steady : 0),
  taken: () => -FOCUS.loses,
};
