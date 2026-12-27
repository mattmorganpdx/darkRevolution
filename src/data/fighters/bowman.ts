import type { FighterDef } from '../types';

/** For `src/sim/ai/bowman.ts`. Distances are along the road, from the middle of one to the middle of the other; times are in steps. */
export const BOWMAN = {
  /** From where it draws. Nearer than the least it would rather run. */
  shoots: { from: 96, to: 330 },
  /** Where it goes to stand. */
  stands: 170,
  /** How well it lines up across the road first. */
  aim: 4,
  /** It runs from anybody this near, for so long, and is then out of breath for a while. */
  flees: { near: 78, runs: 55, rests: 130 },
  /** After an arrow lost on a rock, how long it looks for a clear shot. */
  learns: 480,
  /** After so many arrows it comes this close to shoot, and stays. So a fight with one never goes on for ever. */
  bold: { after: 3, from: 44, stands: 32 },
  /** How far inside the screen it stays. */
  inside: 30,
};

export const bowman: FighterDef = {
  id: 'bowman',
  name: 'Bowman',
  health: 22,
  speed: { along: 1.25, across: 0.8 },
  poise: 1,
  staggers: 40,
  size: { width: 16, height: 46, depth: 8 },
  takes: { crush: 1.5, pierce: 0.6 },
  attacks: [
    // Reaches back for an arrow, draws, and holds it. All that while the arrow's way is a line on the road, and he does not turn.
    {
      id: 'bowman.loose',
      steps: 100,
      windup: 64,
      spans: [],
      makes: [{ at: 64, missile: 'arrow', x: 14, y: 32 }],
      harm: 15,
      kind: 'pierce',
      poiseHarm: 8,
      knockback: 14,
      knocksDown: false,
      through: false,
      stamina: 0,
      moves: [],
      cancelFrom: 100,
      pose: 'bowman.loose',
      hold: 3,
    },
  ],
  weapons: [],
  mind: 'bowman',
  waits: { ring: 165, rest: 70 },
  rig: 'bowman',
  leavesPile: true,
  sparks: 8,
};
