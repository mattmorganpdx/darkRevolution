import { fighting } from './fighting';
import type { BotEntry } from './types';

export const careful: BotEntry = {
  id: 'careful',
  about: 'Rolls when a blow is about to land, and uses the heavy on whoever staggers. Never swaps. Always leads a rider to a stone, and then steps off the line too late one time in three',
  play: fighting({ rolls: true, heavies: true, baits: { tries: 1, late: 0.35, sloppy: 3 } }),
};
