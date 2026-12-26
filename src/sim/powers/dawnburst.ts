import { DAWNBURST } from '../../data/classes/cleric';
import { isOpen } from '../actions';
import { elfOf, heal, isAlive, stagger } from '../fighter';
import { raise } from '../raise';
import type { PowerRule } from './types';

const { steps, at, radius, heals, glow } = DAWNBURST;

/** GDD §3.6. Bone piles are not seen to here: their own rules turn them to dust when they hear `powerCast` within its `radius`. */
export const dawnburst: PowerRule = {
  id: 'dawnburst',
  steps,
  at,
  radius,
  release(world, elf, player) {
    const { state } = world;
    const reached = (f: { x: number; z: number }) => Math.hypot(f.x - elf.x, f.z - elf.z) <= radius;
    state.players.forEach((slot, other) => {
      const friend = elfOf(state, other);
      if (!friend || !reached(friend)) return;
      if (slot.fallen) raise(world, other, player);
      else if (isAlive(friend)) heal(friend, heals);
    });
    for (const f of state.fighters) if (f.team !== elf.team && isAlive(f) && isOpen(f) && reached(f)) stagger(world, f);
    elf.glow = glow.steps;
  },
};
