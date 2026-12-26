// To see what each weapon is worth: the learner with one weapon only, and one who does nothing but swap.
import { fighting } from './fighting';
import type { BotEntry } from './types';

const only = (weapon: string, name: string): BotEntry => ({
  id: `only-${weapon}`,
  about: `As the learner, but never puts down the ${name}, and uses its heavy on whoever staggers`,
  play: fighting({ rolls: true, heavies: true, misses: 0.25, only: weapon }),
});
export const onlySword = only('sword', 'Sword');
export const onlyTwinhead = only('twinhead', 'Twinhead');
export const onlySpear = only('spear', 'Spear');

export const juggler: BotEntry = {
  id: 'juggler',
  about: 'As the learner, but swaps after every single light',
  play: fighting({ rolls: true, swaps: true, juggles: true, misses: 0.25 }),
};
