import { EMBERLING } from '../../data/fighters/emberling';
import { TURNS } from '../../data/crowd';
import { VIEW } from '../../data/tuning';
import { holdPlace, quarryOf, walkTo } from './kit';
import type { MindEntry } from './types';

const { bite, aim, spit, spits, mildSpits, room, tries } = EMBERLING;
/** For `memory.wish`: what it means to do with its next turn. */
const SPIT = 1;

/** Keeps its distance. In its turn it runs in and bites, or stays off and spits; whichever it is, it has made up its mind before. */
export const emberling: MindEntry = {
  id: 'emberling',
  think(view) {
    const { state, me, rng, difficulty } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    if (!me.turn.mine) return { target: target.id, ...holdPlace(view, quarry) };

    const next = () => ({ wish: rng.chance(difficulty.mild ? mildSpits : spits) ? SPIT : 0 });
    const wish = me.memory.wish ?? me.id % 2;
    const { scroll } = state.stage;
    const behind = (side > 0 ? me.x - scroll : scroll + VIEW.width - me.x) - TURNS.inside;
    if (wish === SPIT && far <= spit.to && (far >= spit.from || (behind >= room && me.turn.left > TURNS.patience - tries))) {
      if (far >= spit.from) return { target: target.id, attack: 'emberling.spit', face: side, remember: next() };
      return { target: target.id, ...walkTo(me, { x: target.x - side * spit.back }, side) };
    }
    if (far <= bite && off <= aim) return { target: target.id, attack: 'emberling.bite', face: side, remember: next() };
    return { target: target.id, ...walkTo(me, { x: target.x - side * (bite - 8), z: target.z }, side) };
  },
};
