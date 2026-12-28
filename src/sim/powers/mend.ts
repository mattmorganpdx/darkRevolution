import { MEND } from '../../data/classes/cleric';
import { heal } from '../fighter';
import type { PowerRule } from './types';

/** The Cleric's lesser spell: he heals himself a little. */
export const mend: PowerRule = {
  id: 'mend',
  steps: MEND.steps,
  at: MEND.at,
  radius: 24,
  helps: (_, elf) => elf.health < elf.maxHealth,
  release: (_, elf) => heal(elf, MEND.heals),
};
