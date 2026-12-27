import type { StageDef } from '../types';

/** The Marrow King alone, to try him on: `?stage=throne&start`. No part of the road: in the game he sits at the end of `inside-the-mountain`. */
export const throne: StageDef = {
  id: 'throne',
  name: 'The Heart',
  unfinished: true,
  length: 1000,
  start: 60,
  parts: [{ id: 'heart', name: 'The heart', from: 0 }],
  encounters: [{ id: 'throne', at: 520, boss: 'marrow-king', waves: [{ spawns: [{ fighter: 'marrow-king', from: 'seat', z: 64 }] }] }],
  things: [],
  standing: [],
  beacons: [{ id: 'heart', x: 380, z: 50, small: true }],
  signs: [],
  backdrop: 'flat',
  colours: { sky: '#140608', far: '#3a0f14', verge: '#080305', road: '#33181c', roadLit: '#4c2428', light: '#ffd8cc' },
  music: 'inside-the-mountain',
};
