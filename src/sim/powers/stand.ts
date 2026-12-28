import { STAND } from '../../data/classes/warden';
import { foesInSight } from './foes';
import type { PowerRule } from './types';

/** The Warden's lesser spell. What it does while it lasts is asked of `Fighter.stands`: in `../hits.ts`, and in `../ai/kit.ts` for whom enemies go after. */
export const stand: PowerRule = {
  id: 'stand',
  steps: STAND.steps,
  at: STAND.at,
  radius: 30,
  helps: (state, elf) => elf.stands <= 0 && foesInSight(state, elf).length > 0,
  release: (_, elf) => void (elf.stands = STAND.lasts),
};
