import type { Phase } from './types';

/** Where the game can go from each phase. Anything else is a mistake in a screen. */
export const ROUTES: Record<Phase, readonly Phase[]> = {
  title: ['seats', 'name', 'stage', 'options'],
  options: ['title', 'paused'],
  // Before the names, before going on with two, or from the pause to change who has what.
  seats: ['title', 'name', 'stage', 'paused'],
  name: ['title', 'seats', 'class'],
  class: ['name', 'difficulty'],
  difficulty: ['class', 'stage'],
  stage: ['paused', 'fallen', 'results', 'title'],
  paused: ['stage', 'title', 'options', 'seats'],
  fallen: ['stage', 'title'],
  results: ['title', 'difficulty', 'stage'],
};

/** Phases drawn over the road, if there is a game on it. */
export const ON_THE_ROAD: readonly Phase[] = ['stage', 'paused', 'options', 'seats', 'fallen', 'results'];

export interface PhaseMachine {
  readonly current: Phase;
  go(to: Phase): void;
}

export function createPhases(first: Phase, changed: (from: Phase, to: Phase) => void): PhaseMachine {
  let current = first;
  return {
    get current() {
      return current;
    },
    go(to) {
      if (!ROUTES[current].includes(to)) throw new Error(`There is no way from ${current} to ${to}`);
      const from = current;
      current = to;
      changed(from, to);
    },
  };
}
