import type { StageDef } from '../types';

/** GDD §7.5. PLACEHOLDER: a flat road, one fight and its boss, to be made into the real one. */
export const insideTheMountain: StageDef = {
  id: 'inside-the-mountain',
  name: 'Inside the Mountain',
  unfinished: true,
  length: 3000,
  start: 60,
  parts: [{ id: 'throat', name: 'The throat', from: 0 }, { id: 'heart', name: 'The heart', from: 2400 }],
  encounters: [
    {
      id: 'ribs', at: 1000,
      waves: [{ spawns: [{ fighter: 'blade', from: 'right', z: 40 }, { fighter: 'knifer', from: 'left', z: 18, at: 60 }, { fighter: 'blade', from: 'ground', x: 300, z: 30, at: 120, more: 1 }] }],
    },
    { id: 'seat', at: 2520, boss: 'marrow-king', waves: [{ spawns: [{ fighter: 'marrow-king', from: 'right', z: 32 }] }] },
  ],
  things: [],
  standing: [],
  beacons: [{ id: 'throat', x: 500, z: 50 }, { id: 'furnace', x: 1900, z: 50 }, { id: 'heart', x: 2380, z: 50, small: true }],
  signs: [],
  hazards: [{ patch: 'skyfire', every: 200, x: 1700, z: 20 }, { patch: 'skyfire', every: 200, first: 100, x: 1760, z: 46 }],
  backdrop: 'flat',
  colours: { sky: '#1c0608', far: '#4a1216', verge: '#080305', road: '#3a1a1e', roadLit: '#54262a', light: '#f0b0a0' },
  music: 'inside-the-mountain',
};
