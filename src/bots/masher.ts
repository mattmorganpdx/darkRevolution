import { NO_INPUT, type Axis } from '../core/types';
import { fighters } from '../data/fighters';
import { elfOf } from '../sim';
import { bait } from './baiting';
import { aimAt, canHurt, errand, foesOf, podBy } from './errands';
import type { BotEntry } from './types';

/** Seldom thinks of the stones, and sees the line too late as often as not. */
const BAITS = { tries: 0.15, late: 0.6, sloppy: 14 };

export const masher: BotEntry = {
  id: 'masher',
  about: 'Walks right, turns to whoever is nearest, and mashes Hit. Now and then stands before a stone',
  play(state, player, seed) {
    const me = elfOf(state, player);
    if (!me) return { ...NO_INPUT };
    const led = bait(state, player, BAITS, seed);
    if (led) return led;
    const all = foesOf(state);
    // Whatever is near is hit, whether it is somebody or something he has thrown.
    const pod = podBy(state, me);
    const foes = [...(all.some(canHurt) ? all.filter(canHurt) : pod ? [] : all).map((f) => aimAt(me, f)), ...(pod ? [pod] : [])];
    // A swing roots the elf to the spot, so with nobody to hit it only walks.
    if (!foes.length) return errand(state, player);
    const nearest = foes.reduce((a, b) => (Math.abs(b.x - me.x) < Math.abs(a.x - me.x) ? b : a));
    // Everybody else comes to be hit. A giant does not, nor one who was thrown off his horse and lies there.
    const lies = all.some((f) => fighters.get(f.def).rides && f.action.kind === 'stagger');
    const beside = (Math.abs(nearest.z - me.z) > 8 ? Math.sign(nearest.z - me.z) : 0) as Axis;
    if (lies && Math.abs(nearest.x - me.x) > 44) return { ...NO_INPUT, moveX: Math.sign(nearest.x - me.x) as Axis, moveZ: beside };
    if (beside && (lies || all.some((f) => f.parts.length))) return { ...NO_INPUT, moveZ: beside };
    return { ...NO_INPUT, moveX: Math.sign(nearest.x - me.x) as Axis, light: state.step % 8 < 4 };
  },
};
