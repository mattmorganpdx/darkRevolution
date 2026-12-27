import type { StageDef } from '../types';

/**
 * GDD §5. Walking it without a fight takes a little over a minute. A Beacon needs 230 clear pixels behind it (`ROAD.lead`):
 * that is where the screen stands when the players go back to it, and encounters before that are over.
 */
export const cinderRoad: StageDef = {
  id: 'cinder-road',
  name: 'The Cinder Road',
  length: 6800,
  start: 60,
  parts: [
    { id: 'edge', name: 'The edge of the wood', from: 0 },
    { id: 'houses', name: 'First houses', from: 1100 },
    { id: 'well', name: 'The well', from: 2400 },
    { id: 'beacon', name: 'The Beacon', from: 3380 },
    { id: 'mill', name: 'The burned mill', from: 3900 },
    { id: 'toll-road', name: 'The toll road', from: 5150 },
    { id: 'gate', name: 'The Tollgate', from: 6320 },
  ],
  // `more: 1` comes on Squire, where they are weak and wait their turn, or against two; `more: 2` against two Squires.
  encounters: [
    // Knifers, two at a time, then three. The first two fights are one attack at a time on Knight too.
    {
      id: 'first', at: 960, attackers: 1,
      waves: [
        { spawns: [{ fighter: 'knifer', from: 'right', z: 40 }, { fighter: 'knifer', from: 'right', z: 18, at: 100 }] },
        { spawns: [{ fighter: 'knifer', from: 'left', z: 30, more: 1 }, { fighter: 'knifer', from: 'right', z: 48, at: 30, more: 2 }], whenLeft: 1 },
      ],
    },
    {
      id: 'houses', at: 1420, attackers: 1,
      waves: [
        { spawns: [{ fighter: 'knifer', from: 'ground', x: 380, z: 30 }, { fighter: 'knifer', from: 'left', z: 46, at: 80 }] },
        { spawns: [{ fighter: 'knifer', from: 'wall', x: 330, z: 54, more: 1 }, { fighter: 'knifer', from: 'ground', x: 130, z: 16, at: 50, more: 1 }], whenLeft: 1 },
        { spawns: [{ fighter: 'knifer', from: 'right', z: 38, more: 1 }, { fighter: 'knifer', from: 'left', z: 20, at: 40, more: 2 }], whenLeft: 1 },
      ],
    },
    {
      id: 'lane', at: 1920,
      waves: [
        { spawns: [{ fighter: 'knifer', from: 'right', z: 20 }, { fighter: 'knifer', from: 'left', z: 44, at: 40 }, { fighter: 'knifer', from: 'ground', x: 240, z: 34, at: 90, more: 1 }] },
        { spawns: [{ fighter: 'knifer', from: 'wall', x: 300, z: 56 }, { fighter: 'knifer', from: 'right', z: 50, at: 40, more: 1 }, { fighter: 'knifer', from: 'left', z: 12, at: 60, more: 2 }], whenLeft: 1 },
      ],
    },
    // One Blade alone, so that its guard can be learned, then two and a Knifer.
    { id: 'well', at: 2420, waves: [{ spawns: [{ fighter: 'blade', from: 'right', z: 32 }] }] },
    {
      id: 'well-two', at: 2880,
      waves: [
        { spawns: [{ fighter: 'blade', from: 'ground', x: 370, z: 44 }, { fighter: 'knifer', from: 'left', z: 20, at: 60 }] },
        { spawns: [{ fighter: 'blade', from: 'right', z: 24 }, { fighter: 'knifer', from: 'wall', x: 140, z: 56, at: 50, more: 1 }], whenLeft: 1 },
        { spawns: [{ fighter: 'blade', from: 'left', z: 40, more: 1 }, { fighter: 'knifer', from: 'right', z: 14, at: 40, more: 1 }, { fighter: 'knifer', from: 'ground', x: 250, z: 52, at: 80, more: 1 }, { fighter: 'blade', from: 'right', z: 30, at: 120, more: 2 }], whenLeft: 1 },
      ],
    },
    // The big fight, in two halves with a breath between.
    {
      id: 'mill-yard', at: 3960, knits: 1,
      waves: [
        { spawns: [{ fighter: 'knifer', from: 'right', z: 44 }, { fighter: 'knifer', from: 'left', z: 20, at: 30 }, { fighter: 'knifer', from: 'right', z: 14, at: 90, more: 1 }] },
        { spawns: [{ fighter: 'blade', from: 'right', z: 30 }, { fighter: 'knifer', from: 'ground', x: 110, z: 48, at: 60, more: 1 }], whenLeft: 1 },
        { spawns: [{ fighter: 'blade', from: 'left', z: 40 }, { fighter: 'knifer', from: 'wall', x: 360, z: 56, at: 60 }, { fighter: 'knifer', from: 'left', z: 12, at: 90, more: 2 }], whenLeft: 1 },
      ],
    },
    {
      id: 'mill', at: 4520, knits: 2,
      waves: [
        { spawns: [{ fighter: 'blade', from: 'right', z: 46 }, { fighter: 'knifer', from: 'left', z: 18, at: 40 }, { fighter: 'knifer', from: 'left', z: 50, at: 90, more: 1 }] },
        { spawns: [{ fighter: 'knifer', from: 'wall', x: 300, z: 56 }, { fighter: 'knifer', from: 'right', z: 16, at: 40, more: 1 }, { fighter: 'knifer', from: 'wall', x: 180, z: 56, at: 80, more: 2 }], whenLeft: 1 },
        { spawns: [{ fighter: 'blade', from: 'ground', x: 120, z: 30 }, { fighter: 'blade', from: 'ground', x: 380, z: 30, at: 90 }, { fighter: 'knifer', from: 'right', z: 50, at: 150, more: 1 }], whenLeft: 1 },
      ],
    },
    // Grusk comes out of the gate, and his guard is there by the time he has shouted (`ENTRANCE` in `crowd.ts`).
    {
      id: 'tollgate', at: 6320, boss: 'grusk',
      waves: [
        {
          spawns: [
            { fighter: 'grusk', from: 'gate', x: 240, z: 40 },
            { fighter: 'blade', from: 'right', z: 54, at: 130 },
            { fighter: 'blade', from: 'left', z: 10, at: 150 },
            { fighter: 'knifer', from: 'right', z: 24, at: 170 },
          ],
        },
      ],
    },
  ],
  things: [
    { thing: 'crate', x: 1130, z: 56 },
    { thing: 'barrel', x: 1330, z: 54 },
    { thing: 'barrel', x: 1352, z: 58, holds: { kind: 'health', amount: 30 } },
    { thing: 'crate', x: 1640, z: 10 },
    { thing: 'barrel', x: 1800, z: 52, holds: { kind: 'flask', amount: 1 } },
    { thing: 'cart', x: 2230, z: 50, holds: { kind: 'health', amount: 40 } },
    { thing: 'barrel', x: 2310, z: 12 },
    { thing: 'crate', x: 2660, z: 56 },
    { thing: 'barrel', x: 2790, z: 14, holds: { kind: 'flask', amount: 1 } },
    { thing: 'crate', x: 3290, z: 54, holds: { kind: 'health', amount: 30 } },
    { thing: 'barrel', x: 3780, z: 56 },
    { thing: 'crate', x: 4180, z: 58 },
    { thing: 'barrel', x: 4440, z: 12, holds: { kind: 'flask', amount: 1 } },
    { thing: 'cart', x: 4500, z: 52, holds: { kind: 'health', amount: 50 } },
    { thing: 'barrel', x: 4860, z: 56, holds: { kind: 'health', amount: 30 } },
    { thing: 'crate', x: 5060, z: 14 },
  ],
  standing: [{ fighter: 'dummy', x: 790, z: 36 }],
  beacons: [
    { id: 'square', x: 3640, z: 50 },
    { id: 'gate', x: 6180, z: 50, small: true },
  ],
  signs: [
    { x: 190, text: '{move}: WALK', action: 'move' },
    { x: 400, text: '{roll}: ROLL AWAY', action: 'roll' },
    // Round the toll-dummy.
    { x: 640, text: '{light}: SWORD', action: 'light' },
    { x: 780, text: '{light} {light} {light} {heavy} BIG FINISH', action: 'slam' },
    { x: 920, text: '{roll} {light} SPEAR LUNGE', action: 'lunge' },
    { x: 1700, text: '{flask}: DRINK A DEWFLASK', action: 'flask' },
    { x: 2290, text: 'HOLD {light} LONG THRUST', action: 'thrust' },
    { x: 3880, text: 'FAITH FULL? {power}: DAWNBURST', action: 'power' },
  ],
  backdrop: 'cinder-road',
  music: 'cinder-road',
};
