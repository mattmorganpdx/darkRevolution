import type { StageDef } from '../types';

/** GDD §7.4. PLACEHOLDER: a flat road, one fight and its boss, to be made into the real one. It ends by walking on past the boss. */
export const scorchedShore: StageDef = {
  id: 'scorched-shore',
  name: 'The Scorched Shore',
  unfinished: true,
  length: 3500,
  start: 60,
  parts: [{ id: 'shore', name: 'The black beach', from: 0 }, { id: 'legs', name: 'Under the smoke', from: 2400 }],
  encounters: [
    {
      id: 'surf', at: 1000,
      waves: [{ spawns: [{ fighter: 'knifer', from: 'right', z: 40 }, { fighter: 'knifer', from: 'left', z: 18, at: 60 }, { fighter: 'blade', from: 'ground', x: 300, z: 30, at: 90 }] }],
    },
    { id: 'mountain', at: 2520, boss: 'skarn', waves: [{ spawns: [{ fighter: 'skarn', from: 'ground', x: 340, z: 32 }] }] },
  ],
  things: [],
  standing: [],
  beacons: [{ id: 'wreck', x: 500, z: 50 }, { id: 'glass', x: 1900, z: 50 }, { id: 'smoke', x: 2380, z: 50, small: true }],
  signs: [],
  hazards: [{ patch: 'skyfire', every: 260, first: 60, between: [1000, 1500] }],
  exit: { x: 3380 },
  backdrop: 'flat',
  colours: { sky: '#3a1418', far: '#7a2c24', verge: '#0c090c', road: '#29242b', roadLit: '#3c333c', light: '#f0c8b8' },
  music: 'scorched-shore',
};
