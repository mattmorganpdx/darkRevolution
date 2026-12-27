import type { StageDef } from '../types';

/** Varn alone, on the last screen of a road: for bots, tests and pictures. `?stage=stone-ring`. Nothing in the game leads to it. */
export const stoneRing: StageDef = {
  id: 'stone-ring',
  name: 'The Ring of Stones',
  unfinished: true,
  length: 1160,
  start: 60,
  parts: [{ id: 'way', name: 'The way in', from: 0 }, { id: 'ring', name: 'The ring', from: 500 }],
  encounters: [{ id: 'rider', at: 680, boss: 'varn', music: 'rider', waves: [{ spawns: [{ fighter: 'varn', from: 'right', z: 32 }] }] }],
  things: [
    { thing: 'stone', x: 768, z: 46 },
    { thing: 'stone', x: 844, z: 16 },
    { thing: 'stone', x: 922, z: 48 },
    { thing: 'stone', x: 1000, z: 18 },
    { thing: 'stone', x: 1076, z: 44 },
  ],
  standing: [],
  beacons: [{ id: 'ring', x: 500, z: 50, small: true }],
  signs: [],
  backdrop: 'flat',
  colours: { sky: '#101a2c', far: '#24344a', verge: '#0a0f16', road: '#26313a', roadLit: '#34424c', light: '#b8c8dc' },
  music: 'barrow-moor',
};
