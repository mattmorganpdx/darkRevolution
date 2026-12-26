import { elfOf } from '../sim';
import { errand, foesOf } from './errands';
import { masher } from './masher';
import type { BotEntry } from './types';

export const hammerer: BotEntry = {
  id: 'hammerer',
  about: 'As the masher, but with the hammer side of the Twinhead',
  play(state, player) {
    if (!foesOf(state).length) return errand(state, player);
    const { light, ...out } = masher.play(state, player);
    const swap = elfOf(state, player)?.weapon !== 'twinhead' && state.step % 8 < 4;
    return { ...out, light: false, heavy: light && !swap, swap };
  },
};
