import type { StageDef } from '../types';

/** Harrowroot alone, at the end of a short road: for bots, tests and pictures. `?stage=old-oak&start`. Nothing in the game leads to it. */
export const oldOak: StageDef = {
  id: 'old-oak',
  name: 'The Old Oak',
  unfinished: true,
  length: 1100,
  start: 60,
  parts: [{ id: 'way', name: 'The way in', from: 0 }, { id: 'oak', name: 'Under the oak', from: 420 }],
  encounters: [{ id: 'oak', at: 620, boss: 'harrowroot', waves: [{ spawns: [{ fighter: 'harrowroot', from: 'rooted', z: 64 }] }] }],
  things: [],
  standing: [],
  beacons: [{ id: 'oak', x: 440, z: 50, small: true }],
  signs: [],
  backdrop: 'flat',
  colours: { sky: '#0d1614', far: '#16241f', verge: '#080c0b', road: '#1f2622', roadLit: '#2d3831', light: '#d4e8d2' },
  music: 'none',
};
