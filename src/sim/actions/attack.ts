import { fighters } from '../../data/fighters';
import { things } from '../../data/things';
import type { AttackDef } from '../../data/types';
import { attackOf } from '../attack-clock';
import { hurtBox, hurtBoxes, overlap, placeBox } from '../boxes';
import { boxOfThing, rocksOf } from '../rocks';
import { roadFor } from '../bounds';
import { zAt } from '../ways';
import { at as placeOf, idle, isAlive, stagger } from '../fighter';
import { ROLL } from '../../data/tuning';
import { isBehindOnly } from '../chain';
import { spend } from '../upkeep';
import type { Fighter, Side, World } from '../types';
import type { ActionRule } from './types';

/** How far a fighter can step forward before it stands against an enemy. */
function room({ state }: World, f: Fighter): number {
  const { width, depth } = fighters.get(f.def).size;
  const gaps = state.fighters.flatMap((other) => {
    if (other.team === f.team || !isAlive(other)) return [];
    // One who is nothing but parts takes up no more room than they do.
    const boxes = fighters.get(other.def).bodiless ? hurtBoxes(other).map((p) => p.box) : [hurtBox(other)];
    return boxes.flatMap(({ x0, x1, z0, z1 }) => {
      const ahead = ((x0 + x1) / 2 - f.x) * f.facing;
      return ahead > 0 && Math.abs((z0 + z1) / 2 - f.z) < (depth + z1 - z0) / 2 ? [ahead - (width + x1 - x0) / 2] : [];
    });
  });
  return Math.max(0, Math.min(...gaps));
}

/** Whether there is no more road in front of it. */
function atEdge(world: World, f: Fighter): boolean {
  const [from, to] = roadFor(world, f);
  return f.facing > 0 ? f.x >= to : f.x <= from;
}

/** The step of a charge at which its running is over. */
export const runsUntil = (def: AttackDef): number => Math.max(...def.moves.map((m) => m.to), ...def.spans.map((s) => s.to));

/** Pixels a step across the road, before a charge that has a line. */
const LINES_UP = 3;

/** For an attack that `catches`: a rock between the hands and the end of its weapon ends it. Gives back whether one did. */
function catchOnRock(world: World, f: Fighter, def: AttackDef, at: number): boolean {
  const span = def.catches && def.spans.find((s) => at >= s.from && at < s.to);
  if (!span) return false;
  const box = placeBox(f, { ...span.box, x0: 0 });
  const rock = rocksOf(world.state).find((each) => overlap(box, boxOfThing(each)));
  if (!rock) return false;
  const { x0, x1 } = boxOfThing(rock);
  world.emit({ type: 'caught', who: f.id, thing: rock.id, at: { x: f.facing > 0 ? x0 : x1, y: (span.box.y0 + span.box.y1) / 2, z: f.z }, dir: f.facing });
  stagger(world, f);
  f.vx = 0;
  f.vz = 0;
  return true;
}

/** Moves the fighter as its `AttackDef` says. Whom it hits is decided in `../hits.ts`, once everybody has moved. */
export const attack: ActionRule<'attack'> = {
  kind: 'attack',
  open: () => true,
  free(f) {
    const now = attackOf(f);
    return !!now && now.at >= now.def.cancelFrom;
  },
  step(world, f, action, intent) {
    let { def, at } = attackOf(f)!;
    const { whirls, turnsAt } = def;
    if (whirls && at === whirls.to && intent.held.heavy) {
      if (spend(f, whirls.stamina)) {
        action.step -= whirls.to - whirls.from;
        action.struck = [];
        action.rounds = (action.rounds ?? 0) + 1;
        at = whirls.from;
      } else world.emit({ type: 'winded', who: f.id, at: placeOf(f) });
    }
    if (at === turnsAt && isBehindOnly(world.state, f, ROLL.seeks)) f.facing = f.facing === 1 ? -1 : 1;
    if (def.charges && at >= def.windup && atEdge(world, f)) {
      const over = runsUntil(def);
      if (at < over) action.step += over - at;
      at = Math.max(at, over);
    }
    if (catchOnRock(world, f, def, at)) return;
    // A stretched wind-up is slower, not farther.
    const pace = action.step < action.windup ? def.windup / action.windup : 1;
    const speed = pace * def.moves.reduce((sum, m) => (at >= m.from && at < m.to ? sum + m.speed : sum), 0);
    f.vx = f.facing * (speed > 0 && !def.passes ? Math.min(speed, room(world, f)) : speed);
    // Along its line, if it has one. It lines up before it runs.
    const across = action.way ? zAt(action.way.line, f.x + f.vx) - f.z : 0;
    f.vz = at < def.windup ? Math.max(-LINES_UP, Math.min(LINES_UP, across)) : across;
    if (whirls && at >= whirls.from && at < whirls.to) {
      const { along, across } = fighters.get(f.def).speed;
      f.vx += intent.moveX * along * whirls.walks;
      f.vz += intent.moveZ * across * whirls.walks;
    }
    if (at >= def.steps) idle(f);
  },
  /** A charge ends on a rock, and the rock may break. Anything else only stands against it. */
  blocked(world, f, action, rock) {
    const { state, emit, difficulty } = world;
    const { def, at } = attackOf(f)!;
    const over = runsUntil(def);
    if (!def.charges || at < def.windup || at >= over) return;
    action.step += over - at;
    rock.rams = (rock.rams ?? 0) + 1;
    const { rams } = things.get(rock.thing);
    const broken = difficulty.rocksBreak && rams !== undefined && rock.rams >= rams;
    if (broken) state.things = state.things.filter((t) => t !== rock);
    const { x0, x1, y1 } = boxOfThing(rock);
    const dir: Side = rock.x < f.x ? -1 : 1;
    emit({ type: 'rammed', who: f.id, thing: rock.id, def: rock.thing, broken, at: { x: dir > 0 ? x0 : x1, y: Math.min(y1, fighters.get(f.def).size.height) / 2, z: f.z }, dir });
    if (broken) emit({ type: 'thingBroken', thing: rock.thing, at: { x: rock.x, y: 0, z: rock.z } });
    if (def.onRock === 'staggers') stagger(world, f);
  },
};
