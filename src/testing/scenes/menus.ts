import type { Journey, SavedRun } from '../../core/types';
import { FIRST_STAGE, stages } from '../../data/stages';
import type { Scene } from './types';

const best = { 'cinder-road:squire': { time: 23_400, falls: 2, combo: 31, sparks: 540 } };
const run = (): SavedRun => ({ stage: FIRST_STAGE, beacon: stages.get(FIRST_STAGE).beacons[0]?.id ?? '', difficulty: 'squire', sparks: 120, brought: 0, players: [{ name: 'BRAMBLE', cls: 'cleric' }], steps: 9000, tallies: [] });

const travels = (more: Partial<Journey> = {}): Journey => ({
  revolution: 1, difficulty: 'squire', sparks: 860, finished: [FIRST_STAGE], together: false,
  players: [{ name: 'BRAMBLE', cls: 'cleric', hands: null, tempers: {}, gifts: { sword: ['toll'] }, given: ['toll'], owed: [] }],
  ...more,
});

export const menus: Scene[] = [
  { id: 'title-stages', make: () => ({ phase: 'title', run: run(), travels: travels() }) },
  { id: 'title-revolution', make: () => ({ phase: 'title', run: run(), travels: travels({ revolution: 2 }) }) },
  { id: 'title-again', make: () => ({ phase: 'title', travels: travels(), presses: [{ down: true }, { down: true }, { confirm: true }] }) },
  { id: 'stages', make: () => ({ phase: 'stages', travels: travels(), best }) },
  // One of them walked, and one still to be: only the first tells where to look.
  { id: 'stages-hint', make: () => ({ phase: 'stages', travels: travels({ finished: [FIRST_STAGE, 'barrow-moor'] }), best, presses: [{ up: true }] }) },
  { id: 'title', make: () => ({ phase: 'title' }) },
  { id: 'title-continue', make: () => ({ phase: 'title', run: run() }) },
  { id: 'options', make: () => ({ phase: 'options' }) },
  { id: 'seats', make: () => ({ phase: 'seats', players: 2 }) },
  { id: 'seats-one', make: () => ({ phase: 'seats', players: 2, presses: [{ device: 'left' }] }) },
  { id: 'seats-ready', make: () => ({ phase: 'seats', players: 2, presses: [{ device: 'left' }, { device: { pad: 0 } }] }) },
  { id: 'name', make: () => ({ phase: 'name' }) },
  { id: 'name-typed', make: () => ({ phase: 'name', presses: [{ typed: 'bramble' }] }) },
  { id: 'name-two', make: () => ({ phase: 'name', players: 2, presses: [{ typed: 'bramble' }, { confirm: true }, { typed: 'dad' }] }) },
  { id: 'class', make: () => ({ phase: 'class' }) },
  { id: 'class-two', make: () => ({ phase: 'class', players: 2 }) },
  { id: 'difficulty', make: () => ({ phase: 'difficulty', best }) },
  { id: 'difficulty-knight', make: () => ({ phase: 'difficulty', presses: [{ right: true }] }) },
];
