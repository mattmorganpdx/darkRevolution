// What a fighter does in each action, a file for each. The commands that begin them are in `../commands.ts`.
import type { Action, ActionKind, Fighter } from '../types';
import { aim } from './aim';
import { attack } from './attack';
import { cast } from './cast';
import { cling } from './cling';
import { dead } from './dead';
import { down, rise } from './down';
import { drop } from './drop';
import { drink } from './drink';
import { enter } from './enter';
import { guard } from './guard';
import { idle, move } from './walk';
import { lasting } from './lasting';
import { pile } from './pile';
import { roar } from './roar';
import { calls, ride } from './ride';
import { roll } from './roll';
import { thrown } from './thrown';
import { shakes, trot } from './trot';
import { stoop } from './stoop';
import type { ActionRule } from './types';

const rules: { [K in ActionKind]: ActionRule<K> } = {
  idle,
  move,
  attack,
  hurt: lasting('hurt'),
  down,
  rise,
  dead,
  enter,
  roll,
  roar,
  drop,
  ride,
  thrown,
  calls,
  trot,
  shakes,
  stoop,
  drink,
  cast,
  stagger: lasting('stagger'),
  guard,
  aim,
  pile,
  cling,
};

export const ruleFor = (action: Action): ActionRule => rules[action.kind] as unknown as ActionRule;
export const isOpen = (f: Fighter): boolean => ruleFor(f.action).open(f, f.action);
export const isFree = (f: Fighter): boolean => ruleFor(f.action).free(f, f.action);
