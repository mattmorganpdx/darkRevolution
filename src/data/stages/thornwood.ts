import type { SidePlace, StageDef } from '../types';

/** The last screen is the Old Oak's: flat, with nothing on it. */
export const OAK = 6480;
const LENGTH = OAK + 480;

/**
 * The hollow, off the road: a gap between two trunks a few steps past the second Beacon, a hard fight that can be left alone, and what
 * hangs on the stand behind it: the Reaper (GDD §11.2).
 */
const HOLLOW: SidePlace = {
  id: 'hollow',
  name: 'The hollow',
  way: { x: 4590, half: 15 },
  at: LENGTH + 480,
  hint: 'Past the second Beacon pale caps grow in a line.',
  lure: '#a8e06a',
  wakes: 190,
  encounter: {
    id: 'hollow', at: LENGTH + 480, bold: 1,
    waves: [
      { spawns: [{ fighter: 'stumpback', from: 'hidden', x: 292, z: 44 }, { fighter: 'briar', from: 'ground', x: 430, z: 22, at: 40 }, { fighter: 'pikeman', from: 'right', z: 40, at: 90, hard: true }, { fighter: 'bowman', from: 'left', z: 14, at: 130, hard: true }] },
      { spawns: [{ fighter: 'blade', from: 'ground', x: 350, z: 34 }, { fighter: 'twigling', from: 'left', z: 40, at: 20 }, { fighter: 'twigling', from: 'right', z: 14, at: 50 }, { fighter: 'blade', from: 'ground', x: 130, z: 18, at: 80 }, { fighter: 'bowman', from: 'right', z: 52, at: 110, hard: true }], whenLeft: 3 },
      { spawns: [{ fighter: 'stumpback', from: 'hidden', x: 96, z: 50 }, { fighter: 'briar', from: 'right', z: 20, at: 40 }, { fighter: 'twigling', from: 'right', z: 50, at: 90 }, { fighter: 'pikeman', from: 'left', z: 30, at: 120, hard: true }, { fighter: 'twigling', from: 'left', z: 18, at: 150 }, { fighter: 'blade', from: 'ground', x: 380, z: 34, at: 180, hard: true }], whenLeft: 3 },
      { spawns: [{ fighter: 'stumpback', from: 'ground', x: 340, z: 30 }, { fighter: 'stumpback', from: 'ground', x: 120, z: 40, at: 60, hard: true }, { fighter: 'knifer', from: 'left', z: 14, at: 100 }, { fighter: 'briar', from: 'right', z: 48, at: 120, more: 2 }, { fighter: 'knifer', from: 'right', z: 50, at: 140, hard: true }, { fighter: 'pikeman', from: 'right', z: 32, at: 180, hard: true }, { fighter: 'bowman', from: 'left', z: 52, at: 200, hard: true }], whenLeft: 3 },
      { spawns: [{ fighter: 'blade', from: 'ground', x: 240, z: 48, hard: true }, { fighter: 'briar', from: 'left', z: 12, at: 40, hard: true }, { fighter: 'twigling', from: 'right', z: 30, at: 70, hard: true }, { fighter: 'pikeman', from: 'left', z: 40, at: 100, hard: true }, { fighter: 'stumpback', from: 'ground', x: 360, z: 24, at: 120, hard: true }], whenLeft: 4 },
    ],
  },
  stand: { x: 396, z: 54, weapon: 'reaper', leaves: [{ kind: 'sparks', amount: 60 }, { kind: 'health', amount: 50 }, { kind: 'sparks', amount: 60 }] },
};

/**
 * GDD §11.4. A wood grown over an old battlefield. Twiglings first, one alone; then a Briar alone; then a stump that gets up.
 * After that nobody trusts a stump, and most of them are stumps. See `cinder-road.ts` for how a Beacon and `more` work.
 */
