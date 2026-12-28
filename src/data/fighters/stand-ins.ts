// Those who are named and not made yet. Each goes as soon as a real one with its id is in `index.ts`, so whoever names it
// and it can be finished in either order.
import type { FighterDef } from '../types';

export const standIns: readonly FighterDef[] = [
  // PLACEHOLDER: at the end of the Thornwood until the Old Oak is there (GDD §11.4).
  {
    id: 'harrowroot',
    name: 'Harrowroot',
    boss: true,
    health: 900,
    speed: { along: 0.7, across: 0.5 },
    poise: 70,
    staggers: 200,
    steady: true,
    size: { width: 34, height: 48, depth: 12 },
    takes: { cut: 1.5, fire: 1.5, crush: 0.6 },
    attacks: [
      { id: 'harrowroot.stand-in', steps: 150, windup: 64, spans: [{ from: 64, to: 70, box: { x0: 4, x1: 58, y0: 0, y1: 56, z: 13 } }], harm: 26, mild: 0.5, kind: 'crush', poiseHarm: 40, knockback: 40, knocksDown: true, through: true, stamina: 0, moves: [], cancelFrom: 150, pose: 'stumpback.slam', hold: 7 },
    ],
    weapons: [],
    mind: 'plain',
    waits: { ring: 80, rest: 60 },
    rig: 'stumpback',
    matter: 'wood',
    sparks: 200,
  },
];
