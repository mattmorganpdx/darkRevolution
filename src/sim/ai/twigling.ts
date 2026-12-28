import { attacks } from '../../data/attacks';
import { TURNS } from '../../data/crowd';
import { TWIGLING } from '../../data/fighters/twigling';
import { holdPlace, quarryOf, walkTo } from './kit';
import type { MindEntry } from './types';

const { leap, aim, stands } = TWIGLING;
/** Steps of a turn it gives to finding room to leap. After that it leaps from where it is. */
const TRIES = 40;

/** Keeps out of reach, one of many. In its turn it lines up and leaps, but not on somebody who is held already by as many as may. */
export const twigling: MindEntry = {
  id: 'twigling',
  think(view) {
    const { state, me, difficulty } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    const { most, mildMost } = attacks.get('twigling.leap').clings!;
    const held = state.fighters.filter((f) => f.action.kind === 'cling' && f.action.to === target.id).length;
    if (!me.turn.mine || held >= (difficulty.mild ? mildMost : most)) return { target: target.id, ...holdPlace(view, quarry) };
    const near = far < leap.from && me.turn.left < TURNS.patience - TRIES;
    if (off <= aim && far <= leap.to && (far >= leap.from || near)) return { target: target.id, attack: 'twigling.leap', face: side };
    return { target: target.id, ...walkTo(me, { x: far >= leap.from && far <= leap.to ? me.x : target.x - side * stands, z: target.z }, side) };
  },
};
