import { quarryOf } from './kit';
import type { MindEntry } from './types';

/** Only whom it is after: the line of a charge follows them, and keeps to them. What it does is up to `../systems/riding.ts`. */
export const horse: MindEntry = {
  id: 'horse',
  think(view) {
    const { me } = view;
    if (me.action.kind === 'attack' && me.target !== null) return {};
    return { target: quarryOf({ ...view, me: { ...me, target: null } })?.target.id ?? null };
  },
};
