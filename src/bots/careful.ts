import { fighting } from './fighting';
import type { BotEntry } from './types';

export const careful: BotEntry = {
  id: 'careful',
  about: 'Rolls when a blow is about to land, and uses the heavy on whoever staggers. Never swaps',
  play: fighting({ rolls: true, heavies: true }),
};
