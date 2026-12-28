// The road with something to show on every part of the HUD, and the screens drawn over it.
import type { Journey, Phase } from '../../core/types';
import { classes } from '../../data/classes';
import type { Gifts } from '../../data/gifts';
import { FIRST_STAGE, stages } from '../../data/stages';
import type { Moment } from '../../game';
import type { SimEvent, SimState } from '../../sim/types';
import { comboOf } from '../../ui/readout';
import { fight } from './road';
import type { Scene } from './types';

/** A fight well under way. `hurt` leaves the first elf low, and `full` fills the meters. */
function busy({ players = 1, combo = 12, full = false, hurt = false, difficulty = 'squire', gifts = {} }: { players?: number; combo?: number; full?: boolean; hurt?: boolean; difficulty?: string; gifts?: Gifts } = {}): SimState {
  const { state } = fight(players);
  state.stage.id = FIRST_STAGE;
  state.stage.scroll = Math.min(state.stage.scroll, stages.get(FIRST_STAGE).length - 480);
  state.difficulty = difficulty;
  state.getUps = difficulty === 'squire' ? 2 : 0;
  state.sparks = 145;
  state.step = 21_840;
  state.players.forEach((slot, player) => {
    if (!slot.joined) return;
    slot.name = ['BRAMBLE', 'DAD'][player];
    slot.meter = classes.get(slot.cls).meter.full * (full ? 1 : 0.6 - player * 0.3);
    slot.flasks = 2 - player;
    slot.gifts = gifts;
    slot.tally.falls = 1 + player;
    slot.tally.hits = player ? { spear: 40, sword: 12 } : { sword: 30, twinhead: 62, spear: 18 };
    Object.assign(comboOf(state, player), { count: player ? 4 : combo, left: 80, best: player ? 14 : 27 });
    const elf = state.fighters.find((f) => f.id === slot.fighter)!;
    elf.health = elf.maxHealth * (hurt && !player ? 0.2 : 0.7);
    elf.stamina *= 0.55;
    if (player) Object.assign(elf, { hands: { hit: 'spear', big: 'sword' }, weapon: 'spear' });
  });
  return state;
}

const scene = (id: string, make: () => Moment): Scene => ({ id, make });
const banner = (event: SimEvent): (() => Moment) => () => ({ phase: 'stage', state: busy(), events: [event] });
const at = { x: 0, y: 0, z: 0 };
const over = (id: string, phase: Phase, players: number, more: Partial<Moment> = {}, look: Parameters<typeof busy>[0] = {}) => scene(id, () => ({ phase, state: busy({ players, ...look }), ...more }));

/** A boss with three at its side. */
function boss(): SimState {
  const state = busy({ players: 2, full: true, combo: 34 });
  const foe = state.fighters.find((f) => f.team === 'crown')!;
  Object.assign(foe, { def: 'grusk', maxHealth: 400, health: 260, poise: 35, x: foe.x + 50, facing: -1 });
  foe.action = { kind: 'idle', step: 0 };
  return state;
}

/** Grusk has just fallen. The second player has a gift from another time. */
const owed = (players: number, gift = 'toll', held: Gifts = {}): Journey => ({
  revolution: 1, difficulty: 'squire', finished: [FIRST_STAGE], together: players > 1,
  sparks: 900,
  players: ['BRAMBLE', 'DAD'].slice(0, players).map((name, i) => ({ name, cls: 'cleric', hands: null, tempers: {}, gifts: (i ? { sword: ['toll'] } : held) as Gifts, given: [], owed: [gift] })),
});

