import { NO_INPUT } from '../core/types';
import { fighters } from '../data/fighters';
import type { Gifts } from '../data/gifts';
import type { Hands } from '../data/types';
import { arrive, createSim, isAlive, step, willRise } from '../sim';
import { worldOf } from '../sim/create';
import type { SimEvent, SimState } from '../sim/types';
import { bots } from '.';

export interface FightSetup {
  /** Fighter ids. They walk in from the right and the left by turns, a second apart. */
  foes: string[];
  difficulty: string;
  seed: number;
  /** Bot id. */
  bot: string;
  players?: number;
  gifts?: Gifts;
  hands?: Hands;
  /** Class id. */
  cls?: string;
  revolution?: number;
  /** Gives up after this many steps. */
  most?: number;
  /** Looks at every step, for tests. */
  watch?(state: SimState, events: readonly SimEvent[]): void;
}

export interface FightResult {
  end: 'won' | 'lost' | 'unfinished';
  steps: number;
  /** Blows the players took. */
  taken: number;
  /** Health the players have left, of 1. */
  health: number;
}

/** One fight on an empty screen, without a stage round it: for balance, and for tests of the enemies. */
export function runFight({ foes, difficulty, seed, bot, players = 1, gifts, hands, cls = 'cleric', revolution, most = 60 * 120, watch }: FightSetup): FightResult {
  const { play } = bots.get(bot);
  const state = createSim({ stage: 'yard', difficulty, revolution, seed, players: Array.from({ length: players }, (_, i) => ({ name: `BOT ${i + 1}`, cls, gifts, hands })) });
  state.stage.locked = true;
  let taken = 0;
  let come = 0;
  const result = (end: FightResult['end']): FightResult => {
    const elves = state.fighters.filter((f) => f.team === 'elves');
    return { end, steps: state.step, taken, health: elves.reduce((sum, f) => sum + f.health / f.maxHealth, 0) / elves.length };
  };
  while (state.step < most) {
    const events: SimEvent[] = [];
    if (come < foes.length && state.step >= come * 60) arrive(worldOf(state, events), { fighter: foes[come], x: 110 + ((come * 170) % 340), from: fighters.get(foes[come]).bound ? 'bound' : fighters.get(foes[come]).hides ? 'hidden' : come % 2 ? 'left' : 'right', z: 12 + ((come * 20 + seed * 7) % 41) }), come++;
    events.push(...step(state, state.players.map((slot, player) => (slot.joined ? play(state, player, seed) : NO_INPUT))));
    taken += events.filter((e) => e.type === 'hit' && state.players.some((p) => p.fighter === e.whom)).length;
    watch?.(state, events);
    if (state.outcome === 'fallen') return result('lost');
    if (come === foes.length && !state.fighters.some((f) => f.team === 'crown' && (isAlive(f) || willRise(f)))) return result('won');
  }
  return result('unfinished');
}

export interface FightSummary {
  won: number;
  lost: number;
  unfinished: number;
  taken: number;
  health: number;
  seconds: number;
}

/** The same fight with many seeds. */
export function runFights(setup: FightSetup, games: number): FightSummary {
  const runs = Array.from({ length: games }, (_, i) => runFight({ ...setup, seed: setup.seed + i }));
  const count = (end: FightResult['end']) => runs.filter((r) => r.end === end).length;
  const mean = (of: (r: FightResult) => number) => runs.reduce((sum, r) => sum + of(r), 0) / games;
  return { won: count('won'), lost: count('lost'), unfinished: count('unfinished'), taken: mean((r) => r.taken), health: mean((r) => r.health), seconds: mean((r) => r.steps / 60) };
}
