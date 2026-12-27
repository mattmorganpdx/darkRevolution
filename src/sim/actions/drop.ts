import { THRONE } from '../../data/fighters/marrow-king';
import { ROAD } from '../../data/tuning';
import { at, stagger } from '../fighter';
import type { ActionRule } from './types';

/** His last rein is cut. He hangs on what is left of the chains, comes down onto the road, and lands on his knees: that is when he can first be hurt. */
export const drop: ActionRule<'drop'> = {
  kind: 'drop',
  open: () => false,
  free: () => false,
  step(world, f, { step, length }) {
    const { hangs, leaps, arc, y, lands } = THRONE;
    const t = Math.min(1, Math.max(0, (step - hangs) / leaps));
    f.vx = 0;
    f.vz = ROAD.depth + (lands - ROAD.depth) * t - f.z;
    f.vy = y * (1 - t) + arc * 4 * t * (1 - t) - f.y;
    if (step < length) return;
    Object.assign(f, { y: 0, vy: 0, vz: 0, warded: false, phase: 2 });
    world.emit({ type: 'bossPhase', who: f.id, phase: f.phase, at: at(f) });
    stagger(world, f);
  },
};
