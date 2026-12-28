import type { HazardPlace, SidePlace, StageDef } from '../types';

const LENGTH = 8100;

/**
 * The last screen, which is the Marrow King's. Places are from its left edge. Nothing else of the stage is in it: no things,
 * no vents. He goes by the middle of the locked screen himself: these are here to keep the room clear for him.
 */
export const HEART_CHAMBER = { from: LENGTH - 480, width: 480, reins: [100, 240, 380], seat: { x: 240, z: 64 } } as const;

/** Vents in a row that breathe one after another, the first of them so many steps in. All have the same time, so the pattern never changes. */
const vents = (every: number, places: ReadonlyArray<readonly [x: number, z: number, first: number]>): HazardPlace[] => places.map(([x, z, first]) => ({ patch: 'vent', every, first, x, z }));

/**
 * The split in the wall, off the road, a few steps past the Beacon before the furnace. Behind it is where the chains were
 * made, and the Chainstar hangs over the cold anvil (GDD §11.2).
 */
const CHAIN_FORGE: SidePlace = {
  id: 'chain-forge',
  name: 'The chain forge',
  way: { x: 4300, half: 15 },
  at: LENGTH + 480,
  hint: 'Past the second Beacon the wall is split.',
  lure: '#ffb45a',
  wakes: 180,
  encounter: {
    id: 'chain-forge', at: LENGTH + 480, bold: 1,
    waves: [
      { spawns: [{ fighter: 'marrowbound', from: 'bound', x: 330, z: 64 }, { fighter: 'knifer', from: 'left', z: 20, at: 50 }, { fighter: 'emberling', from: 'right', z: 40, at: 80, hard: true }, { fighter: 'blade', from: 'left', z: 44, at: 110, hard: true }, { fighter: 'bowman', from: 'right', z: 12, at: 140, hard: true }] },
      { spawns: [{ fighter: 'emberling', from: 'right', z: 18 }, { fighter: 'blade', from: 'ground', x: 120, z: 44, at: 40 }, { fighter: 'emberling', from: 'left', z: 50, at: 90 }, { fighter: 'emberling-brute', from: 'right', z: 30, at: 110, hard: true }, { fighter: 'bowman', from: 'left', z: 32, at: 150 }], whenLeft: 3 },
      { spawns: [{ fighter: 'marrowbound', from: 'bound', x: 130, z: 64 }, { fighter: 'blade', from: 'right', z: 24, at: 40 }, { fighter: 'marrowbound', from: 'bound', x: 446, z: 64, at: 80, hard: true }, { fighter: 'knifer', from: 'right', z: 50, at: 110 }, { fighter: 'pikeman', from: 'left', z: 30, at: 140, hard: true }, { fighter: 'emberling', from: 'left', z: 12, at: 160, more: 2 }, { fighter: 'emberling', from: 'right', z: 36, at: 180, hard: true }], whenLeft: 3 },
      { spawns: [{ fighter: 'emberling-brute', from: 'left', z: 40, hard: true }, { fighter: 'bowman', from: 'right', z: 14, at: 40, hard: true }, { fighter: 'blade', from: 'right', z: 48, at: 80, hard: true }], whenLeft: 3 },
    ],
  },
  stand: { x: 396, z: 54, weapon: 'chainstar', leaves: [{ kind: 'sparks', amount: 60 }, { kind: 'health', amount: 60 }, { kind: 'sparks', amount: 60 }] },
};

