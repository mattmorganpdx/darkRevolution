import { isAlive } from '../fighter';
import { isLeftAlone } from '../systems/turns';
import type { MindEntry } from './types';

/** For `memory.last`, by number. */
const MOVES = ['stamp', 'sweep', 'chase', 'rows', 'line'] as const;

/** Stands where he is, and picks one of his moves for each turn: never the same twice running, and a stamp whenever he has not for two. It is the stamp that brings his foot to them. */
export const skarn: MindEntry = {
  id: 'skarn',
  think({ state, me, rng }) {
    const standing = state.fighters.filter((f) => f.team !== me.team && isAlive(f));
    if (!standing.length) return { target: null };
    const { count = 0, last = -1, since = 0 } = me.memory;
    // After each of them in turn. In the middle of something, still the one he began on.
    const up = standing.filter((f) => !isLeftAlone(f));
    const before = standing.find((f) => f.id === me.target);
    const target = (me.action.kind === 'attack' && before) || (up.length ? up[count % up.length] : standing[0]);
    if (!me.turn.mine || me.action.kind !== 'idle' || isLeftAlone(target)) return { target: target.id };

    const move = count === 0 || since >= 2 ? 0 : rng.pick(MOVES.map((_, i) => i).filter((i) => i !== last));
    const [gap, hard] = [rng.int(3), me.phase > 1];
    const attack = {
      stamp: me.parts.some((p) => p.id === 'far-foot' && !p.warded) ? 'skarn.stamp-far' : 'skarn.stamp-near',
      sweep: 'skarn.sweep',
      chase: hard ? 'skarn.chases' : 'skarn.chase',
      rows: 'skarn.rows',
      line: hard ? `skarn.lines-${gap}` : `skarn.line-${gap}${rng.chance(0.5) ? '-back' : ''}`,
    }[MOVES[move]];
    return { target: target.id, attack, remember: { count: count + 1, last: move, since: move === 0 ? 0 : since + 1 } };
  },
};
