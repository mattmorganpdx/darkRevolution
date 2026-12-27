// Small worlds for tests. An empty road (the `yard` stage), an elf or two, and whatever is put in with them:
//
//   const w = makeWorld();
//   const foe = w.put('knifer', { ahead: 30, mind: null });
//   w.press({ light: true }).run(20);
//   expect(w.count('hit')).toBe(1);
import { NO_INPUT, type InputFrame } from '../core/types';
import { createSim, worldOf } from './create';
import { addFighter, beginAttack, elfOf } from './fighter';
import { step } from './step';
import type { Fighter, PlayerSetup, SimEvent, SimEventOf, SimSetup, SimState } from './types';

export interface TestWorld {
  readonly state: SimState;
  /** Everything that has happened, oldest first. */
  readonly events: SimEvent[];
  /** A player's elf. */
  elf(player?: number): Fighter;
  /**
   * Puts an enemy on the road, facing the first player. `ahead` and `beside` are from the first player's elf, along the
   * road and across it; `x` and `z` are places. `mind: null` has it only stand there. Anything else of a `Fighter` can
   * be given too.
   */
  put(def: string, options?: Partial<Omit<Fighter, 'id' | 'def'>> & { ahead?: number; beside?: number }): Fighter;
  /** An elf begins an attack of any weapon, by its id, whatever it takes to come to it in a game. */
  strike(attack: string, player?: number): TestWorld;
  /** One step with these held, then one with nothing. For a press that is let go at once. */
  press(held: Partial<InputFrame>, player?: number): TestWorld;
  /** This many steps with these held. `both` gives what each player holds. */
  hold(held: Partial<InputFrame>, steps: number, player?: number): TestWorld;
  both(held: Array<Partial<InputFrame>>, steps: number): TestWorld;
  /** This many steps with nothing held. */
  run(steps: number): TestWorld;
  /** Steps with nothing held until this happens, and gives it back. Throws after `most` steps. */
  until<T extends SimEvent['type']>(type: T, most?: number, held?: Partial<InputFrame>): SimEventOf<T>;
  /** What has happened of one kind. */
  all<T extends SimEvent['type']>(type: T): Array<SimEventOf<T>>;
  count(type: SimEvent['type']): number;
}

const somebody = (player: number): PlayerSetup => ({ name: `TEST ${player + 1}`, cls: 'cleric' });

/** `players` may be a number. Knight, on the empty yard, unless told otherwise. */
export function makeWorld({ players = 1, ...setup }: Partial<Omit<SimSetup, 'players'>> & { players?: number | SimSetup['players'] } = {}): TestWorld {
  const who = typeof players === 'number' ? Array.from({ length: players }, (_, i) => somebody(i)) : players;
  const state = createSim({ stage: 'yard', difficulty: 'knight', seed: 1, ...setup, players: who });
  const events: SimEvent[] = [];
  const elf = (player = 0): Fighter => {
    const found = elfOf(state, player);
    if (!found) throw new Error(`Player ${player} is not playing`);
    return found;
  };
  const both: TestWorld['both'] = (held, steps) => {
    for (let i = 0; i < steps; i++) events.push(...step(state, held.map((h) => ({ ...NO_INPUT, ...h }))));
    return world;
  };
  const hold: TestWorld['hold'] = (held, steps, player = 0) => both(state.players.map((_, i) => (i === player ? held : {})), steps);
  const all: TestWorld['all'] = <T extends SimEvent['type']>(type: T) => events.filter((e): e is SimEventOf<T> => e.type === type);
  const world: TestWorld = {
    state,
    events,
    elf,
    put(def, { ahead = 40, beside = 0, ...rest } = {}) {
      const { x, z } = elf();
      const f = addFighter(worldOf(state, events), def, 'crown', { x: x + ahead, z: z + beside, facing: ahead < 0 ? 1 : -1 });
      return Object.assign(f, rest);
    },
    strike(attack, player) {
      beginAttack(worldOf(state, events), elf(player), attack, 'light');
      return world;
    },
    press: (held, player) => hold(held, 1, player).run(1),
    hold,
    both,
    run: (steps) => both([], steps),
    until(type, most = 600, held = {}) {
      const before = all(type).length;
      for (let i = 0; i < most; i++) {
        hold(held, 1);
        const found = all(type)[before];
        if (found) return found;
      }
      throw new Error(`No ${type} in ${most} steps. There were: ${[...new Set(events.map((e) => e.type))].join(', ') || 'no events'}`);
    },
    all,
    count: (type) => all(type).length,
  };
  return world;
}
