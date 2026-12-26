import type { StrikeDef } from '../../data/types';
import type { WorldBox } from '../boxes';
import type { Action, ActionKind, Fighter, Intent, Side, Thing, World } from '../types';

/** Something that has reached somebody: an attack, a thing that flies, ground that harms. */
export interface Blow {
  /** Null if nobody dealt it, or whoever threw or laid it is gone. */
  by: Fighter | null;
  whom: Fighter;
  /** Which of its parts, or null for its body. */
  part: string | null;
  /** With what its span `gives` put in. The id is of the attack, the missile or the patch. */
  def: StrikeDef & { id: string };
  /** The weapon it was dealt with, if it was one. */
  weapon: string | null;
  box: WorldBox;
  /** The way it pushes. */
  dir: Side;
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
  /** A rock (`ThingDef.solid`) has just stopped it on its way along the road. Told every step that it does. */
  blocked?(world: World, f: Fighter, action: Extract<Action, { kind: K }>, rock: Thing): void;
  /** Whether it may be left for anything the fighter wants to do. */
  free(f: Fighter, action: Extract<Action, { kind: K }>): boolean;
}
