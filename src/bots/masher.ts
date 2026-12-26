import { NO_INPUT, type Axis } from '../core/types';
import { elfOf } from '../sim';
import { aimAt, errand, foesOf } from './errands';
import type { BotEntry } from './types';

export const masher: BotEntry = {
  id: 'masher',
  about: 'Walks right, turns to whoever is nearest, and mashes light',
  play(state, player) {
    const me = elfOf(state, player);
    if (!me) return { ...NO_INPUT };
    const foes = foesOf(state).map((f) => aimAt(me, f));
    // A swing roots the elf to the spot, so with nobody to hit it only walks.
    if (!foes.length) return errand(state, player);
    const nearest = foes.reduce((a, b) => (Math.abs(b.x - me.x) < Math.abs(a.x - me.x) ? b : a));
    // Everybody else comes to be hit. A giant does not.
    if (foesOf(state).some((f) => f.parts.length) && Math.abs(nearest.z - me.z) > 8) return { ...NO_INPUT, moveZ: Math.sign(nearest.z - me.z) as Axis };
    return { ...NO_INPUT, moveX: Math.sign(nearest.x - me.x) as Axis, light: state.step % 8 < 4 };
  },
};
