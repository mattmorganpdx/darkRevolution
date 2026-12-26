import type { FighterDef } from '../types';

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
  weapons: ['sword', 'twinhead', 'spear'],
  mind: null,
  rig: 'elf',
  sparks: 0,
};