export const overlays: Scene[] = [
  over('hud', 'stage', 1),
  over('hud-low', 'stage', 1, {}, { hurt: true, combo: 3, difficulty: 'knight' }),
  over('hud-two', 'stage', 2, {}, { full: true, combo: 24 }),
  scene('hud-winded', () => {
    const state = busy();
    state.fighters[0].stamina = 0;
    return { phase: 'stage', state, events: [{ type: 'winded', who: state.fighters[0].id, at }], waits: 1 };
  }),
  scene('hud-boss', () => ({ phase: 'stage', state: boss() })),
  scene('hud-friend-down', () => {
    const state = busy({ players: 2 });
    state.players[1].fallen = true;
    const elf = state.fighters.find((f) => f.id === state.players[1].fighter)!;
    elf.health = 0;
    elf.action = { kind: 'dead', step: 60, length: 60 };
    return { phase: 'stage', state };
  }),
  scene('go', () => {
    const state = busy({ combo: 0 });
    const [first] = stages.get(FIRST_STAGE).encounters;
    state.stage.cleared = [first.id];
    const by = first.at - state.stage.scroll;
    state.stage.scroll = first.at;
    state.fighters = state.fighters.filter((f) => f.team === 'elves');
    for (const f of state.fighters) f.x += by;
    return { phase: 'stage', state, waits: 20 };
  }),
  scene('banner-beacon', banner({ type: 'beaconLit', beacon: 'b', player: 0, at })),
  scene('banner-sparks', banner({ type: 'sparksReclaimed', amount: 40, at })),
  scene('banner-boss', banner({ type: 'died', who: 0, def: 'grusk', team: 'crown', by: null, kind: null, forGood: false, at, dir: 1 })),
  over('paused', 'paused', 1),
  over('paused-two', 'paused', 2),
  over('paused-sure', 'paused', 1, { presses: [{ up: true }, { confirm: true }] }),
  over('options-road', 'options', 1),
  over('fallen', 'fallen', 1),
  scene('fallen-knight', () => {
    const state = busy({ difficulty: 'knight' });
    state.flame = { x: 0, z: 0, amount: 145 };
    state.sparks = 0;
    return { phase: 'fallen', state };
  }),
  over('hud-gift', 'stage', 1, {}, { gifts: { sword: ['toll'], spear: ['toll'] } }),
  over('gift', 'gift', 1, { travels: owed(1) }),
  // Late enough for the heavy to have thrown its fire.
  ...(['sword', 'twinhead', 'spear'] as const).map((weapon, i) => over(`gift-skyfire-${weapon}`, 'gift', 1, { travels: owed(1, 'skyfire', Object.fromEntries(['sword', 'twinhead'].slice(0, i).map((each) => [each, ['skyfire']]))), waits: [102, 146, 114][i] })),
  over('gift-two', 'gift', 2, { travels: owed(2) }),
  over('gift-crown', 'gift', 1, { travels: { ...owed(1), players: owed(1).players.map((p) => ({ ...p, gifts: { sword: ['toll'] }, given: ['toll'], owed: ['crown'] })) } }),
  over('ending-1', 'ending', 1, { waits: 240 }),
  over('ending-2', 'ending', 2, { waits: 120, presses: [{ confirm: true }], settles: 150 }),
  over('ending-3', 'ending', 1, { waits: 120, presses: [{ confirm: true }], settles: 420 }),
  over('gift-full', 'gift', 2, { travels: owed(2), found: ['fangs', 'reaper', 'chainstar'], waits: 100 }),
  over('gift-charge', 'gift', 1, { travels: { ...owed(1), players: [{ name: 'BRAMBLE', cls: 'cleric', hands: null, tempers: {}, gifts: { sword: ['toll'] }, given: ['toll'], owed: ['charge'] }] }, waits: 100 }),
  ...(['sword', 'twinhead', 'spear'] as const).map((weapon, i) => over(`gift-root-${weapon}`, 'gift', 1, { travels: owed(1, 'root', Object.fromEntries(['sword', 'twinhead'].slice(0, i).map((each) => [each, ['root']]))), waits: [84, 118, 114][i] })),
  over('results', 'results', 1),
  over('results-two', 'results', 2, { records: ['time', 'combo'] }),
];
