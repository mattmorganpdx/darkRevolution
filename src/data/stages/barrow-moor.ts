import type { StageDef } from '../types';

/** GDD §7.3. PLACEHOLDER: a flat road, one fight and its boss, to be made into the real one. */
export const barrowMoor: StageDef = {
  id: 'barrow-moor',
  name: 'The Barrow Moor',
  unfinished: true,
  length: 3000,
  start: 60,
  parts: [{ id: 'moor', name: 'The moor', from: 0 }, { id: 'stones', name: 'The ring of stones', from: 2400 }],
  encounters: [
    {
      id: 'stones-first', at: 1000,
      waves: [{ spawns: [{ fighter: 'knifer', from: 'right', z: 40 }, { fighter: 'blade', from: 'left', z: 18, at: 60 }, { fighter: 'knifer', from: 'ground', x: 300, z: 50, at: 90, more: 1 }] }],
    },
    { id: 'rider', at: 2520, boss: 'varn', waves: [{ spawns: [{ fighter: 'varn', from: 'right', z: 32 }] }] },
  ],
  things: [
    { thing: 'stone', x: 700, z: 44 },
    { thing: 'stone', x: 1160, z: 20 },
    { thing: 'stone', x: 1330, z: 44 },
    { thing: 'stone', x: 2650, z: 46 },
    { thing: 'stone', x: 2860, z: 16 },
  ],
  standing: [],
  beacons: [{ id: 'edge', x: 500, z: 50 }, { id: 'barrow', x: 1900, z: 50 }, { id: 'ring', x: 2380, z: 50, small: true }],
  signs: [],
  backdrop: 'flat',
  colours: { sky: '#101a2c', far: '#24344a', verge: '#0a0f16', road: '#26313a', roadLit: '#34424c', light: '#b8c8dc' },
  music: 'barrow-moor',
};
