import { PIKEMAN } from '../../data/fighters/pikeman';
import type { Side } from '../types';
import { holdPlace, quarryOf, walkTo } from './kit';
import type { MindEntry } from './types';

/**
 * Comes to a pike's length in front of its target, lowers the pike and walks it down the road. Shoves off whoever is past
 * the point, and after each time he has lowered it he comes in to do that, so nobody can wait him out behind a stone
 * (`memory.closes`). Slow to see that somebody has gone round behind: `memory.sees` is the step at which it will turn.
 */
export const pikeman: MindEntry = {
  id: 'pikeman',
  think(view) {
    const { me, state } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    // Asked all through an attack too: how it goes on is settled as it begins.
    if (me.action.kind === 'attack') return { target: target.id, remember: { sees: 0 } };
    const { lowers, stands, shoves, aim, turns } = PIKEMAN;

    // Counted only once it is free to turn, so that there is always time to strike it from behind.
    const free = me.action.kind === 'idle' || me.action.kind === 'move';
    const behind = side !== me.facing;
    const sees = !behind ? 0 : free ? me.memory.sees || state.step + turns : 0;
    const remember = { sees };
    if (behind && (!free || state.step < sees)) return { target: target.id, moveX: 0, moveZ: 0, face: me.facing as Side, remember };

    if (!me.turn.mine) return { target: target.id, ...holdPlace(view, quarry), remember };
    const comes = !!me.memory.closes || far < lowers.from;
    if (off <= aim && far <= shoves) return { target: target.id, attack: 'pikeman.shove', face: side, remember: { sees, closes: 0 } };
    if (off <= aim && !comes && far <= lowers.to) return { target: target.id, attack: 'pikeman.level', face: side, remember: { sees, closes: 1 } };
    const x = comes ? target.x : target.x - side * stands;
    return { target: target.id, ...walkTo(me, { x, z: target.z }, side), remember };
  },
};
