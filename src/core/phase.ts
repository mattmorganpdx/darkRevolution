import type { Phase } from './types';

/** Where the game can go from each phase. Anything else is a mistake in a screen. */
export const ROUTES: Record<Phase, readonly Phase[]> = {
  title: ['name', 'stage'],
  name: ['title', 'class', 'stage'],
  class: ['name', 'difficulty'],
  difficulty: ['class', 'stage'],
  // `name` is for a second player who joins on the road.
  stage: ['paused', 'fallen', 'results', 'name', 'title'],
  paused: ['stage', 'title'],
  fallen: ['stage', 'title'],
  results: ['title', 'difficulty', 'stage'],
};

/** Phases drawn over the road. */
export const ON_THE_ROAD: readonly Phase[] = ['stage', 'paused', 'fallen', 'results'];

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
