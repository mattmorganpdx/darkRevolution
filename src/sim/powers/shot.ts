import { SHOT } from '../../data/classes/ranger';
import { throwMissile } from '../missiles';
import { faceFoes, nearestPlace } from './foes';
import type { PowerRule } from './types';

/** The Ranger's lesser spell: an arrow at the nearest, and on through whoever stands behind. */
export const shot: PowerRule = {
  id: 'shot',
  steps: SHOT.steps,
  at: SHOT.at,
  radius: 24,
  helps: (state, elf) => nearestPlace(state, elf) !== null,
  release(world, elf) {
    const place = faceFoes(world.state, elf);
    const from = { x: elf.x + elf.facing * SHOT.x, y: SHOT.y, z: elf.z };
    const to = place && { x: elf.x + elf.facing * Math.max(SHOT.least, Math.abs(place.x - elf.x)), z: place.z };
    throwMissile(world, 'shot', { from, dir: elf.facing, by: elf, ...(to ? { to } : {}) });
  },
};
