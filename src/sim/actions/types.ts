import type { Action, ActionKind, Fighter, Intent, World } from '../types';

/** The rules of one kind of action. */
export interface ActionRule<K extends ActionKind = ActionKind> {
  kind: K;
  /**
   * One step of it. `action.step` is the step it is at: 0 the first time. Sets the fighter's speed; `../step.ts`
   * does the moving.
   */
  step(world: World, f: Fighter, action: Extract<Action, { kind: K }>, intent: Intent): void;
  /** Whether it can be hit. */
  open(f: Fighter, action: Extract<Action, { kind: K }>): boolean;
  /** Whether it may be left for anything the fighter wants to do. */
  free(f: Fighter, action: Extract<Action, { kind: K }>): boolean;
}
