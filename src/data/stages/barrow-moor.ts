import type { SidePlace, StageDef, ThingPlace } from '../types';

/**
 * The five stones of the ring, where Varn waits. Their ids, and their places from the left of its screen (`RING`), are
 * what his fight stands on, as in `stone-ring.ts`: a few pixels across the road are worth twenty wins in a hundred to
 * somebody who only mashes. Three at the far side and two at the near, with a lane down the middle that no stone guards.
 */
export const RING = 6520;
const RING_STONES: ThingPlace[] = [
  { id: 'ring-1', thing: 'stone', x: RING + 88, z: 46 },
  { id: 'ring-2', thing: 'stone', x: RING + 164, z: 16 },
  { id: 'ring-3', thing: 'stone', x: RING + 242, z: 48 },
  { id: 'ring-4', thing: 'stone', x: RING + 320, z: 18 },
  { id: 'ring-5', thing: 'stone', x: RING + 396, z: 44 },
];

const LENGTH = RING + 480;

/**
 * The open barrow, off the road: one of the mounds has its door open. It is a few steps past the last Beacon, so that whoever
 * falls in it is soon there again, and whoever wins has the rack beside him before the rider. Fangs hang in it (GDD §11.2).
 */
const OPEN_BARROW: SidePlace = {
  id: 'open-barrow',
  name: 'The open barrow',
  way: { x: 6450, half: 15 },
  at: LENGTH + 480,
  hint: 'Past the last Beacon one barrow stands open.',
  lure: '#7fe0a4',
  wakes: 180,
  encounter: {
    id: 'open-barrow', at: LENGTH + 480, bold: 1,
    waves: [
      { spawns: [{ fighter: 'blade', from: 'ground', x: 330, z: 40 }, { fighter: 'knifer', from: 'ground', x: 400, z: 16, at: 30 }, { fighter: 'knifer', from: 'ground', x: 90, z: 48, at: 70 }, { fighter: 'bowman', from: 'right', z: 30, at: 90, hard: true }, { fighter: 'pikeman', from: 'left', z: 34, at: 120, hard: true }, { fighter: 'bowman', from: 'left', z: 10, at: 150, hard: true }] },
      { spawns: [{ fighter: 'pikeman', from: 'right', z: 36 }, { fighter: 'knifer', from: 'left', z: 14, at: 40 }, { fighter: 'blade', from: 'ground', x: 120, z: 26, at: 70 }, { fighter: 'pikeman', from: 'left', z: 50, at: 90, hard: true }, { fighter: 'blade', from: 'ground', x: 380, z: 12, at: 120, hard: true }, { fighter: 'bowman', from: 'right', z: 20, at: 150, hard: true }], whenLeft: 4 },
      { spawns: [{ fighter: 'blade', from: 'ground', x: 370, z: 20 }, { fighter: 'blade', from: 'ground', x: 110, z: 44, at: 40 }, { fighter: 'knifer', from: 'right', z: 52, at: 80 }, { fighter: 'pikeman', from: 'left', z: 30, at: 100 }, { fighter: 'pikeman', from: 'right', z: 40, at: 130, hard: true }, { fighter: 'knifer', from: 'left', z: 12, at: 150, more: 2 }, { fighter: 'bowman', from: 'left', z: 10, at: 170, hard: true }], whenLeft: 4 },
      { spawns: [{ fighter: 'blade', from: 'ground', x: 240, z: 50, hard: true }, { fighter: 'pikeman', from: 'ground', x: 350, z: 24, at: 40, hard: true }, { fighter: 'blade', from: 'ground', x: 110, z: 16, at: 70, hard: true }, { fighter: 'pikeman', from: 'left', z: 40, at: 100, hard: true }, { fighter: 'bowman', from: 'right', z: 48, at: 130, hard: true }, { fighter: 'knifer', from: 'right', z: 18, at: 150, hard: true }], whenLeft: 4 },
    ],
  },
  stand: { x: 396, z: 54, weapon: 'fangs', leaves: [{ kind: 'sparks', amount: 60 }, { kind: 'health', amount: 60 }, { kind: 'sparks', amount: 60 }] },
};

