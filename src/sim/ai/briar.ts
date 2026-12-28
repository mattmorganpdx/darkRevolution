import { TURNS } from '../../data/crowd';
import { BRIAR } from '../../data/fighters/briar';
import { VIEW } from '../../data/tuning';
import { holdPlace, quarryOf, walkTo } from './kit';
import type { MindEntry } from './types';

/** For `memory.next`: what it does with its next turn, by turns. */
const SOW = 1;

/** Keeps away. It throws, and then has thorns come up under whoever it threw at, and then throws again. In the end it comes close (`memory.turns`). */
export const briar: MindEntry = {
  id: 'briar',
  think(view) {
    const { state, me, difficulty } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    const { near, stands, throws, tries, most, mildMost, bold } = BRIAR;
    const turns = me.memory.turns ?? 0;
    const comes = turns >= (difficulty.mild ? bold.mildAfter : bold.after);
    if (comes && (far > bold.stands + 8 || off > 4) && me.action.kind !== 'attack') return { target: target.id, ...walkTo(me, { x: target.x - side * bold.stands, z: target.z }, side) };
    if (!me.turn.mine) return { target: target.id, ...(comes ? walkTo(me, {}, side) : holdPlace(view, quarry)) };
    // Asked all through an attack too: what it has done is counted only as it begins.
    if (me.action.kind === 'attack') return { target: target.id };
    const { scroll } = state.stage;
    const behind = (side > 0 ? me.x - scroll : scroll + VIEW.width - me.x) - TURNS.inside;
    if (!comes && far < near && behind > 8 && me.turn.left > TURNS.patience - tries) return { target: target.id, ...walkTo(me, { x: target.x - side * stands }, side) };
    if (far > throws) return { target: target.id, ...walkTo(me, { x: target.x - side * stands }, side) };
    const thorns = state.patches.filter((p) => p.patch === 'thorns').length;
    const sows = me.memory.next === SOW && thorns < (difficulty.mild ? mildMost : most);
    return { target: target.id, attack: sows ? 'briar.sow' : 'briar.throw', face: side, remember: { next: sows ? 0 : SOW, turns: turns + 1 } };
  },
};