/** GDD §7.5. It begins just inside the jaw that the players walked into. */
export const insideTheMountain: StageDef = {
  id: 'inside-the-mountain',
  name: 'Inside the Mountain',
  length: LENGTH,
  start: 60,
  parts: [
    { id: 'jaw', name: 'The jaw', from: 0, beat: 118 },
    { id: 'throat', name: 'The throat', from: 760, beat: 112 },
    { id: 'ribs', name: 'The hall of ribs', from: 2160, beat: 100 },
    { id: 'spine', name: 'Under the spine', from: 3200, beat: 90 },
    { id: 'furnace', name: 'The furnace', from: 4240, beat: 80 },
    { id: 'bellows', name: 'The bellows', from: 5300, beat: 72 },
    { id: 'vein', name: 'The long vein', from: 6420, beat: 64 },
    { id: 'door', name: 'The last door', from: 6950, beat: 59 },
    { id: 'heart', name: 'The heart', from: 7440, beat: 54 },
  ],
  // As on the Cinder Road, but nobody comes on top for one Squire: it is long from Beacon to Beacon here. So `more: 1` is `hard` too, and is for two Knights.
  encounters: [
    // One Marrowbound and nobody else, so that its chain can be learned.
    { id: 'first-bound', at: 560, waves: [{ spawns: [{ fighter: 'marrowbound', from: 'bound', x: 350, z: 64 }] }] },
    {
      id: 'throat', at: 1060,
      waves: [
        { spawns: [{ fighter: 'emberling', from: 'right', z: 40 }, { fighter: 'knifer', from: 'left', z: 18, at: 50 }] },
        { spawns: [{ fighter: 'marrowbound', from: 'bound', x: 150, z: 64 }, { fighter: 'emberling', from: 'right', z: 20, at: 80, more: 1, hard: true }], whenLeft: 1 },
      ],
    },
    {
      id: 'gullet', at: 1560,
      waves: [
        { spawns: [{ fighter: 'blade', from: 'right', z: 36 }, { fighter: 'bowman', from: 'right', z: 14, at: 70 }] },
        { spawns: [{ fighter: 'marrowbound', from: 'bound', x: 330, z: 64 }, { fighter: 'knifer', from: 'left', z: 44, at: 40 }, { fighter: 'knifer', from: 'left', z: 12, at: 90, more: 2 }], whenLeft: 1 },
      ],
    },
    {
      id: 'ribs', at: 2280, knits: 1,
      waves: [
        { spawns: [{ fighter: 'marrowbound', from: 'bound', x: 120, z: 64 }, { fighter: 'pikeman', from: 'right', z: 30, at: 40 }] },
        { spawns: [{ fighter: 'emberling', from: 'right', z: 48 }, { fighter: 'emberling', from: 'left', z: 16, at: 50, hard: true }, { fighter: 'knifer', from: 'wall', x: 260, z: 56, at: 90, more: 1, hard: true }], whenLeft: 1 },
      ],
    },
    {
      id: 'hall', at: 2760, knits: 1,
      waves: [
        { spawns: [{ fighter: 'blade', from: 'left', z: 24 }, { fighter: 'knifer', from: 'wall', x: 340, z: 56, at: 40 }, { fighter: 'bowman', from: 'right', z: 40, at: 80, hard: true }] },
        { spawns: [{ fighter: 'pikeman', from: 'right', z: 20 }, { fighter: 'knifer', from: 'wall', x: 140, z: 56, at: 50 }, { fighter: 'emberling', from: 'left', z: 46, at: 100, more: 1, hard: true }], whenLeft: 1 },
      ],
    },
    // Two of them, whose chains cross.
    {
      id: 'spine', at: 3320, knits: 1,
      waves: [
        { spawns: [{ fighter: 'marrowbound', from: 'bound', x: 130, z: 64 }, { fighter: 'marrowbound', from: 'bound', x: 370, z: 64, at: 90 }] },
        { spawns: [{ fighter: 'bowman', from: 'right', z: 44 }, { fighter: 'blade', from: 'left', z: 24, at: 60 }, { fighter: 'knifer', from: 'wall', x: 240, z: 56, at: 100, hard: true }, { fighter: 'emberling', from: 'right', z: 12, at: 140, more: 1, hard: true }], whenLeft: 2 },
        { spawns: [{ fighter: 'pikeman', from: 'left', z: 40 }, { fighter: 'knifer', from: 'right', z: 20, at: 40 }], whenLeft: 1 },
      ],
    },
    // Vents all through this one. They burn whoever stands there.
    {
      id: 'furnace', at: 4360,
      waves: [
        { spawns: [{ fighter: 'emberling', from: 'right', z: 20 }, { fighter: 'emberling', from: 'left', z: 46, at: 60 }, { fighter: 'knifer', from: 'wall', x: 330, z: 56, at: 110, more: 1, hard: true }] },
        { spawns: [{ fighter: 'pikeman', from: 'right', z: 36 }, { fighter: 'knifer', from: 'left', z: 14, at: 50, hard: true }, { fighter: 'blade', from: 'right', z: 12, at: 100 }], whenLeft: 2 },
      ],
    },
    // What the King will ask: a mouth breathes across the floor in the middle of a fight, and its chain is there to be cut.
    {
      id: 'bellows', at: 5640, knits: 1,
      waves: [
        { spawns: [{ fighter: 'blade', from: 'right', z: 20 }, { fighter: 'emberling', from: 'right', z: 48, at: 60 }] },
        { spawns: [{ fighter: 'marrowbound', from: 'bound', x: 390, z: 64 }, { fighter: 'knifer', from: 'left', z: 12, at: 60 }, { fighter: 'bowman', from: 'left', z: 30, at: 120, more: 1, hard: true }], whenLeft: 1 },
      ],
    },
    // The two hardest on the road: all that there is.
    {
      id: 'vein', at: 6480, knits: 1,
      waves: [
        { spawns: [{ fighter: 'marrowbound', from: 'bound', x: 130, z: 64 }, { fighter: 'blade', from: 'right', z: 28, at: 30 }, { fighter: 'knifer', from: 'left', z: 12, at: 90, hard: true }] },
        { spawns: [{ fighter: 'pikeman', from: 'right', z: 44 }, { fighter: 'emberling', from: 'left', z: 14, at: 50 }, { fighter: 'emberling', from: 'right', z: 20, at: 100, more: 1, hard: true }], whenLeft: 2 },
        { spawns: [{ fighter: 'blade', from: 'left', z: 46 }, { fighter: 'bowman', from: 'right', z: 24, at: 40, hard: true }, { fighter: 'knifer', from: 'wall', x: 300, z: 56, at: 90 }], whenLeft: 1 },
      ],
    },
    {
      id: 'last-door', at: 6980, knits: 2,
      waves: [
        { spawns: [{ fighter: 'bowman', from: 'right', z: 20, hard: true }, { fighter: 'pikeman', from: 'right', z: 46, at: 40 }, { fighter: 'knifer', from: 'wall', x: 150, z: 56, at: 80 }] },
        { spawns: [{ fighter: 'emberling', from: 'left', z: 40 }, { fighter: 'blade', from: 'ground', x: 120, z: 30, at: 60, hard: true }, { fighter: 'emberling', from: 'right', z: 14, at: 110, more: 1, hard: true }], whenLeft: 2 },
        { spawns: [{ fighter: 'marrowbound', from: 'bound', x: 370, z: 64 }, { fighter: 'marrowbound', from: 'bound', x: 110, z: 64, at: 80, hard: true }, { fighter: 'knifer', from: 'wall', x: 240, z: 56, at: 150 }], whenLeft: 1 },
      ],
    },
    { id: 'heart', at: HEART_CHAMBER.from, boss: 'marrow-king', waves: [{ spawns: [{ fighter: 'marrow-king', from: 'seat', z: HEART_CHAMBER.seat.z }] }] },
  ],
  things: [
    { thing: 'barrel', x: 420, z: 54 },
    { thing: 'crate', x: 980, z: 56, holds: { kind: 'health', amount: 30 } },
    { thing: 'barrel', x: 1480, z: 12 },
    { thing: 'barrel', x: 1505, z: 16, holds: { kind: 'flask', amount: 1 } },
    { thing: 'crate', x: 2220, z: 54 },
    { thing: 'barrel', x: 2700, z: 14, holds: { kind: 'health', amount: 30 } },
    { thing: 'cart', x: 3230, z: 50, holds: { kind: 'health', amount: 40 } },
    { thing: 'barrel', x: 3260, z: 12, holds: { kind: 'flask', amount: 1 } },
    { thing: 'crate', x: 3880, z: 56 },
    { thing: 'barrel', x: 4880, z: 56, holds: { kind: 'health', amount: 40 } },
    // On the road with nobody about, and then in a fight.
    { thing: 'chain', x: 5180, z: 32, id: 'first-mouth' },
    { thing: 'crate', x: 5580, z: 12, holds: { kind: 'flask', amount: 1 } },
    { thing: 'chain', x: 5760, z: 32, id: 'second-mouth' },
    { thing: 'barrel', x: 6160, z: 56, holds: { kind: 'health', amount: 50 } },
    { thing: 'cart', x: 6400, z: 50, holds: { kind: 'health', amount: 40 } },
    { thing: 'barrel', x: 6930, z: 12, holds: { kind: 'flask', amount: 1 } },
  ],
  standing: [],
  beacons: [
    { id: 'ribs', x: 2110, z: 50 },
    { id: 'furnace', x: 4180, z: 50 },
    { id: 'heart', x: 7520, z: 50, small: true },
  ],
  signs: [{ x: 5100, text: '{light}: CUT THE BLACK CHAIN', action: 'light' }],
  sides: [CHAIN_FORGE],
  hazards: [
    ...vents(240, [[4470, 46, 60], [4590, 18, 140], [4710, 46, 220]]),
    ...vents(240, [[4960, 20, 60], [5020, 46, 180]]),
    // Each begins as it comes into sight, so that it is seen to breathe before anybody can have cut its chain.
    { patch: 'breath', every: 236, first: 1, x: 5320, z: 32, between: [4800, LENGTH], until: 'first-mouth' },
    { patch: 'breath', every: 260, first: 1, x: 5930, z: 32, between: [5500, LENGTH], until: 'second-mouth' },
    ...vents(240, [[6290, 18, 60], [6340, 46, 180]]),
  ],
  backdrop: 'inside-the-mountain',
  colours: { sky: '#120509', far: '#3a1216', verge: '#080305', road: '#33201f', roadLit: '#4a2d2a', light: '#f7cdbf' },
  music: 'inside-the-mountain',
};
