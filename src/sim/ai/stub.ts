import { VIEW } from '../../data/tuning';
import { fighters } from '../../data/fighters';
import type { Axis } from '../../core/types';
import type { MindEntry } from './types';

const REST = 50;

// PLACEHOLDER: walks at the nearest player and attacks. Only Grusk still has it, until his own (M1).
export const stub: MindEntry = {
  id: 'stub',
  think({ state, me, rng }) {
    const wait = Math.max(0, (me.memory.wait ?? 0) - 1);
    const standing = state.fighters.filter((f) => f.team !== me.team && !['dead', 'down', 'rise'].includes(f.action.kind));
    const nearest = standing.toSorted((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
    if (!nearest) return { target: null, remember: { wait } };
    const dx = nearest.x - me.x;
    const dz = nearest.z - me.z;
    const attack = fighters.get(me.def).attacks[0];
    const reach = attack.spans[0].box.x1;
    const inSight = me.x > state.stage.scroll + 8 && me.x < state.stage.scroll + VIEW.width - 8;
    const face = dx < 0 ? -1 : 1;
    const moveZ: Axis = Math.abs(dz) < 2 ? 0 : dz < 0 ? -1 : 1;
    if (Math.abs(dx) > reach - 4 || !inSight) return { moveX: face, moveZ, target: nearest.id, remember: { wait } };
    if (Math.abs(dz) > 6 || wait > 0 || !me.turn.mine) return { moveZ, face, target: nearest.id, remember: { wait } };
    return { attack: attack.id, face, target: nearest.id, remember: { wait: attack.steps + REST + rng.int(30) } };
  },
};
