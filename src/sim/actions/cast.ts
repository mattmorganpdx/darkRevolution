import { at, idle, playerOf } from '../fighter';
import { powers } from '../powers';
import { slide } from './lasting';
import type { ActionRule } from './types';

/** Calls on the class's power, and cannot be hurt meanwhile. What the power does is in `../powers`. */
export const cast: ActionRule<'cast'> = {
  kind: 'cast',
  open: () => false,
  free: () => false,
  step(world, f, { step, length, power }) {
    slide(f);
    const rule = powers.get(power);
    const player = playerOf(world.state, f.id);
    if (step === rule.at && player >= 0) {
      world.emit({ type: 'powerCast', player, power, radius: rule.radius, at: at(f) });
      rule.release(world, f, player);
    }
    if (step >= length) idle(f);
  },
};
