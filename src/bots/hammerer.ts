import { NO_INPUT } from '../core/types';
import { errand, foesOf } from './errands';
import { masher } from './masher';
import type { BotEntry } from './types';

export const hammerer: BotEntry = {
  id: 'hammerer',
  about: 'As the masher, but mashes Big, and Hit only when there is no stamina for it',
  play(state, player, seed) {
    if (!foesOf(state).length) return errand(state, player);
    const { light, ...out } = masher.play(state, player, seed);
    const winded = (state.fighters.find((f) => f.id === state.players[player].fighter)?.stamina ?? 0) <= 0;
    return { ...NO_INPUT, ...out, light: light && winded, heavy: light && !winded };
  },
};
