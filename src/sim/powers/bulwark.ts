import { BULWARK } from '../../data/classes/warden';
import { layPatch } from '../patches';
import { foesInSight } from './foes';
import type { PowerRule } from './types';

/** The Warden's great spell: a ring of stone where he stands. It is ground that harms enemies and shelters players. */
export const bulwark: PowerRule = {
  id: 'bulwark',
  steps: BULWARK.steps,
  at: BULWARK.at,
  radius: BULWARK.radius,
  helps: (state, elf) => foesInSight(state, elf).length > 0,
  release: (world, elf) => void layPatch(world, 'bulwark', { x: elf.x, z: elf.z, by: elf }),
};
