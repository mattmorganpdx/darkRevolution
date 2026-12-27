import { RIDING } from '../../data/fighters/varn';
import { idle, stagger } from '../fighter';
import type { ActionRule } from './types';

/** Through the air, over any rock, until he is on the ground: stunned if he was thrown, on his feet if he jumped. */
export const thrown: ActionRule<'thrown'> = {
  kind: 'thrown',
  open: () => false,
  free: () => false,
  step(world, f, { step, stunned }) {
    f.vz = 0;
    if (step < 2 || f.y > 0) return;
    f.vx = 0;
    f.warded = false;
    if (!stunned) return idle(f);
    stagger(world, f);
    if (f.action.kind === 'stagger') f.action.length = Math.round(RIDING.stunned * Math.max(1, world.difficulty.enemyWindup));
  },
};
