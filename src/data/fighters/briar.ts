import type { FighterDef } from '../types';

/** For `src/sim/ai/briar.ts`. Distances are along the road, from the middle of one to the middle of the other. */
export const BRIAR = {
  /** Nearer than this it backs away first. */
  near: 84,
  /** Where it goes to stand, and the farthest it throws from. */
  stands: 150,
  throws: 260,
  /** Steps of a turn it gives to backing away. After that it throws from where it is, or whoever keeps at its heels would never be thrown at. */
  tries: 50,
  /** With so many patches of thorns on the road it lays no more, and where the difficulty is `mild`. */
  most: 2,
  mildMost: 1,
  /** After so many turns it has had enough of keeping away, and comes this near to throw. So a fight with one never goes on for ever. */
  bold: { after: 4, mildAfter: 3, stands: 34 },
};

/** GDD §11.4. A bramble that walks. Slow, and never glad to be near anybody. */
export const briar: FighterDef = {
  id: 'briar',
  name: 'Briar',
  health: 72,
  speed: { along: 0.75, across: 0.55 },
  poise: 8,
  staggers: 48,
  size: { width: 26, height: 38, depth: 10 },
  takes: { cut: 1.5, fire: 1.5, crush: 0.6 },
  attacks: [
    // Bends right back like a bough, and lets go.
    {
      id: 'briar.throw',
      steps: 104,
      windup: 48,
      spans: [],
      makes: [{ at: 48, missile: 'thorn', x: 16, y: 28, aims: 'target' }],
      harm: 12,
      kind: 'pierce',
      poiseHarm: 8,
      knockback: 10,
      knocksDown: false,
      through: false,
      stamina: 0,
      moves: [],
      cancelFrom: 104,
      pose: 'briar.throw',
      hold: 3,
    },
    // Pushes its arms into the ground. Where its target stands now, thorns come up: the ground cracks there first.
    {
      id: 'briar.sow',
      steps: 112,
      windup: 50,
      spans: [],
      makes: [{ at: 50, patch: 'thorns', x: 0, aims: 'target' }],
      harm: 3,
      kind: 'pierce',
      poiseHarm: 0,
      knockback: 0,
      knocksDown: false,
      through: false,
      stamina: 0,
      moves: [],
      cancelFrom: 112,
      pose: 'briar.sow',
      hold: 0,
    },
  ],
  weapons: [],
  mind: 'briar',
  waits: { ring: 150, rest: 64 },
  rig: 'briar',
  matter: 'wood',
  sparks: 9,
};
