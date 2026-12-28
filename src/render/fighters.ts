import { ENTRANCE } from '../data/crowd';
import { THRONE } from '../data/fighters/marrow-king';
import { fighters } from '../data/fighters';
import { ROAD } from '../data/tuning';
import { hurtBoxes, playerOf } from '../sim';
import type { Fighter } from '../sim/types';
import { clipToArch, drawBars } from './backdrop/cinder/gate';
import { glow } from './light';
import { PALETTE } from './palette';
import { giants, piecesOf } from './giants';
import { rigs } from './rig';
import { markOf } from './fx/marks';
import { onWeapon, solve, turned } from './rig/body';
import { drawFigure, FLASH, keepFigure } from './rig/figure';
import { show, type Finish, type Picture } from './rig/plate';
import { clamp, settle, smooth, type Pose } from './rig/pose';
import type { Look } from './rig/types';
import { weaponArt } from './rig/weapons';
import type { Standing } from './props';
import type { RoadFrame } from './types';
import { isHanging, isInGate, project } from './view';

export function drawShadow(frame: RoadFrame, f: Fighter): void {
  if (isInGate(f) || isHanging(f)) return;
  const { size, bodiless } = fighters.get(f.def);
  if (!bodiless) return shadowAt(frame, f.x, f.z, size.width);
  // Only of what is near the ground, once it has come down.
  if (f.action.kind === 'enter') return;
  for (const { part, box } of hurtBoxes(f)) if (part && box.y0 < 60) shadowAt(frame, (box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2, box.x1 - box.x0);
}

function shadowAt({ ctx, camera }: RoadFrame, at: number, z: number, width: number): void {
  const { x, y } = project(camera, at, 0, z);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x - width / 2 - 2, y - 1, width + 4, 3);
  ctx.fillRect(x - width / 2, y - 2, width, 5);
}

/** Steps to go from what a fighter was doing into something else. Things that must be seen at once are not here. */
const SETTLE: Partial<Record<Fighter['action']['kind'], number>> = { idle: 6, move: 6, attack: 4, guard: 5, roll: 2, aim: 4, drink: 4, cast: 4, stagger: 3, ride: 8, thrown: 4, calls: 6 };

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
  look: Look;
  /** What was painted last, and of what: while that is as it was, it is only put down again. */
  kept: { picture: Picture; of: string; time: number } | null;
}

/** Frames for which a picture is good enough: painting figures is most of the work of a frame, and nobody can tell in somebody who waits, walks or lies there. Whoever strikes or is struck, and every elf, is painted for each step. */
const GOOD_FOR: Partial<Record<Fighter['action']['kind'], number>> = { idle: 2, move: 2, guard: 2, stagger: 2, down: 2, dead: 2, pile: 6 };

/** Where the light catches a fighter's weapon, in pixels from its feet: forward, and up. */
function glintOf({ fighter, def }: Look, pose: Pose): [number, number] {
  const { build, glint } = rigs.get(def.rig);
  const along = glint ?? (weaponArt[fighter.weapon ?? '']?.tip ?? 40) * 0.72;
  const body = solve(build, pose);
  const [x, y] = turned(onWeapon(body.weapon, along, 0), body.hips[0], pose.yaw);
  return [x * build.scale, y * build.scale];
}

/** Bones on their way to dust, after the sim has done with them. */
interface Remains {
  seen: Seen;
  since: number;
}
const DUST = 36;

export interface FighterPainter {
  /** All there is to draw of a fighter, each piece with its own depth: one for most, and as many as it likes for a giant (`src/render/giants`). */
  standing(frame: RoadFrame, f: Fighter): Standing[];
  draw(frame: RoadFrame, f: Fighter): void;
  /** What is left of those who have gone since the last frame, to be drawn among the rest by depth. Once a frame. */
  remains(frame: RoadFrame): Standing[];
}

