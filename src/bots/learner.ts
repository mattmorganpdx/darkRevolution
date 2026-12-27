import { fighting } from './fighting';
import type { BotEntry } from './types';

export const learner: BotEntry = {
  id: 'learner',
  about: 'As the swapper, but does not see every fourth attack coming, and leads a rider into a stone two times in three: a grown-up on a first try',
  play: fighting({ rolls: true, swaps: true, misses: 0.25, baits: { tries: 0.65, late: 0.35, sloppy: 6 } }),
};
