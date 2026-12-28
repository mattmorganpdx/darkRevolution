import { PYRE } from '../../data/classes/cinderhand';
import { patches } from '../../data/patches';
import { layPatch } from '../patches';
import { faceFoes, foesInSight } from './foes';
import type { PowerRule } from './types';

/** The Cinderhand's great spell: a wall of fire along the road, at the depth of whoever is nearest. It burns him too. */
export const pyre: PowerRule = {
  id: 'pyre',
  steps: PYRE.steps,
  at: PYRE.at,
  radius: 40,
  helps: (state, elf) => foesInSight(state, elf).length > 0,
  release(world, elf) {
    const place = faceFoes(world.state, elf);
    const { shape } = patches.get('pyre');
    const half = shape.is === 'strip' ? shape.width / 2 : shape.radius;
    layPatch(world, 'pyre', { x: elf.x + elf.facing * (PYRE.ahead + half), z: place?.z ?? elf.z, dir: elf.facing, by: elf });
  },
};
