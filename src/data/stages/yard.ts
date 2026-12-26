import type { StageDef } from '../types';

/** An empty road for tests and pictures. Nothing in the game leads to it, so tests can count on it staying empty. */
export const yard: StageDef = {
  id: 'yard',
  name: 'The Yard',
  length: 2000,
  start: 200,
  parts: [],
  encounters: [],
  things: [],
  standing: [],
  beacons: [],
  signs: [],
  backdrop: 'flat',
  music: 'none',
};
