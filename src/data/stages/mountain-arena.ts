import type { StageDef } from '../types';

/** Only the end of the Scorched Shore: a Beacon, Skarn, and the way into his mouth. For trying him out; nothing in the game leads here. */
export const mountainArena: StageDef = {
  id: 'mountain-arena',
  name: 'Under the Smoke',
  unfinished: true,
  length: 1180,
  start: 60,
  parts: [{ id: 'shore', name: 'The last of the beach', from: 0 }, { id: 'legs', name: 'Under the smoke', from: 410 }],
  encounters: [{ id: 'mountain', at: 410, boss: 'skarn', waves: [{ spawns: [{ fighter: 'skarn', from: 'above', x: 340, z: 32 }] }] }],
  things: [],
  standing: [],
  beacons: [{ id: 'smoke', x: 270, z: 50, small: true }],
  signs: [],
  exit: { x: 1060 },
  backdrop: 'flat',
  colours: { sky: '#3a1418', far: '#7a2c24', verge: '#0c090c', road: '#29242b', roadLit: '#3c333c', light: '#f0c8b8' },
  music: 'none',
};
