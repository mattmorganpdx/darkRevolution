import { DAWNBURST } from '../../data/classes/cleric';
import { isOpen } from '../actions';
import { fighters } from '../../data/fighters';
import { POISE } from '../../data/tuning';
import { elfOf, heal, isAlive, stagger } from '../fighter';
import { raise } from '../raise';
import type { Fighter, World } from '../types';
import type { PowerRule } from './types';

const { steps, at, radius, heals, shakes, glow } = DAWNBURST;

/** Anybody staggers. A boss only loses much of its poise, or a full meter would put it on its knee every time; and nothing while it kneels or roars. */
function shake(world: World, f: Fighter): void {
  const { boss, poise } = fighters.get(f.def);
  if (!boss) return stagger(world, f);
  if (['stagger', 'roar', 'stoop'].includes(f.action.kind)) return;
  f.poise -= poise * shakes;
  f.shaken = POISE.rest;
  if (f.poise <= 0) stagger(world, f);
}

/** GDD §3.6. Bone piles are not seen to here: their own rules turn them to dust when they hear `powerCast` within its `radius`. */
export const dawnburst: PowerRule = {
  id: 'dawnburst',
  steps,
  at,
  radius,
  dusts: true,
  raises: true,
  release(world, elf, player) {
    const { state } = world;
    const reached = (f: { x: number; z: number }) => Math.hypot(f.x - elf.x, f.z - elf.z) <= radius;
    state.players.forEach((slot, other) => {
      const friend = elfOf(state, other);
      if (!friend || !reached(friend)) return;
      if (slot.fallen) raise(world, other, player);
      else if (isAlive(friend)) heal(friend, heals);
    });
    for (const f of state.fighters) if (f.team !== elf.team && isAlive(f) && isOpen(f) && !f.warded && reached(f)) shake(world, f);
    elf.glow = glow.steps;
  },
};
