import { BOWMAN } from '../../data/fighters/bowman';
import { VIEW } from '../../data/tuning';
import { holdPlace, quarryOf, rockBetween, walkTo } from './kit';
import type { MindEntry } from './types';

/**
 * Keeps far off, lines up, draws and looses along the road. Runs from whoever comes near, but not for long: then it is out
 * of breath, and stands. It shoots at a rock as gladly as at its target, but having done so it comes round for a clear shot
 * (until `memory.sly`), so that nobody is safe behind one for ever. After so many arrows (`memory.shots`) it has had enough:
 * it comes close to shoot, and runs no more.
 * `memory.until` is the step it stops running, `memory.calm` the step it may run again.
 */
export const bowman: MindEntry = {
  id: 'bowman',
  think(view) {
    const { me, state } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    // Asked all through an attack too: what it has done is counted only as it begins.
    if (me.action.kind === 'attack') return { target: target.id };
    const { shoots, stands, aim, flees, inside, learns, bold } = BOWMAN;
    const [least, most] = [state.stage.scroll + inside, state.stage.scroll + VIEW.width - inside];
    const cornered = side > 0 ? me.x <= least : me.x >= most;
    const free = ['idle', 'move'].includes(me.action.kind);

    const shots = me.memory.shots ?? 0;
    const isBold = shots >= bold.after;

    // Looking for a way past the rock it has just shot at.
    const seeks = !isBold && state.step < (me.memory.sly ?? 0);

    const running = state.step < (me.memory.until ?? 0);
    const starts = !running && free && !isBold && !seeks && far < flees.near && state.step >= (me.memory.calm ?? 0);
    if ((running || starts) && !cornered) {
      const away = side > 0 ? -1 : 1;
      const until = starts ? state.step + flees.runs : me.memory.until;
      // Its back to its target, and to the middle of the road, where there is a way past anything.
      return { target: target.id, moveX: away, moveZ: 0, face: away, remember: { until, calm: until + flees.rests } };
    }
    const close = Math.max(least, Math.min(most, target.x - side * bold.stands));
    if (!me.turn.mine) return { target: target.id, ...(isBold ? walkTo(me, { x: far <= bold.from ? Math.max(least, Math.min(most, me.x)) : close }, side) : holdPlace(view, quarry)) };
    // With nowhere left to run to, or no breath for it, it draws all the same.
    const near = seeks || (isBold ? far <= bold.from : far >= shoots.from || cornered || state.step < (me.memory.calm ?? 0));
    const blocked = rockBetween(state, me, target);
    if (off <= aim && near && far <= shoots.to && !(seeks && blocked)) return { target: target.id, attack: 'bowman.loose', face: side, remember: { shots: shots + 1, ...(blocked ? { sly: state.step + learns } : {}) } };
    const x = seeks ? target.x : isBold ? close : far >= shoots.from && far <= shoots.to ? me.x : Math.max(least, Math.min(most, target.x - side * stands));
    return { target: target.id, ...walkTo(me, { x, z: target.z }, side) };
  },
};
