import { OAK } from '../../data/fighters/harrowroot';
import { missiles } from '../../data/missiles';
import { VIEW } from '../../data/tuning';
import { isAlive } from '../fighter';
import { isLeftAlone } from '../systems/turns';
import type { Fighter } from '../types';
import type { MindEntry, MindView } from './types';

/** For `memory.last`, by number. */
const MOVES = ['pods', 'roots', 'branch', 'stamp'] as const;
const [PODS, ROOTS, BRANCH, STAMP] = MOVES.keys();
/** What he does in each phase besides the one he is never long without: pods while he stands, for they are the way to hurt him, and his feet once he walks. */
const PHASES = [{ main: PODS, others: [ROOTS, BRANCH] }, { main: STAMP, others: [PODS, BRANCH] }];

/** Rooted, he only picks one of his moves for each turn. Once he walks he goes slowly after whoever he is after, and never far from the middle of the screen. */
export const harrowroot: MindEntry = {
  id: 'harrowroot',
  think(view) {
    const { state, me, rng } = view;
    const standing = state.fighters.filter((f) => f.team !== me.team && isAlive(f));
    if (!standing.length) return { target: null };
    const { count = 0, last = -1, since = 0 } = me.memory;
    const up = standing.filter((f) => !isLeftAlone(f));
    if (me.action.kind === 'attack') return { target: after(me, standing) };
    const target = up.length ? up[count % up.length] : standing[0];
    if (!me.turn.mine || !['idle', 'move'].includes(me.action.kind) || isLeftAlone(target)) return { target: target.id, ...walk(view, target) };

    const { main, others } = PHASES[me.phase > 1 ? 1 : 0];
    // No more pods than there are hands to send them back.
    const lying = state.missiles.filter((m) => m.by === me.id && missiles.get(m.missile).returns).length;
    const could = others.filter((move) => move !== last && (move !== PODS || lying < 2));
    const move = count === 0 || since >= (me.phase > 1 ? 1 : 2) || !could.length || (main !== last && rng.chance(0.4)) ? main : rng.pick(could);
    const side = target.x < me.x ? 'left' : 'right';
    const attack = `harrowroot.${MOVES[move]}${move === BRANCH || move === STAMP ? `-${side}` : ''}`;
    return { target: target.id, attack, face: 1, remember: { first: target.id, count: count + 1, last: move, since: move === main ? 0 : since + 1 } };
  },
};

/** The one he began on. But with two before him, the second pod is for the other. */
function after({ action, memory }: Readonly<Fighter>, standing: readonly Fighter[]): number {
  const first = standing.find((f) => f.id === memory.first) ?? standing[0];
  const second = action.kind === 'attack' && action.attack === 'harrowroot.pods' && !!action.made;
  return ((second && standing.find((f) => f.id !== first.id)) || first).id;
}

function walk({ state, me }: MindView, target: Readonly<Fighter>): { moveX?: 1 | -1; face?: 1 } {
  if (me.phase < 2) return {};
  const middle = state.stage.scroll + VIEW.width / 2;
  const to = Math.max(middle - OAK.roams, Math.min(middle + OAK.roams, target.x));
  if (Math.abs(to - me.x) < OAK.near) return {};
  return { moveX: to < me.x ? -1 : 1, face: 1 };
}
