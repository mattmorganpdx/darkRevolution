import type { StageDef } from '../types';

/** The last screen is Skarn's: flat, with nothing on it. Everything about it is measured from the end of the road. */
const LENGTH = 7290;
const SKARN = { at: LENGTH - 770, beacon: LENGTH - 910, exit: LENGTH - 120 };

/**
 * GDD §7.4. A black beach at a red dawn. First red fire, that is spat and burns on where it lands; then one Brute; and from
 * the middle on, blue fire out of the sky. Nobody says what drops it, but the road shakes with its steps from the start.
 */
export const scorchedShore: StageDef = {
  id: 'scorched-shore',
  name: 'The Scorched Shore',
  length: LENGTH,
  start: 60,
  parts: [
    { id: 'beach', name: 'The black beach', from: 0 },
    { id: 'wrecks', name: 'The wrecks', from: 1330 },
    { id: 'dunes', name: 'The glass dunes', from: 2720 },
    { id: 'tracks', name: 'The great tracks', from: 3960 },
    { id: 'flats', name: 'The burning flats', from: 5060 },
    { id: 'smoke', name: 'Under the smoke', from: 6240 },
  ],
  // `more` as on the Cinder Road: 1 comes on Squire or against two, 2 against two Squires.
  encounters: [
    // Emberlings, one attack at a time.
    {
      id: 'first-fire', at: 580, attackers: 1,
      waves: [
        { spawns: [{ fighter: 'emberling', from: 'ground', x: 350, z: 36 }] },
        { spawns: [{ fighter: 'emberling', from: 'right', z: 18 }, { fighter: 'emberling', from: 'ground', x: 150, z: 48, at: 70 }, { fighter: 'emberling', from: 'right', z: 50, at: 130, more: 2 }] },
      ],
    },
    {
      id: 'surf', at: 1060, attackers: 1,
      waves: [
        { spawns: [{ fighter: 'emberling', from: 'ground', x: 380, z: 14 }, { fighter: 'emberling', from: 'ground', x: 320, z: 50, at: 50 }] },
        { spawns: [{ fighter: 'emberling', from: 'left', z: 30 }, { fighter: 'emberling', from: 'ground', x: 400, z: 32, at: 60, more: 1 }, { fighter: 'emberling', from: 'left', z: 52, at: 100, more: 2 }], whenLeft: 1 },
      ],
    },
    // What is left of the crews.
    {
      id: 'crew', at: 1500,
      waves: [
        { spawns: [{ fighter: 'knifer', from: 'right', z: 44 }, { fighter: 'emberling', from: 'ground', x: 380, z: 20, at: 40 }, { fighter: 'knifer', from: 'left', z: 30, at: 90, more: 1 }] },
        { spawns: [{ fighter: 'knifer', from: 'ground', x: 110, z: 48 }, { fighter: 'emberling', from: 'right', z: 32, at: 50 }, { fighter: 'emberling', from: 'left', z: 14, at: 90, more: 2 }], whenLeft: 1 },
      ],
    },
    {
      id: 'hulk', at: 2040, knits: 1,
      waves: [
        { spawns: [{ fighter: 'blade', from: 'right', z: 32 }, { fighter: 'emberling', from: 'ground', x: 130, z: 50, at: 60 }] },
        { spawns: [{ fighter: 'emberling', from: 'right', z: 14 }, { fighter: 'knifer', from: 'left', z: 44, at: 40 }, { fighter: 'emberling', from: 'ground', x: 360, z: 50, at: 90, more: 1, hard: true }], whenLeft: 1 },
        { spawns: [{ fighter: 'blade', from: 'left', z: 24 }, { fighter: 'emberling', from: 'right', z: 46, at: 40 }, { fighter: 'knifer', from: 'right', z: 20, at: 90, more: 2 }], whenLeft: 1 },
      ],
    },
    // The Brute by itself, with all the road to learn it on.
    {
      id: 'brute', at: 2900,
      waves: [{ spawns: [{ fighter: 'emberling-brute', from: 'right', z: 32 }, { fighter: 'emberling', from: 'left', z: 18, at: 240, more: 2 }] }],
    },
    {
      id: 'dunes', at: 3440, knits: 1,
      waves: [
        { spawns: [{ fighter: 'emberling', from: 'ground', x: 360, z: 46 }, { fighter: 'emberling', from: 'ground', x: 110, z: 16, at: 40 }] },
        { spawns: [{ fighter: 'blade', from: 'right', z: 30 }, { fighter: 'emberling', from: 'left', z: 50, at: 50, hard: true }, { fighter: 'emberling', from: 'right', z: 12, at: 90, more: 1, hard: true }], whenLeft: 1 },
        { spawns: [{ fighter: 'emberling', from: 'ground', x: 240, z: 54 }, { fighter: 'knifer', from: 'right', z: 24, at: 30 }, { fighter: 'knifer', from: 'left', z: 38, at: 80, more: 1 }, { fighter: 'emberling', from: 'left', z: 12, at: 120, more: 2 }], whenLeft: 1 },
      ],
    },
    // The first blue fire anybody sees comes down on an Emberling, in plain view: behind the players, whom it cannot reach there, and nowhere near a thumb.
    { id: 'lesson', at: 3830, waves: [{ spawns: [{ fighter: 'emberling', from: 'ground', x: 90, z: 34, doomed: 'skyfire' }] }] },
    // The first fight under it. It falls where the elf stands: whoever walks on leaves it to those behind. On Squire it seeks them out by itself.
    {
      id: 'tracks', at: 4360, attackers: 1,
      waves: [
        { spawns: [{ fighter: 'emberling', from: 'right', z: 40 }, { fighter: 'emberling', from: 'right', z: 20, at: 50 }] },
        { spawns: [{ fighter: 'emberling', from: 'left', z: 30 }, { fighter: 'knifer', from: 'right', z: 46, at: 40 }, { fighter: 'knifer', from: 'right', z: 16, at: 80, more: 1 }], whenLeft: 1 },
        { spawns: [{ fighter: 'blade', from: 'right', z: 32 }, { fighter: 'emberling', from: 'left', z: 48, at: 60, more: 1, hard: true }], whenLeft: 1 },
      ],
    },
    {
      id: 'flats', at: 5220,
      waves: [
        { spawns: [{ fighter: 'emberling', from: 'ground', x: 340, z: 20 }, { fighter: 'emberling', from: 'ground', x: 400, z: 46, at: 40 }, { fighter: 'knifer', from: 'left', z: 32, at: 90, more: 1 }] },
        { spawns: [{ fighter: 'blade', from: 'left', z: 40 }, { fighter: 'emberling', from: 'right', z: 24, at: 40 }, { fighter: 'knifer', from: 'right', z: 50, at: 90, more: 2 }], whenLeft: 1 },
        { spawns: [{ fighter: 'emberling', from: 'ground', x: 120, z: 14 }, { fighter: 'blade', from: 'right', z: 34, at: 40, more: 1 }], whenLeft: 1 },
      ],
    },
    // A second Brute, and it has come with company.
    {
      id: 'brute-two', at: 5760,
      waves: [
        { spawns: [{ fighter: 'emberling-brute', from: 'right', z: 30 }, { fighter: 'emberling', from: 'left', z: 48, at: 200 }] },
        { spawns: [{ fighter: 'emberling', from: 'ground', x: 380, z: 16, more: 1, hard: true }, { fighter: 'emberling', from: 'right', z: 50, at: 60, more: 2 }], whenLeft: 1 },
      ],
    },
    { id: 'mountain', at: SKARN.at, boss: 'skarn', waves: [{ spawns: [{ fighter: 'skarn', from: 'ground', x: 340, z: 32 }] }] },
  ],
  things: [
    { thing: 'crate', x: 420, z: 56 },
    { thing: 'barrel', x: 900, z: 12, holds: { kind: 'health', amount: 30 } },
    { thing: 'skiff', x: 1420, z: 52 },
    { thing: 'barrel', x: 1640, z: 14, holds: { kind: 'flask', amount: 1 } },
    { thing: 'crate', x: 1880, z: 56, holds: { kind: 'health', amount: 30 } },
    { thing: 'skiff', x: 2240, z: 50, holds: { kind: 'health', amount: 40 } },
    { thing: 'barrel', x: 2420, z: 12 },
    { thing: 'glass', x: 2820, z: 56 },
    { thing: 'glass', x: 2846, z: 50 },
    { thing: 'glass', x: 3240, z: 12, holds: { kind: 'flask', amount: 1 } },
    { thing: 'glass', x: 3360, z: 54, holds: { kind: 'health', amount: 40 } },
    { thing: 'glass', x: 3600, z: 12 },
    { thing: 'barrel', x: 3880, z: 54, holds: { kind: 'health', amount: 30 } },
    { thing: 'crate', x: 4700, z: 14, holds: { kind: 'flask', amount: 1 } },
    { thing: 'glass', x: 5150, z: 54 },
    { thing: 'barrel', x: 5420, z: 12, holds: { kind: 'flask', amount: 1 } },
    { thing: 'skiff', x: 5700, z: 52, holds: { kind: 'health', amount: 50 } },
    { thing: 'glass', x: 6080, z: 12 },
  ],
  standing: [],
  beacons: [{ id: 'wreck', x: 2600, z: 50 }, { id: 'glass', x: 4940, z: 50 }, { id: 'smoke', x: SKARN.beacon, z: 50, small: true }],
  signs: [
    { x: 520, text: 'RED FIRE BURNS ON. {roll}: GET CLEAR', action: 'roll' },
    { x: 4080, text: 'BLUE RING? {roll}: GET CLEAR', action: 'roll' },
  ],
  hazards: [
    // Then, before anybody has to fight under it, again and again on one place.
    { patch: 'skyfire', every: 150, first: 20, x: 4250, z: 34, between: [3930, 4120] },
    { patch: 'skyfire', every: 250, first: 120, seeks: true, mild: { spares: true }, between: [4200, 4640] },
    { patch: 'skyfire', every: 230, first: 60, seeks: true, mild: { spares: true }, between: [5100, 6080] },
    { patch: 'skyfire', every: 310, first: 170, mild: { seeks: true, every: 560 }, between: [5100, 6080] },
  ],
  tremors: { every: 660, first: 110, falls: [{ at: 0, size: 0.6 }, { at: 78, size: 0.85 }], until: SKARN.at - 240 },
  exit: { x: SKARN.exit },
  backdrop: 'scorched-shore',
  music: 'scorched-shore',
};
