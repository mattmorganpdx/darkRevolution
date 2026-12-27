// Those who are named and not made yet. Each goes as soon as a real one with its id is in `index.ts`, so whoever names it
// and it can be finished in either order. PLACEHOLDER: the one Skarn calls out of the surf, in a Knifer's bones.
import type { FighterDef } from '../types';

export const standIns: readonly FighterDef[] = [
  {
    id: 'emberling', name: 'Emberling',
    health: 34, speed: { along: 1.3, across: 0.9 }, poise: 1, staggers: 30,
    size: { width: 20, height: 34, depth: 10 }, takes: {},
    attacks: [{
      id: 'emberling.blow', steps: 80, windup: 36, spans: [{ from: 36, to: 40, box: { x0: 0, x1: 34, y0: 0, y1: 34, z: 8 } }],
      harm: 10, kind: 'cut', poiseHarm: 30, knockback: 40, knocksDown: false, hold: 7, through: true, stamina: 0,
      moves: [{ from: 28, to: 36, speed: 2 }], cancelFrom: 80, pose: 'emberling.blow',
    }],
    weapons: [], mind: 'plain', waits: { ring: 60, rest: 60 }, rig: 'knifer', sparks: 8,
  },
];
