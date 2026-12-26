import type { AttackDef } from '../../data/types';
import type { WorldBox } from '../boxes';
import type { Action, ActionKind, Fighter, Intent, World } from '../types';

/** An attack that has reached somebody. */
export interface Blow {
  by: Fighter;
  whom: Fighter;
  /** With what its span `gives` put in. */
  def: AttackDef;
  box: WorldBox;
}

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
  /**
   * What it does about a blow, for a guard or a bone pile. True if that is all that comes of it; otherwise the blow lands
   * as on anybody. `takeHarm` in `../hits.ts` and `stagger` in `../fighter.ts` are there for it to use.
   */
  struck?(world: World, f: Fighter, action: Extract<Action, { kind: K }>, blow: Blow): boolean;
  /** Whether it may be left for anything the fighter wants to do. */
  free(f: Fighter, action: Extract<Action, { kind: K }>): boolean;
}