export const thornwood: StageDef = {
  id: 'thornwood',
  name: 'The Thornwood',
  // Until the Old Oak is made. Where it goes in `ROAD_OF_STAGES` is between the Barrow Moor and the Scorched Shore.
  length: LENGTH,
  start: 60,
  parts: [
    { id: 'eaves', name: 'The eaves', from: 0 },
    { id: 'lamps', name: 'The rot lamps', from: 1010 },
    { id: 'brambles', name: 'The brambles', from: 2150 },
    { id: 'stumps', name: 'The felled place', from: 3300 },
    { id: 'field', name: 'The old battlefield', from: 4530 },
    { id: 'deep', name: 'The deep wood', from: 5640 },
    { id: 'oak', name: 'The Old Oak', from: OAK + 60 },
  ],
  encounters: [
    // One Twigling alone, and then two.
    {
      id: 'first-twigs', at: 540, attackers: 1,
      waves: [
        { spawns: [{ fighter: 'twigling', from: 'right', z: 32 }] },
        { spawns: [{ fighter: 'twigling', from: 'right', z: 18 }, { fighter: 'twigling', from: 'left', z: 46, at: 60 }, { fighter: 'twigling', from: 'right', z: 50, at: 110 }] },
      ],
    },
    {
      id: 'pack', at: 1060, attackers: 1,
      waves: [
        { spawns: [{ fighter: 'twigling', from: 'ground', x: 340, z: 20 }, { fighter: 'twigling', from: 'ground', x: 400, z: 46, at: 30 }, { fighter: 'twigling', from: 'left', z: 32, at: 80 }] },
        { spawns: [{ fighter: 'knifer', from: 'right', z: 40 }, { fighter: 'twigling', from: 'right', z: 14, at: 50 }, { fighter: 'twigling', from: 'left', z: 50, at: 80, more: 1 }, { fighter: 'knifer', from: 'left', z: 24, at: 120, more: 2 }], whenLeft: 1 },
        { spawns: [{ fighter: 'twigling', from: 'ground', x: 120, z: 18 }, { fighter: 'twigling', from: 'right', z: 32, at: 20 }, { fighter: 'twigling', from: 'ground', x: 370, z: 52, at: 50 }, { fighter: 'twigling', from: 'left', z: 44, at: 100, more: 1 }], whenLeft: 1 },
      ],
    },
    // The dead of the old battle, held up by the roots.
    {
      id: 'roots', at: 1580,
      waves: [
        { spawns: [{ fighter: 'blade', from: 'ground', x: 350, z: 36 }, { fighter: 'twigling', from: 'right', z: 14, at: 70 }] },
        { spawns: [{ fighter: 'knifer', from: 'ground', x: 120, z: 44 }, { fighter: 'twigling', from: 'left', z: 20, at: 40 }, { fighter: 'twigling', from: 'right', z: 50, at: 80, more: 1 }, { fighter: 'blade', from: 'ground', x: 390, z: 30, at: 120, more: 2 }], whenLeft: 1 },
        { spawns: [{ fighter: 'blade', from: 'ground', x: 110, z: 26 }, { fighter: 'knifer', from: 'right', z: 46, at: 40 }, { fighter: 'twigling', from: 'right', z: 16, at: 80 }], whenLeft: 1 },
      ],
    },
    // One Briar alone.
    { id: 'briar', at: 2260, waves: [{ spawns: [{ fighter: 'briar', from: 'right', z: 32 }] }] },
    {
      id: 'briars', at: 2760,
      waves: [
        { spawns: [{ fighter: 'briar', from: 'right', z: 44 }, { fighter: 'knifer', from: 'left', z: 20, at: 60 }] },
        { spawns: [{ fighter: 'briar', from: 'ground', x: 100, z: 24 }, { fighter: 'twigling', from: 'right', z: 40, at: 40 }, { fighter: 'twigling', from: 'right', z: 12, at: 70, more: 1 }], whenLeft: 1 },
        { spawns: [{ fighter: 'blade', from: 'right', z: 32 }, { fighter: 'briar', from: 'left', z: 48, at: 60 }, { fighter: 'knifer', from: 'right', z: 14, at: 110, more: 2 }], whenLeft: 1 },
      ],
    },
    // One Stumpback alone, among three stumps that are only that.
    { id: 'stumpback', at: 3560, waves: [{ spawns: [{ fighter: 'stumpback', from: 'hidden', x: 306, z: 40 }] }] },
    {
      id: 'stumps', at: 4060,
      waves: [
        { spawns: [{ fighter: 'twigling', from: 'right', z: 20 }, { fighter: 'knifer', from: 'left', z: 40, at: 40 }, { fighter: 'twigling', from: 'right', z: 48, at: 70, more: 1 }] },
        { spawns: [{ fighter: 'stumpback', from: 'hidden', x: 372, z: 18 }, { fighter: 'twigling', from: 'left', z: 30, at: 60 }, { fighter: 'twigling', from: 'left', z: 50, at: 100, more: 2 }], whenLeft: 1 },
        { spawns: [{ fighter: 'briar', from: 'right', z: 34 }, { fighter: 'blade', from: 'left', z: 24, at: 50 }, { fighter: 'twigling', from: 'right', z: 52, at: 80, more: 1 }], whenLeft: 1 },
      ],
    },
    // The big fight, in two halves: everybody the old battle left.
    {
      id: 'field', at: 4640, knits: 1,
      waves: [
        { spawns: [{ fighter: 'blade', from: 'ground', x: 340, z: 44 }, { fighter: 'knifer', from: 'ground', x: 120, z: 22, at: 50 }] },
        { spawns: [{ fighter: 'briar', from: 'right', z: 30 }, { fighter: 'blade', from: 'ground', x: 130, z: 48, at: 60 }, { fighter: 'knifer', from: 'ground', x: 380, z: 14, at: 100, more: 1 }], whenLeft: 1 },
        { spawns: [{ fighter: 'pikeman', from: 'right', z: 36 }, { fighter: 'twigling', from: 'left', z: 18, at: 50 }, { fighter: 'twigling', from: 'left', z: 48, at: 90, more: 2 }], whenLeft: 1 },
      ],
    },
    {
      id: 'graves', at: 5140, knits: 1,
      waves: [
        { spawns: [{ fighter: 'bowman', from: 'right', z: 44 }, { fighter: 'stumpback', from: 'hidden', x: 318, z: 30 }] },
        { spawns: [{ fighter: 'blade', from: 'ground', x: 120, z: 26 }, { fighter: 'twigling', from: 'right', z: 50, at: 40 }, { fighter: 'twigling', from: 'left', z: 12, at: 80, more: 1 }, { fighter: 'bowman', from: 'left', z: 46, at: 120, more: 2 }], whenLeft: 1 },
        { spawns: [{ fighter: 'briar', from: 'right', z: 20 }, { fighter: 'pikeman', from: 'left', z: 40, at: 40 }, { fighter: 'twigling', from: 'right', z: 48, at: 90 }], whenLeft: 1 },
      ],
    },
    {
      id: 'thicket', at: 5700,
      waves: [
        { spawns: [{ fighter: 'twigling', from: 'right', z: 18 }, { fighter: 'twigling', from: 'left', z: 46, at: 30 }, { fighter: 'briar', from: 'right', z: 36, at: 60 }, { fighter: 'twigling', from: 'left', z: 16, at: 100, more: 1 }] },
        { spawns: [{ fighter: 'stumpback', from: 'hidden', x: 110, z: 44 }, { fighter: 'briar', from: 'left', z: 20, at: 70 }, { fighter: 'twigling', from: 'right', z: 30, at: 100 }, { fighter: 'twigling', from: 'right', z: 50, at: 130, more: 2 }], whenLeft: 1 },
        { spawns: [{ fighter: 'blade', from: 'ground', x: 360, z: 30 }, { fighter: 'twigling', from: 'left', z: 14, at: 30 }, { fighter: 'twigling', from: 'right', z: 46, at: 60 }, { fighter: 'knifer', from: 'left', z: 50, at: 100, more: 1 }], whenLeft: 1 },
      ],
    },
    { id: 'oak', at: OAK, boss: 'harrowroot', waves: [{ spawns: [{ fighter: 'harrowroot', from: 'right', z: 32 }] }] },
  ],
  things: [
    { thing: 'stump', x: 380, z: 54 },
    { thing: 'bramble', x: 470, z: 10 },
    { thing: 'bramble', x: 900, z: 56, holds: { kind: 'health', amount: 30 } },
    { thing: 'stump', x: 1290, z: 56 },
    { thing: 'urn', x: 1500, z: 12, holds: { kind: 'flask', amount: 1 } },
    { thing: 'bramble', x: 1960, z: 55, holds: { kind: 'health', amount: 40 } },
    { thing: 'stump', x: 2520, z: 12 },
    { thing: 'bramble', x: 2680, z: 56, holds: { kind: 'health', amount: 30 } },
    { thing: 'urn', x: 3230, z: 55, holds: { kind: 'flask', amount: 1 } },
    { thing: 'stump', x: 3480, z: 14 },
    { thing: 'stump', x: 3700, z: 54 },
    { thing: 'stump', x: 3990, z: 20 },
    { thing: 'urn', x: 4040, z: 56, holds: { kind: 'health', amount: 50 } },
    { thing: 'stump', x: 4190, z: 50 },
    { thing: 'stump', x: 4330, z: 12 },
    { thing: 'stump', x: 4820, z: 54 },
    { thing: 'urn', x: 5080, z: 55, holds: { kind: 'health', amount: 50 } },
    { thing: 'bramble', x: 5110, z: 58 },
    { thing: 'stump', x: 5250, z: 52 },
    { thing: 'stump', x: 5560, z: 12 },
    { thing: 'urn', x: 5640, z: 56, holds: { kind: 'flask', amount: 1 } },
    { thing: 'stump', x: 6010, z: 14 },
    { thing: 'stump', x: 6100, z: 54 },
    { thing: 'bramble', x: 6200, z: 57, holds: { kind: 'health', amount: 40 } },
  ],
  standing: [],
  beacons: [
    { id: 'lamps', x: 2080, z: 50 },
    { id: 'stumps', x: 4480, z: 50 },
    { id: 'oak', x: 6320, z: 50, small: true },
  ],
  // All three stay: what they say is wanted more than once.
  signs: [
    { x: 690, text: 'HELD? {light} SHAKES IT OFF' },
    { x: 2420, text: '{move}: KEEP OUT OF THE THORNS' },
    { x: 3640, text: '{light}: STRIKE STUMPS. SOME GET UP' },
  ],
  sides: [HOLLOW],
  backdrop: 'thornwood',
  colours: { sky: '#0d1512', far: '#1d2b24', verge: '#0a0f0b', road: '#2d2f27', roadLit: '#3b3d31', light: '#c9d6c0' },
  music: 'thornwood',
};
