import { STUMPBACK } from '../../data/fighters/stumpback';
import { holdPlace, quarryOf, walkTo } from './kit';
import type { MindEntry } from './types';

const { slam, round, stands } = STUMPBACK;

/** Walks its target down. In line it brings both fists down; to somebody beside it, it swings round. */
export const stumpback: MindEntry = {
  id: 'stumpback',
  think(view) {
    const { me, rng } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    if (!me.turn.mine) return { target: target.id, ...holdPlace(view, quarry) };
    const lined = far <= slam.to && off <= slam.off;
    const close = far <= round.to && off <= round.off;
    if (lined && !(close && rng.chance(0.35))) return { target: target.id, attack: 'stumpback.slam', face: side };
    if (close) return { target: target.id, attack: 'stumpback.round', face: side };
    return { target: target.id, ...walkTo(me, { x: target.x - side * stands, z: target.z }, side) };
  },
};
