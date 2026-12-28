import type { FighterDef } from '../types';
import { FIRST_HANDS } from '../weapons';

export const elf: FighterDef = {
  id: 'elf',
  name: 'Elf',
  health: 100,
  speed: { along: 1.7, across: 1.1 },
  poise: 1,
  staggers: 0,
  size: { width: 16, height: 44, depth: 8 },
  takes: {},
  attacks: [],
  weapons: [FIRST_HANDS.hit, FIRST_HANDS.big],
  mind: null,
  rig: 'elf',
  sparks: 0,
};
