import { KNIFER } from '../../data/fighters/knifer';
import { holdPlace, quarryOf, walkTo } from './kit';
import type { MindEntry } from './types';

/** Keeps its distance. When its turn comes it lines up, darts in, cuts twice, and its attack takes it back out. */
export const knifer: MindEntry = {
  id: 'knifer',
  think(view) {
    const { me } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    if (!me.turn.mine) return { target: target.id, ...holdPlace(view, quarry) };

    const { dart, cut, aim } = KNIFER;
    const lined = off <= aim;
    if (lined && far <= cut) return { target: target.id, attack: 'knifer.cuts', face: side };
    if (lined && far >= dart.from && far <= dart.to) return { target: target.id, attack: 'knifer.dart', face: side };
    // Too near to dart, but not beside its target yet: in. Not lined up: from where it can dart.
    const x = lined && far < dart.from ? target.x : target.x - (side * (dart.from + dart.to)) / 2;
    return { target: target.id, ...walkTo(me, { x, z: target.z }, side) };
  },
};
