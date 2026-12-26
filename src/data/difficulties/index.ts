import { registry } from '../../core/registry';
import type { DifficultyDef } from '../types';

const squire: DifficultyDef = {
  id: 'squire',
  name: 'Squire',
  about: 'Get up where you fall, three times.',
  getUps: 3,
  dropsSparks: false,
  pilesRise: false,
  enemyHealth: 0.7,
  enemyWindup: 1.4,
  bossRest: 6,
  attackers: 1,
};

const knight: DifficultyDef = {
  id: 'knight',
  name: 'Knight',
  about: 'The old rules. Fall, and go back to the Beacon.',
  getUps: 0,
  dropsSparks: true,
  pilesRise: true,
  enemyHealth: 1,
  enemyWindup: 1,
  bossRest: 1,
  attackers: 2,
};

export const difficulties = registry<DifficultyDef>('difficulty', [squire, knight]);
