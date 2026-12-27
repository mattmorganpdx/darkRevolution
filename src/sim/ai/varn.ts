import { VARN } from '../../data/fighters/varn';
import { fighters } from '../../data/fighters';
import { isAlive } from '../fighter';
import { isLeftAlone, threatens } from '../systems/turns';
import { quarryOf, walkTo } from './kit';
import type { MindEntry } from './types';

const { thrust, sweep, hop, near, breath } = VARN;
/** For `memory.last`, by number. */
const MOVES = ['varn.thrust', 'varn.sweep', 'varn.hop'];

/** On foot. In the saddle, and when he gets up into it, is no choice of his: `../systems/riding.ts`. */
export const varn: MindEntry = {
  id: 'varn',
  think(view) {
    const { state, me, rng } = view;
    const others = state.fighters.filter((f) => f.team === me.team || !isAlive(f) || !isLeftAlone(f));
    const quarry = quarryOf(others.some((f) => f.team !== me.team && isAlive(f)) ? { ...view, state: { ...state, fighters: others } } : view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    if (me.rides !== null) return { target: target.id };
    const walk = { target: target.id, ...walkTo(me, { x: target.x - side * near, z: target.z }, side) };
    // Where enemies attack one at a time, so do he and his horse, and he does one thing at a time until he is angry.
    const hard = view.difficulty.attackers > 1;
    const horse = state.fighters.find((f) => f.def === fighters.get(me.def).rides);
    if (!hard && horse && threatens(horse)) return { target: target.id, moveX: 0, moveZ: 0, face: side };
    if (!hard && state.step - (me.memory.at ?? 0) < breath) return walk;
    if (!me.turn.mine || isLeftAlone(target)) return walk;

    const could = [
      ...(far >= thrust.from && far <= thrust.to && off <= thrust.aim ? [0] : []),
      ...(far <= sweep.to && off <= sweep.aim ? [1] : []),
      ...(far <= hop && off <= sweep.aim ? [2] : []),
    ];
    const fresh = could.filter((move) => move !== me.memory.last);
    if (!could.length) return walk;
    const move = rng.pick(fresh.length ? fresh : could);
    return { target: target.id, attack: MOVES[move] + (move !== 1 && (hard || me.phase > 1) ? 's' : ''), face: side, remember: { last: move, at: state.step } };
  },
};