/** Remembers how each fighter was last drawn, to blend from it and to see another weapon come to hand. A new one for every game. */
export function createFighterPainter(): FighterPainter {
  const seen = new Map<number, Seen>();
  let dust: Remains[] = [];
  const painter: FighterPainter = {
    standing(frame, f) {
      const { rig } = fighters.get(f.def);
      const pieces = giants.has(rig) ? piecesOf(giants.get(rig), frame, f) : [];
      // One who is both has a figure, and pieces of his own that stand about him.
      return rigs.has(rig) ? [...pieces, { z: f.z, draw: () => painter.draw(frame, f) }] : pieces;
    },
    draw({ ctx, state, camera, marks, time, options }, f) {
      const def = fighters.get(f.def);
      const was = seen.get(f.id);
      const swapped = was && was.weapon !== f.weapon ? state.step : (was?.swapped ?? -1000);
      const look: Look = {
        fighter: f,
        def,
        time,
        colour: state.players[playerOf(state, f.id)]?.colour ?? null,
        cls: state.players[playerOf(state, f.id)]?.cls,
        gifts: state.players[playerOf(state, f.id)]?.gifts,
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
      const now: Seen = { action: f.action, at: f.action.step, pose, from, since, weapon: f.weapon, swapped, look: { ...look, fighter: { ...f } }, kept: was?.kept ?? null };
      seen.set(f.id, now);
      const mark = markOf(marks, f.id);
      const { x, y } = project(camera, f.x + mark.aside, f.y + mark.up, f.z);
      // A hit on one of his parts is not on him.
      const flat = mark.flash && (mark.part ?? null) === null ? { flat: FLASH } : {};
      const [ahead, up] = glintOf(look, pose);
      mark.tip = { x: Math.round(x + f.facing * ahead), y: Math.round(y - up) };
      // Out of the dark of a gate, or awake on his seat.
      const dawns = f.action.kind !== 'enter' ? null : f.action.from === 'gate' ? ENTRANCE.opens - 4 : f.action.from === 'seat' ? THRONE.wakes : null;
      const lit = dawns === null ? 1 : Math.round(clamp((f.action.step - dawns) / 34) * 6) / 6;
      if (!isInGate(f)) {
        const finish: Finish = { ...flat, dark: 1 - lit };
        const good = f.team === 'elves' ? 1 : (GOOD_FOR[f.action.kind] ?? 1);
        const of = `${f.action.kind} ${f.facing} ${finish.flat ?? ''} ${finish.dark} ${state.hold > 0 && f.action.step}`;
        // By turns, so that no frame has everybody to paint. While the game holds still, only what flickers changes.
        const every = state.hold > 0 ? 4 : good;
        const stale = !now.kept || now.kept.of !== of || time < now.kept.time || time - now.kept.time >= 2 * every || (time + f.id) % every === 0;
        if (stale) {
          const picture = keepFigure(now.kept?.picture ?? null, look, f.facing, pose, finish);
          if (!picture) return drawFigure(ctx, look, x, y, f.facing, { pose, finish });
          now.kept = { picture, of, time };
        }
        return show(ctx, now.kept!.picture, x, y);
      }
      const foot = project(camera, f.x, 0, ROAD.depth).y;
      clipToArch(ctx, x, foot);
      drawFigure(ctx, look, x, y, f.facing, { pose, finish: { dark: 1 - lit } });
      const [ex, ey] = rigs.get(def.rig).eyes?.(pose) ?? [0, 0];
      const wakes = clamp((f.action.step - 14) / 20) * (1 - lit);
      if (ey && wakes) glow(ctx, x + f.facing * ex, y - ey, 16, PALETTE.ember, wakes);
      ctx.restore();
      drawBars(ctx, x, foot, smooth(clamp(f.action.step / (ENTRANCE.opens * 0.8))));
    },
    remains({ ctx, state, camera, time }) {
      const here = new Set(state.fighters.map((f) => f.id));
      for (const [id, was] of seen) {
        if (here.has(id)) continue;
        seen.delete(id);
        if (was.look.fighter.action.kind === 'pile') dust.push({ seen: was, since: state.step });
      }
      dust = dust.filter(({ since }) => state.step >= since && state.step - since < DUST);
      return dust.map(({ seen: { look, pose }, since }) => {
        const { fighter: f } = look;
        const gone = (state.step - since + 1) / DUST;
        return {
          z: f.z,
          draw() {
            const { x, y } = project(camera, f.x, 0, f.z);
            drawFigure(ctx, { ...look, time }, x, y - Math.round(gone * 5), f.facing, { pose, finish: { gone } });
          },
        };
      });
    },
  };
  return painter;
}
