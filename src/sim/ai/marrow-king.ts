import { KING } from '../../data/fighters/marrow-king';
import { VIEW } from '../../data/tuning';
import { isAlive } from '../fighter';
import { canBeCalled, willRise } from '../systems/piles';
import { isLeftAlone } from '../systems/turns';
import type { Fighter } from '../types';
import { quarryOf, walkTo, type Quarry } from './kit';
import type { MindEntry, MindView, Thought } from './types';

/** For `memory.last`, by number. */
const MOVES = ['king.chain', 'king.thrust', 'king.ring', 'king.knit'];

/** On his seat he pulls his reins in turn. On the floor he keeps close to whoever stands nearest, and seldom does the same twice running. */
export const marrowKing: MindEntry = {
  id: 'marrow-king',
  think(view) {
    const { state, me } = view;
    // One who is down is no quarry while another stands.
    const others = state.fighters.filter((f) => f.team === me.team || !isAlive(f) || !isLeftAlone(f));
    const quarry = quarryOf(others.some((f) => f.team !== me.team && isAlive(f)) ? { ...view, state: { ...state, fighters: others } } : view);
    if (!quarry) return { target: null };
    return { target: quarry.target.id, ...(me.warded ? pulls(view, quarry) : fights(view, quarry)) };
  },
};

/** How many more Blackbones he may have about him. One that is about to get up again is one of them. */
function room({ state, me }: MindView): number {
  const guard = state.fighters.filter((f) => f.team === me.team && f.id !== me.id && f.mind && (isAlive(f) || willRise(f))).length;
  return KING.guard + state.players.filter((p) => p.joined).length - 1 - guard;
}

/** The next of the reins he still has. */
function pulls(view: MindView, { target }: Quarry): Thought {
  const { state, me, rng } = view;
  if (!me.turn.mine) return {};
  const { length } = KING.pulls;
  for (let i = 0; i < length; i++) {
    const next = ((me.memory.next ?? 0) + i) % length;
    const { rein, attacks } = KING.pulls[next];
    if (!me.parts.find((p) => p.id === rein)?.there) continue;
    const free = room(view);
    if (rein === 'rein-bones' && free < 1) continue;
    // 0 is left. By turns, so that whoever is after the rein on that side has it to themselves every other time.
    const side = me.memory.side === undefined ? Number(target.x >= state.stage.scroll + VIEW.width / 2) : 1 - me.memory.side;
    const both = rein === 'rein-fire' && rng.chance(KING.sides);
    const which = rein === 'rein-fire' ? (both ? 2 : side) : rein === 'rein-bones' ? (free > 1 && rng.chance(0.5) ? 1 : 0) : rng.int(2);
    return { attack: attacks[which], remember: { next: next + 1, ...(rein === 'rein-fire' && !both ? { side } : {}) } };
  }
  return {};
}

/** Where he will walk to: not into the fire once the heart burns. */
function keepIn({ state: { stage }, me }: MindView, x: number): number {
  if (me.phase < 3) return x;
  const { keeps } = KING.heart;
  return Math.max(stage.scroll + keeps, Math.min(stage.scroll + VIEW.width - keeps, x));
}

function fights(view: MindView, { target, far, off, side }: Quarry): Thought {
  const { state, me, rng } = view;
  const { chain, chainAim, thrust, ring, rings, knits, knitAgain, near } = KING;
  const walk = walkTo(me, { x: keepIn(view, target.x - side * near), z: target.z }, side);
  if (!me.turn.mine || isLeftAlone(target)) return walk;
  const { last, at, knit = -Infinity } = me.memory;

  const lying = state.fighters.filter((f) => canBeCalled(f as Fighter)).length;
  if (lying && room(view) > 0 && state.step - knit > knitAgain && rng.chance(knits)) return { attack: MOVES[3], face: side, remember: { last: 3, at: state.step, knit: state.step } };
  const could = [
    ...(far <= chain && off <= chainAim ? [0] : []),
    ...(far >= thrust.from && far <= thrust.to && off <= thrust.aim ? [1] : []),
    ...(far <= ring && rng.chance(rings) ? [2] : []),
  ];
  const fresh = could.filter((move) => move !== last || state.step - (at ?? 0) > 600);
  if (!could.length) return walk;
  const move = rng.pick(fresh.length ? fresh : could);
  return { attack: MOVES[move], face: side, remember: { last: move, at: state.step } };
}
