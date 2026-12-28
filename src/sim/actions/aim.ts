import { fighters } from '../../data/fighters';
import { HELD } from '../../data/tuning';
import { movesOf } from '../../data/weapons';
import { cutWith } from '../chain';
import type { ActionRule } from './types';

/** Hit is held: the weapon is drawn back, and he walks slowly until it is let go. Then the held blow comes, once it is all the way back. */
export const aim: ActionRule<'aim'> = {
  kind: 'aim',
  open: () => true,
  free: () => true,
  step(world, f, action, intent) {
    const { along, across } = fighters.get(f.def).speed;
    if (intent.moveX) f.facing = intent.moveX;
    f.vx = intent.moveX * along * HELD.walks;
    f.vz = intent.moveZ * across * HELD.walks;
    if (!intent.held.light) action.loose = true;
    const { held, draws } = movesOf(f.hands!);
    if (!action.loose || action.step < draws) return;
    f.vx = f.vz = 0;
    cutWith(world, f, held);
  },
};
