import type { StageDef } from '../types';

// PLACEHOLDER: a short flat road with three small fights. The Cinder Road (M1) makes it what GDD §5 says.
export const cinderRoad: StageDef = {
  id: 'cinder-road',
  name: 'The Cinder Road',
  length: 1500,
  start: 60,
  parts: [{ id: 'edge', name: 'The edge of the wood', from: 0 }],
  encounters: [
    { id: 'first', at: 200, waves: [{ spawns: [{ fighter: 'knifer', from: 'right', z: 32 }] }] },
    { id: 'second', at: 560, waves: [{ spawns: [{ fighter: 'knifer', from: 'right', z: 20 }, { fighter: 'knifer', from: 'left', z: 44, at: 90 }] }] },
    { id: 'third', at: 1000, waves: [{ spawns: [{ fighter: 'blade', from: 'right', z: 32 }] }, { spawns: [{ fighter: 'knifer', from: 'ground', x: 340, z: 40 }] }] },
  ],
  things: [],
  beacons: [],
  signs: [],
  backdrop: 'cinder-road',
  music: 'cinder-road',
};
