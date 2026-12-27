import { fighters } from '../../data/fighters';
import { THRUST } from '../../data/tuning';
import { MOVES } from '../../data/weapons';
import { cutWith } from '../chain';
import type { ActionRule } from './types';

/** Hit is held: the spear is drawn back, and he walks slowly behind it until it is let go. Then it is thrust, once it is all the way back. */
export const aim: ActionRule<'aim'> = {
  kind: 'aim',
  open: () => true,
  free: () => true,
  step(world, f, action, intent) {
    const { along, across } = fighters.get(f.def).speed;
    if (intent.moveX) f.facing = intent.moveX;
    f.vx = intent.moveX * along * THRUST.walks;
    f.vz = intent.moveZ * across * THRUST.walks;
    if (!intent.held.light) action.loose = true;
    if (!action.loose || action.step < THRUST.draws) return;
    f.vx = f.vz = 0;
    cutWith(world, f, MOVES.thrust);
  },
};
