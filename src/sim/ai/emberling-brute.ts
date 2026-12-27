import { BRUTE } from '../../data/fighters/emberling-brute';
import { holdPlace, quarryOf, walkTo } from './kit';
import type { MindEntry } from './types';

const { tail, tailAim, breath, aim, close, near } = BRUTE;
/** For `memory.breathed`: how many times running. */
const TWICE = 2;

/** Walks its target down. Near, it goes round with its tail; from farther off it breathes. Never three breaths running. */
export const emberlingBrute: MindEntry = {
  id: 'emberling-brute',
  think(view) {
    const { me, rng } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    if (!me.turn.mine) return { target: target.id, ...holdPlace(view, quarry) };

    const breathed = me.memory.breathed ?? 0;
    const breathes = { target: target.id, attack: 'emberling-brute.breath', face: side, remember: { breathed: breathed + 1 } };
    if (far <= tail && off <= tailAim) return off <= aim && breathed === 0 && rng.chance(close) ? breathes : { target: target.id, attack: 'emberling-brute.tail', face: side, remember: { breathed: 0 } };
    if (far >= breath.from && far <= breath.to && off <= aim && breathed < TWICE) return breathes;
    // In reach of its breath it lines up first, and only then comes on.
    const x = far > breath.to || breathed >= TWICE || off <= aim ? target.x - side * near : me.x;
    return { target: target.id, ...walkTo(me, { x, z: target.z }, side) };
  },
};
