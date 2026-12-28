import type { Phase } from './types';

/** Where the game can go from each phase. Anything else is a mistake in a screen. */
export const ROUTES: Record<Phase, readonly Phase[]> = {
  title: ['seats', 'name', 'stage', 'options', 'stages', 'gift'],
  stages: ['title', 'seats', 'stage', 'gift'],
  options: ['title', 'paused'],
  // Before the names, before going on with two, or from the pause to change who has what.
  seats: ['title', 'name', 'stage', 'paused', 'gift', 'stages'],
  name: ['title', 'seats', 'class'],
  class: ['name', 'difficulty'],
  difficulty: ['class', 'stage'],
  // Beside a rack.
  rack: ['stage'],
  stage: ['paused', 'rack', 'fallen', 'gift', 'ending', 'results', 'title'],
  paused: ['stage', 'title', 'options', 'seats'],
  fallen: ['stage', 'title'],
  // From the road at the end of a stage, or from the menus if somebody left before giving it.
  gift: ['ending', 'results', 'stage', 'stages'],
  // After the last boss of all.
  ending: ['results'],
  results: ['title', 'difficulty', 'stage'],
};

/** Phases drawn over the road, if there is a game on it. */
export const ON_THE_ROAD: readonly Phase[] = ['stage', 'rack', 'paused', 'options', 'seats', 'fallen', 'gift', 'ending', 'results'];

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
