import { fighting } from './fighting';
import type { BotEntry } from './types';

export const learner: BotEntry = {
  id: 'learner',
  about: 'As the swapper, but does not see every fourth attack coming: a grown-up on a first try',
  play: fighting({ rolls: true, swaps: true, misses: 0.25 }),
};
