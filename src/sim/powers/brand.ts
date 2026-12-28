import { BRAND } from '../../data/classes/cinderhand';
import { foesInSight } from './foes';
import type { PowerRule } from './types';

/** The Cinderhand's lesser spell: `Fighter.brands` of his next hits burn (`../hits.ts`). */
export const brand: PowerRule = {
  id: 'brand',
  steps: BRAND.steps,
  at: BRAND.at,
  radius: 24,
  helps: (state, elf) => elf.brands <= 0 && foesInSight(state, elf).length > 0,
  release: (_, elf) => void (elf.brands = BRAND.hits),
};
