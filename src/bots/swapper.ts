import { fighting } from './fighting';
import type { BotEntry } from './types';

export const swapper: BotEntry = {
  id: 'swapper',
  about: 'Ends every light chain with a swap strike, and rolls when a blow is about to land',
  play: fighting({ rolls: true, swaps: true }),
};
