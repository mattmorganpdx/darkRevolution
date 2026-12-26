import { GRUSK } from '../../data/fighters/grusk';
import { roadFor } from '../bounds';
import { isLeftAlone } from '../systems/turns';
import { stages } from '../../data/stages';
import { isAlive } from '../fighter';
import { quarryOf, walkTo } from './kit';
import type { MindEntry, MindView } from './types';

const { stamp, stamps, sweep, chop, charge, aim, sweepAim, near } = GRUSK;
/** For `memory.last`, by number. */
const MOVES = ['grusk.sweep', 'grusk.chop', 'grusk.charge', 'grusk.stamp'];

const CHARGE = MOVES.indexOf('grusk.charge');

/** Keeps close to whoever stands nearest, and when he is due picks the move that suits how far off they are. He seldom does the same twice running. */
export const grusk: MindEntry = {
  id: 'grusk',
  think(view) {
    const { state, me, rng } = view;
    // One who is down is no quarry while another stands.
    const others = state.fighters.filter((f) => f.team === me.team || !isAlive(f) || !isLeftAlone(f));
    const quarry = quarryOf(others.some((f) => f.team !== me.team && isAlive(f)) ? { ...view, state: { ...state, fighters: others } } : view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    const walk = { target: target.id, ...walkTo(me, { x: target.x - side * near, z: target.z }, side) };
    if (!me.turn.mine || isLeftAlone(target)) return walk;

    const could = [
      ...(far <= sweep && off <= sweepAim ? [0] : []),
      ...(far <= chop && far > stamp && off <= aim ? [1] : []),
      ...(far >= charge.from && (me.memory.last !== CHARGE || state.step - me.memory.at > charge.again) && off <= aim && roomFor(view, side) >= charge.road ? [CHARGE] : []),
      ...(far <= stamp && off <= stamp / 2 && rng.chance(stamps) ? [3] : []),
    ];
    const fresh = could.filter((move) => move !== me.memory.last);
    const move = could.length ? rng.pick(fresh.length ? fresh : could) : null;
    if (move === null) return far > chop ? { ...walk, moveX: 0 } : walk;
    const attack = move === 0 && me.phase > 1 ? 'grusk.sweeps' : MOVES[move];
    return { target: target.id, attack, face: side, remember: { last: move, at: state.step } };
  },
};

function roomFor({ state, me }: MindView, side: 1 | -1): number {
  const [from, to] = roadFor({ state, stage: stages.get(state.stage.id) }, me);
  return side > 0 ? to - me.x : me.x - from;
}
