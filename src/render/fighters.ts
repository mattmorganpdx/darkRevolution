import { fighters } from '../data/fighters';
import { playerOf } from '../sim';
import type { Fighter } from '../sim/types';
import { rigs } from './rig';
import { gone } from './rig/blackbones';
import { createPlate, type Finish } from './rig/plate';
import { settle, smooth, type Pose } from './rig/pose';
import type { Look } from './rig/types';
import type { Ctx, RoadFrame } from './types';
import { project } from './view';

export function drawShadow({ ctx, camera }: RoadFrame, f: Fighter): void {
  const { width } = fighters.get(f.def).size;
  const { x, y } = project(camera, f.x, 0, f.z);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x - width / 2 - 2, y - 1, width + 4, 3);
  ctx.fillRect(x - width / 2, y - 2, width, 5);
}

/** One for all figures: they are drawn one after another. */
const plate = createPlate();
const FLASH = '#f4ecdc';

/** Draws one figure as it is, with its feet at a place on the picture. */
export function drawLook(ctx: Ctx, look: Look, x: number, y: number, { pose, zoom = 1, finish }: { pose?: Pose; zoom?: number; finish?: Finish } = {}): void {
  const rig = rigs.get(look.def.rig);
  const { fighter: f } = look;
  plate.begin(f.facing, rig.build.scale);
  rig.paint(plate, pose ?? rig.pose(look), look);
  const struck = f.action.kind === 'hurt' && f.action.step < 3 && !look.lessFlashing;
  plate.print(ctx, x, y, { ...(struck ? { flat: FLASH } : {}), gone: gone(look), ...finish }, zoom);
}

/** Steps to go from what a fighter was doing into something else. Things that must be seen at once are not here. */
const SETTLE: Partial<Record<Fighter['action']['kind'], number>> = { idle: 6, move: 6, attack: 4, guard: 5, roll: 2, drink: 4, cast: 4, stagger: 3 };

interface Seen {
  action: Fighter['action'];
  /** What it was at when it was last drawn. */
  at: number;
  pose: Pose;
  /** The pose it had when its action began, and the sim's step then. */
  from: Pose | null;
  since: number;
  weapon: string | null;
  swapped: number;
}

export interface FighterPainter {
  draw(frame: RoadFrame, f: Fighter): void;
}

/** Remembers how each fighter was last drawn, to blend from it and to see a weapon being swapped. A new one for every game. */
export function createFighterPainter(): FighterPainter {
  const seen = new Map<number, Seen>();
  return {
    draw({ ctx, state, camera, time, options }, f) {
      const def = fighters.get(f.def);
      const was = seen.get(f.id);
      const swapped = was && was.weapon !== f.weapon ? state.step : (was?.swapped ?? -1000);
      const look: Look = {
        fighter: f,
        def,
        time,
        colour: state.players[playerOf(state, f.id)]?.colour ?? null,
        lessFlashing: options.lessFlashing,
        memory: { drawn: state.step - swapped < 60 ? state.step - swapped : null },
      };
      const due = rigs.get(def.rig).pose(look);
      const isNew = !was || was.action.kind !== f.action.kind || f.action.step < was.at || (f.action.kind === 'attack' && was.action.kind === 'attack' && was.action.attack !== f.action.attack);
      const from = isNew ? (was?.pose ?? null) : was.from;
      const since = isNew ? state.step : was.since;
      const steps = SETTLE[f.action.kind] ?? 0;
      // A blow lands in its own pose, however short its wind-up.
      const within = f.action.kind === 'attack' ? Math.min(steps, f.action.windup - 1) : steps;
      const t = (state.step - since + 1) / (within + 1);
      const pose = from && t < 1 ? settle(from, due, smooth(t)) : due;
      seen.set(f.id, { action: f.action, at: f.action.step, pose, from, since, weapon: f.weapon, swapped });
      const { x, y } = project(camera, f.x, f.y, f.z);
      drawLook(ctx, look, x, y, { pose });
    },
  };
}
