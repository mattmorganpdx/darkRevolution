import type { FighterDef } from '../types';

/** The straw toll-dummy. It only stands there. */
export const dummy: FighterDef = {
  id: 'dummy',
  name: 'Toll-dummy',
  health: 1000,
  speed: { along: 0, across: 0 },
  poise: 1000,
  steady: true,
  size: { width: 16, height: 42, depth: 8 },
  takes: {},
  attacks: [],
  weapons: [],
  mind: null,
  rig: 'dummy',
  sparks: 0,
};
