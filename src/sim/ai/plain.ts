import { attacks } from '../../data/attacks';
import { fighters } from '../../data/fighters';
import type { AttackDef } from '../../data/types';
import { holdPlace, quarryOf, walkTo } from './kit';
import type { MindEntry } from './types';

/** Something thrown is thrown from no nearer than this, and one who only throws stands this far off. */
const THROWS = { from: 90, stands: 150 };
/** How well it lines up across the road first. */
const AIM = 6;

/** How far an attack reaches from whoever makes it. */
const reachOf = ({ id }: AttackDef): number => Math.max(0, ...attacks.get(id).spans.map((s) => s.box.x1));

/** Walks up and does whichever of its attacks reaches. For a boss who has no mind of his own yet, or an enemy who needs no better. */
export const plain: MindEntry = {
  id: 'plain',
  think(view) {
    const { me, rng } = view;
    const quarry = quarryOf(view);
    if (!quarry) return { target: null };
    const { target, far, off, side } = quarry;
    const { attacks: own, speed } = fighters.get(me.def);
    if (!me.turn.mine) return speed.along ? { target: target.id, ...holdPlace(view, quarry) } : { target: target.id };
    const could = own.filter((a) => (a.spans.length ? !speed.along || (far <= reachOf(a) && off <= AIM) : far >= THROWS.from));
    if (could.length) return { target: target.id, attack: rng.pick(could).id, face: side };
    const near = Math.max(...own.map(reachOf)) * 0.8 || THROWS.stands;
    return { target: target.id, ...walkTo(me, { x: target.x - side * near, z: target.z }, side) };
  },
};
