import { PUSH } from '../../data/tuning';
import { idle } from '../fighter';
import type { Action, ActionKind, Fighter } from '../types';
import type { ActionRule } from './types';

type LastingKind = Extract<Action, { length: number }>['kind'] & ActionKind;

/** Lets a push run out. */
export function slide(f: Fighter): void {
  f.vx = Math.abs(f.vx) < 0.05 ? 0 : f.vx * PUSH.friction;
  f.vz = 0;
}

/** An action that does nothing but last, and leaves the fighter idle. */
export function lasting<K extends LastingKind>(kind: K, { open = true } = {}): ActionRule<K> {
  return {
    kind,
    open: () => open,
    free: () => false,
    step(_, f, action) {
      slide(f);
      const { step, length } = action as { step: number; length: number };
      if (step >= length) idle(f);
    },
  };
}
