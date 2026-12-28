import { VOLLEY } from '../../data/classes/ranger';
import { layPatch } from '../patches';
import { faceFoes, nearestPlace } from './foes';
import type { PowerRule } from './types';

/** The Ranger's great spell: arrows on a long stretch of the road about the nearest enemy, right across it. */
export const volley: PowerRule = {
  id: 'volley',
  steps: VOLLEY.steps,
  at: VOLLEY.at,
  radius: 40,
  helps: (state, elf) => nearestPlace(state, elf) !== null,
  release(world, elf) {
    const place = faceFoes(world.state, elf);
    layPatch(world, 'volley', { x: place?.x ?? elf.x + elf.facing * VOLLEY.ahead, z: elf.z, dir: elf.facing, by: elf });
  },
};