/** GDD §7.3. The stones on the way teach what the ring asks: get one between you and trouble. See `cinder-road.ts` for how a Beacon and `more` work. */
export const barrowMoor: StageDef = {
  id: 'barrow-moor',
  name: 'The Barrow Moor',
  length: LENGTH,
  start: 60,
  parts: [
    { id: 'lanterns', name: 'The lantern road', from: 0 },
    { id: 'stones', name: 'The first stones', from: 1040 },
    { id: 'hollow', name: 'The hollow', from: 2100 },
    { id: 'pikes', name: 'The pike field', from: 2640 },
    { id: 'barrows', name: 'The barrows', from: 3760 },
    { id: 'high-moor', name: 'The high moor', from: 4760 },
    { id: 'ring-road', name: 'The ring road', from: 5960 },
    { id: 'ring', name: 'The ring of stones', from: RING + 60 },
  ],
  encounters: [
    // Old friends first.
    {
      id: 'crossing', at: 560,
      waves: [
        { spawns: [{ fighter: 'knifer', from: 'right', z: 40 }, { fighter: 'knifer', from: 'left', z: 18, at: 60 }] },
        { spawns: [{ fighter: 'blade', from: 'ground', x: 350, z: 34 }, { fighter: 'knifer', from: 'right', z: 14, at: 60, more: 1 }, { fighter: 'knifer', from: 'left', z: 50, at: 90, more: 2 }], whenLeft: 1 },
      ],
    },
    // One Bowman alone, with a stone between him and the way in.
    { id: 'bowman', at: 1100, waves: [{ spawns: [{ fighter: 'bowman', from: 'right', z: 32 }] }] },
    {
      id: 'bowmen', at: 1580,
      waves: [
        { spawns: [{ fighter: 'bowman', from: 'right', z: 44 }, { fighter: 'knifer', from: 'left', z: 20, at: 50 }] },
        { spawns: [{ fighter: 'bowman', from: 'left', z: 24 }, { fighter: 'knifer', from: 'right', z: 40, at: 40 }, { fighter: 'knifer', from: 'ground', x: 300, z: 12, at: 80, more: 1 }], whenLeft: 1 },
        { spawns: [{ fighter: 'bowman', from: 'right', z: 16 }, { fighter: 'bowman', from: 'left', z: 48, at: 70, more: 1 }, { fighter: 'knifer', from: 'right', z: 54, at: 110, more: 2 }], whenLeft: 1 },
      ],
    },
    // One Pikeman alone, with a stone for his pike to catch on.
    { id: 'pikeman', at: 2660, waves: [{ spawns: [{ fighter: 'pikeman', from: 'right', z: 32 }] }] },
    {
      id: 'pikes', at: 3180,
      waves: [
        { spawns: [{ fighter: 'pikeman', from: 'right', z: 26 }, { fighter: 'knifer', from: 'left', z: 44, at: 60 }] },
        { spawns: [{ fighter: 'pikeman', from: 'left', z: 40 }, { fighter: 'knifer', from: 'ground', x: 340, z: 14, at: 60, more: 1 }, { fighter: 'knifer', from: 'right', z: 50, at: 90, more: 2 }], whenLeft: 1 },
        { spawns: [{ fighter: 'pikeman', from: 'ground', x: 370, z: 32 }, { fighter: 'bowman', from: 'right', z: 50, at: 50 }], whenLeft: 1 },
      ],
    },
    // The big fight, in two halves: everybody the moor has, up out of the mounds.
    {
      id: 'barrows', at: 3780, knits: 1,
      waves: [
        { spawns: [{ fighter: 'blade', from: 'ground', x: 350, z: 46 }, { fighter: 'knifer', from: 'ground', x: 120, z: 24, at: 50 }] },
        { spawns: [{ fighter: 'bowman', from: 'right', z: 30 }, { fighter: 'knifer', from: 'left', z: 48, at: 40 }, { fighter: 'blade', from: 'ground', x: 130, z: 16, at: 90, more: 1 }], whenLeft: 1 },
        { spawns: [{ fighter: 'pikeman', from: 'ground', x: 360, z: 36 }, { fighter: 'bowman', from: 'left', z: 20, at: 80, more: 2 }], whenLeft: 1 },
      ],
    },
    {
      id: 'mounds', at: 4260, knits: 2,
      waves: [
        { spawns: [{ fighter: 'pikeman', from: 'right', z: 40 }, { fighter: 'bowman', from: 'right', z: 14, at: 60 }] },
        { spawns: [{ fighter: 'blade', from: 'ground', x: 110, z: 40 }, { fighter: 'knifer', from: 'ground', x: 380, z: 20, at: 50 }, { fighter: 'knifer', from: 'left', z: 52, at: 90, more: 1 }], whenLeft: 1 },
      ],
    },
    {
      id: 'high-moor', at: 4900,
      waves: [
        { spawns: [{ fighter: 'bowman', from: 'right', z: 46 }, { fighter: 'bowman', from: 'left', z: 18, at: 60 }, { fighter: 'knifer', from: 'right', z: 26, at: 90, more: 1 }] },
        { spawns: [{ fighter: 'blade', from: 'right', z: 32 }, { fighter: 'knifer', from: 'left', z: 48, at: 50 }, { fighter: 'knifer', from: 'right', z: 12, at: 90, more: 2 }], whenLeft: 1 },
      ],
    },
    // A pike on either side: the last lesson before the rider.
    {
      id: 'two-pikes', at: 5420,
      waves: [
        { spawns: [{ fighter: 'pikeman', from: 'right', z: 44 }, { fighter: 'pikeman', from: 'left', z: 20, at: 70 }] },
        { spawns: [{ fighter: 'bowman', from: 'right', z: 30 }, { fighter: 'blade', from: 'left', z: 40, at: 60 }, { fighter: 'bowman', from: 'left', z: 12, at: 100, more: 1 }], whenLeft: 1 },
      ],
    },
    { id: 'rider', at: RING, boss: 'varn', music: 'rider', waves: [{ spawns: [{ fighter: 'varn', from: 'right', z: 32 }] }] },
  ],
  things: [
    { thing: 'crate', x: 430, z: 56 },
    { thing: 'barrel', x: 500, z: 12 },
    { thing: 'barrel', x: 980, z: 54, holds: { kind: 'health', amount: 30 } },
    { thing: 'stone', x: 1310, z: 32 },
    { thing: 'urn', x: 1530, z: 56, holds: { kind: 'flask', amount: 1 } },
    { thing: 'stone', x: 1720, z: 46 },
    { thing: 'stone', x: 1900, z: 18 },
    { thing: 'urn', x: 2060, z: 56, holds: { kind: 'health', amount: 40 } },
    { thing: 'urn', x: 2560, z: 10 },
    { thing: 'stone', x: 2880, z: 32 },
    { thing: 'crate', x: 3120, z: 56, holds: { kind: 'health', amount: 30 } },
    { thing: 'stone', x: 3320, z: 16 },
    { thing: 'stone', x: 3510, z: 48 },
    { thing: 'urn', x: 3690, z: 54, holds: { kind: 'flask', amount: 1 } },
    { thing: 'urn', x: 3722, z: 57 },
    { thing: 'stone', x: 4020, z: 46 },
    { thing: 'urn', x: 4240, z: 56, holds: { kind: 'health', amount: 50 } },
    { thing: 'stone', x: 4400, z: 18 },
    { thing: 'stone', x: 4590, z: 46 },
    { thing: 'urn', x: 5080, z: 56 },
    { thing: 'stone', x: 5130, z: 18 },
    { thing: 'cart', x: 5380, z: 52, holds: { kind: 'health', amount: 50 } },
    { thing: 'stone', x: 5560, z: 46 },
    { thing: 'stone', x: 5760, z: 18 },
    { thing: 'urn', x: 5930, z: 54, holds: { kind: 'flask', amount: 1 } },
    ...RING_STONES,
  ],
  standing: [],
  beacons: [
    { id: 'edge', x: 2380, z: 50 },
    { id: 'barrow', x: 4980, z: 50 },
    { id: 'ring', x: 6340, z: 50, small: true },
  ],
  signs: [
    { x: 1180, text: '{roll}: DODGE THE ARROW', action: 'roll' },
    // These two stay: what they say is not one key.
    { x: 1330, text: '{move}: HIDE BEHIND A STONE' },
    { x: 2790, text: '{move}: WALK ROUND THE PIKE' },
  ],
  sides: [OPEN_BARROW],
  horns: [2190, 6010],
  backdrop: 'barrow-moor',
  colours: { sky: '#101a2c', far: '#24344a', verge: '#0a0f16', road: '#2c3842', roadLit: '#3a4854', light: '#c6d4e4' },
  music: 'barrow-moor',
};
