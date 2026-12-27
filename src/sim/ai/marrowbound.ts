import { fighters } from '../../data/fighters';
import { MARROWBOUND } from '../../data/fighters/marrowbound';
import type { Fighter } from '../types';
import { holdPlace, quarryOf, walkTo } from './kit';
import type { MindEntry, Thought } from './types';

/** Nearer than this to the end of its chains, it does not pull at them. */
const SLACK = 2;

/** Walks, but not against its own chains. */
function onLeash({ def, x, memory }: Readonly<Fighter>, thought: Thought): Thought {
  const { bound } = fighters.get(def);
  if (!bound || memory.home === undefined || !thought.moveX) return thought;
  const out = (x - memory.home) * thought.moveX;
  return out > bound.leash - SLACK ? { ...thought, moveX: 0 } : thought;
}

/** Stands off at the length of its chain and brings it down in a line. Whoever comes in close gets it swung round them. */
export const marrowbound: MindEntry = {
  id: 'marrowbound',
  think(view) {
    const { me } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    if (!me.turn.mine) return { target: target.id, ...onLeash(me, holdPlace(view, quarry)) };
    const { lash, round, aim, stands } = MARROWBOUND;
    if (far <= round.near && off <= round.off) return { target: target.id, attack: 'marrowbound.round', face: side };
    if (off <= aim && far >= lash.from && far <= lash.to) return { target: target.id, attack: 'marrowbound.lash', face: side };
    // Near enough already, it only lines up.
    const x = far <= lash.to - 8 ? me.x : target.x - side * stands;
    return { target: target.id, ...onLeash(me, walkTo(me, { x, z: target.z }, side)) };
  },
};
