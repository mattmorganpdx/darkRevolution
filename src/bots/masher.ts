import { NO_INPUT, type Axis } from '../core/types';
import { elfOf, isAlive } from '../sim';
import type { BotEntry } from './types';

// PLACEHOLDER: the stub. The playtest pass (M1) brings the careful one and the one who never swaps.
export const masher: BotEntry = {
  id: 'masher',
  about: 'Walks right, turns to whoever is nearest, and mashes light',
  play(state, player) {
    const me = elfOf(state, player);
    if (!me) return { ...NO_INPUT };
    const foes = state.fighters.filter((f) => f.team !== me.team && isAlive(f));
    // A swing roots the elf to the spot, so with nobody to hit it only walks.
    if (!foes.length) return { ...NO_INPUT, moveX: 1 };
    const nearest = foes.reduce((a, b) => (Math.abs(b.x - me.x) < Math.abs(a.x - me.x) ? b : a));
    return { ...NO_INPUT, moveX: Math.sign(nearest.x - me.x) as Axis, light: state.step % 8 < 4 };
  },
};
