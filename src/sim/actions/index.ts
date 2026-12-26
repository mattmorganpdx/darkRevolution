// What a fighter does in each action, a file for each. The commands that begin them are in `../commands.ts`.
import type { Action, ActionKind, Fighter } from '../types';
import { attack } from './attack';
import { dead } from './dead';
import { down } from './down';
import { idle, move } from './walk';
import { idle as stand } from '../fighter';
import { lasting, slide } from './lasting';
import type { ActionRule } from './types';

const rules: { [K in ActionKind]: ActionRule<K> } = {
  idle,
  move,
  attack,
  hurt: lasting('hurt'),
  down,
  rise: lasting('rise', { open: false }),
  dead,
  enter: lasting('enter', { open: false }),
  // PLACEHOLDERS: these only pass the time. Each is to have a file of its own.
  roll: lasting('roll', { open: false }),
  guard: { kind: 'guard', open: () => true, free: () => true, step: (_, f, __, intent) => (slide(f), intent.guard || stand(f)) },
  stagger: lasting('stagger'),
  pile: lasting('pile', { open: false }),
  drink: lasting('drink'),
  cast: lasting('cast', { open: false }),
};

export const ruleFor = (action: Action): ActionRule => rules[action.kind] as unknown as ActionRule;
export const isOpen = (f: Fighter): boolean => ruleFor(f.action).open(f, f.action);
export const isFree = (f: Fighter): boolean => ruleFor(f.action).free(f, f.action);
