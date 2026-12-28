import { fighting } from './fighting';
import type { BotEntry } from './types';

export const careful: BotEntry = {
  id: 'careful',
  about: 'Rolls when a blow is about to land, and keeps Big for whoever staggers. Never hits out of a roll nor holds Hit. Always leads a rider to a stone, and then steps off the line too late one time in three',
  play: fighting({ rolls: true, big: 'staggers', baits: { tries: 1, late: 0.35, sloppy: 3 } }),
};
