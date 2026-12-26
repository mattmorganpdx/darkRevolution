// The Marrow King's seat, and the chains that he drives the beast with. They stand where he sat, wherever he is now: the
// figure itself is a rig of the same name (`../rig/marrow-king.ts`).
import { KING, THRONE } from '../../data/fighters/marrow-king';
import { fighters } from '../../data/fighters';
import { ROAD } from '../../data/tuning';
import { attackOf } from '../../sim';
import type { PartState } from '../../sim/types';
import { canvasOf } from '../backdrop/sheet';
import { glow } from '../light';
import { drawLine, fillPolygon, type Vec } from '../pixels';
import type { Ctx } from '../types';
import type { GiantDef, GiantLook, Piece } from './types';

/** What each rein does, by its colour: the light that runs down it when it is pulled, and in its ring. */
export const REIN_COLOURS: Readonly<Record<string, string>> = { 'rein-fire': '#4fa0ff', 'rein-bones': '#b9f2cf', 'rein-floor': '#ffb040', [THRONE.old]: '#4fa0ff' };
const LINK = { dark: '#0c090d', mid: '#77728a', light: '#c4c0d2' };
const HOT = { mid: '#a8452a', light: '#ffb070' };

const BONE = { dark: '#1a141c', mid: '#6f665f', light: '#b9ad9c', pale: '#e6dcc8' };
const IRON = { dark: '#141017', mid: '#332c39', light: '#5d5566' };

/** Where the reins leave the seat: from a wheel on either side, and from under his feet. From its foot, on the picture. */
const WHEELS: Readonly<Record<string, Vec>> = { 'rein-floor': [-40, -112], 'rein-bones': [0, -58], 'rein-fire': [40, -112], [THRONE.old]: [44, -92] };

const SIZE = { width: 190, height: 190, foot: 186 };
let painted: HTMLCanvasElement | null = null;

/** Steps of black stone wound round with chain, and a high back made of ribs. */
function paintSeat(ctx: Ctx): void {
  const m = SIZE.width / 2;
  const y = (up: number) => SIZE.foot - up;
  const box = (x0: number, x1: number, up0: number, up1: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(m + x0), Math.round(y(up1)), Math.round(x1 - x0), Math.round(up1 - up0));
  };
  // Ribs that fan out behind him, the middle ones the highest.
  for (const side of [-1, 1]) for (const [foot, x, high, tip] of [[34, 60, 128, 78], [26, 46, 152, 60], [16, 28, 168, 36], [6, 11, 178, 14]]) {
    const at = (dx: number, up: number): Vec => [m + side * dx, y(up)];
    fillPolygon(ctx, [at(foot - 4, 66), at(x - 5, high * 0.72), at(tip, high), at(x + 4, high * 0.7), at(foot + 5, 66)], BONE.dark);
    fillPolygon(ctx, [at(foot - 2, 66), at(x - 3, high * 0.72), at(tip - 1, high - 3), at(x + 1, high * 0.7), at(foot + 2, 66)], BONE.mid);
    drawLine(ctx, at(foot - 1, 70), at(x - 2, high * 0.72), BONE.light, 1);
    drawLine(ctx, at(x - 2, high * 0.72), at(tip - 1, high - 4), BONE.pale, 1);
  }
  box(-26, 26, 66, 122, IRON.dark);
  box(-23, 23, 66, 119, IRON.mid);
  for (let up = 72; up < 118; up += 9) box(-23, 23, up, up + 1, IRON.dark);
  // Arms, with a wheel on each.
  for (const side of [-1, 1]) {
    const x = side < 0 ? -44 : 26;
    box(x - 1, x + 19, 65, 95, BONE.dark);
    box(x, x + 18, 66, 94, IRON.mid);
    box(x, x + 18, 92, 95, IRON.light);
    box(x + 7, x + 11, 94, 112, IRON.light);
  }
  // Three steps down to the floor, each wider.
  for (const [half, from, to] of [[50, 44, 66], [66, 22, 44], [84, 0, 22]]) {
    box(-half - 1, half + 1, from - 1, to + 1, '#08060a');
    box(-half, half, from, to, '#2a232e');
    box(-half, half, to - 2, to, '#6d6070');
    box(-half, half, from, from + 5, '#17121a');
    for (let x = -half + 9; x < half - 8; x += 17) box(x + ((from / 22) % 2) * 8, x + ((from / 22) % 2) * 8 + 1, from, to - 3, '#17121a');
  }
  // Skulls in the second step: those who sat here before him.
  for (const x of [-46, -24, 24, 46]) {
    box(x - 5, x + 5, 28, 38, BONE.dark);
    box(x - 4, x + 4, 30, 37, BONE.light);
    box(x - 3, x + 3, 27, 31, BONE.mid);
    box(x - 3, x - 1, 32, 34, '#08060a');
    box(x + 1, x + 3, 32, 34, '#08060a');
  }
  // Wound about with chain.
  for (const [x0, up0, x1, up1] of [[-84, 14, -20, 60], [84, 10, 14, 58], [-66, 40, 60, 24]]) for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    link(ctx, m + x0 + (x1 - x0) * t, y(up0 + (up1 - up0) * t - Math.sin(t * Math.PI) * 7), i, IRON.light, IRON.dark);
  }
}

/** One link, seen from the side or edge on by turns. */
function link(ctx: Ctx, x: number, y: number, i: number, light: string, dark: string): void {
  const [px, py] = [Math.round(x), Math.round(y)];
  ctx.fillStyle = dark;
  ctx.fillRect(px - 3, py - 2, 6, 5);
  ctx.fillStyle = light;
  if (i % 2) ctx.fillRect(px - 2, py, 4, 1);
  else {
    ctx.fillRect(px - 2, py - 1, 4, 3);
    ctx.fillStyle = dark;
    ctx.fillRect(px - 1, py, 2, 1);
  }
}

/** One link of a rein: larger and brighter than the rest of the chain in the room, for these are what a sword is for. */
function great(ctx: Ctx, x: number, y: number, i: number, light: string, dark: string): void {
  const [px, py] = [Math.round(x), Math.round(y)];
  ctx.fillStyle = dark;
  ctx.fillRect(px - 5, py - 4, 10, 8);
  ctx.fillStyle = light;
  if (i % 2) ctx.fillRect(px - 2, py - 3, 3, 6);
  else {
    ctx.fillRect(px - 4, py - 3, 8, 6);
    ctx.fillStyle = dark;
    ctx.fillRect(px - 2, py - 1, 4, 2);
  }
}

/** A chain between two places on the picture. `heat` is how far it is worn through, `run` where the light on it has come to. */
function chain(ctx: Ctx, a: Vec, b: Vec, { sag, shake = 0, heat = 0, run = null, colour = '', rein = false }: { sag: number; rein?: boolean; shake?: number; heat?: number; run?: number | null; colour?: string }): void {
  const links = Math.max(2, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / (rein ? 6 : 4.5)));
  for (let i = 0; i <= links; i++) {
    const t = i / links;
    const hump = Math.sin(t * Math.PI);
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t + hump * sag + Math.sin(i * 1.7 + shake * 3) * hump * Math.min(3, shake);
    const lit = run !== null && t <= run && t > run - 0.35;
    const hot = heat > 0 && t > 1 - 0.5 * heat;
    (rein ? great : link)(ctx, x, y, i, lit ? colour : hot ? HOT.light : i % 2 ? LINK.mid : LINK.light, hot ? HOT.mid : LINK.dark);
  }
}

/** The ring in the floor that a rein goes through, and the light in the stone round it. */
function ring(ctx: Ctx, x: number, y: number, colour: string, strength: number): void {
  if (strength > 0) glow(ctx, x, y, 30, colour, strength, 0.5);
  ctx.fillStyle = '#0a070b';
  ctx.fillRect(x - 13, y - 4, 26, 8);
  ctx.fillRect(x - 10, y - 6, 20, 12);
  ctx.fillStyle = '#3b3440';
  ctx.fillRect(x - 11, y - 3, 22, 6);
  ctx.fillRect(x - 8, y - 5, 16, 10);
  ctx.fillStyle = strength > 0 ? colour : '#1a151d';
  for (const [dx, dy] of [[-9, -1], [7, -1], [-1, -4], [-1, 3]]) ctx.fillRect(x + dx, y + dy, 2, 2);
  ctx.fillStyle = '#0a070b';
  ctx.fillRect(x - 5, y - 9, 10, 9);
  ctx.fillStyle = LINK.light;
  ctx.fillRect(x - 4, y - 8, 8, 2);
  ctx.fillRect(x - 4, y - 8, 2, 8);
  ctx.fillRect(x + 2, y - 8, 2, 8);
}

/** How far a pull has gone, 0 to 1, if it is on this rein. */
function pulled({ fighter: f }: GiantLook, rein: string): number | null {
  if (rein === THRONE.old) return f.action.kind === 'enter' && f.action.step >= THRONE.pulls - 14 ? Math.min(1, (f.action.step - THRONE.pulls + 14) / 14) : null;
  const now = attackOf(f);
  return now && KING.pulls.find((p) => p.rein === rein)?.attacks.includes(now.def.id) ? now.at / now.def.steps : null;
}

function rein(look: GiantLook, part: PartState, foot: Vec): Piece[] {
  const { ctx, fighter: f, time } = look;
  const { x, z } = fighters.get('marrow-king').parts!.find((p) => p.id === part.id)!;
  const old = part.id === THRONE.old;
  const whole = old ? f.action.kind === 'enter' && f.action.step < THRONE.snaps : part.there;
  const colour = REIN_COLOURS[part.id];
  // He faces left on his seat.
  const at: Vec = [foot[0] - x, foot[1] - z];
  const wheel: Vec = [foot[0] + WHEELS[part.id][0], foot[1] + WHEELS[part.id][1]];
  const draw = () => {
    const [rx, ry] = [Math.round(at[0]), Math.round(at[1])];
    const pull = pulled(look, part.id);
    if (!whole) {
      ring(ctx, rx, ry, colour, 0);
      // What is left of it: some links by the ring, and the rest hanging from its wheel.
      for (const [i, [dx, dy]] of [[0, -10], [5, -7], [10, -3], [15, -1], [-6, -2], [21, 0]].entries()) link(ctx, rx + dx * Math.sign(wheel[0] - rx || 1), ry + dy, i, LINK.mid, LINK.dark);
      const sways = Math.sin(time / 26 + x) * 3;
      chain(ctx, wheel, [wheel[0] + sways, wheel[1] + (part.id === 'rein-bones' ? 26 : 44)], { sag: 0 });
      return;
    }
    const beat = 0.35 + 0.15 * Math.sin(time / 18);
    ring(ctx, rx, ry, colour, pull === null ? (old ? 0.2 : beat) : 0.6 + 0.4 * pull);
    const heat = part.health === null || old ? 0 : 1 - part.health / part.maxHealth;
    chain(ctx, wheel, [rx, ry - 6], { sag: pull === null ? 7 : 0, shake: pull === null ? (look.flash(part.id) ? 3 : 0) : 2 + (time % 3), heat, rein: true, run: pull === null ? null : Math.min(1.35, pull * 2.6), colour });
    if (heat > 0.3) glow(ctx, rx, ry - 22, 16, '#ff8a3c', 0.5 * heat);
    if (!look.flash(part.id)) return;
    ctx.fillStyle = '#f4ecdc';
    for (let i = 0; i < 9; i++) ctx.fillRect(Math.round(rx + ((wheel[0] - rx) * i) / 40) - 3, ry - 10 - i * 5, 6, 4);
  };
  // The foot of it stands on the floor among those who fight round it.
  return [{ z: whole ? z + ROAD.depth : ROAD.depth + 0.5, draw }];
}

export const throne: GiantDef = {
  id: 'marrow-king',
  pieces(look) {
    const { ctx, fighter: f, time } = look;
    const { x, y } = look.place(f.memory.seat ?? f.x, 0, ROAD.depth);
    const foot: Vec = [x, y];
    const burns = f.phase > 2 && f.action.kind !== 'dead';
    return [
      {
        z: ROAD.depth + 1,
        draw() {
          const beat = Math.max(0, Math.sin(time / (burns ? 7 : 15))) ** 3;
          if (f.action.kind !== 'dead') glow(ctx, foot[0], foot[1] - 110, 120, burns ? '#e8783c' : '#8a2438', (burns ? 0.55 : 0.3) + 0.25 * beat);
          if (!painted) {
            const on = canvasOf(SIZE.width, SIZE.height);
            paintSeat(on);
            painted = on.canvas;
          }
          ctx.drawImage(painted, Math.round(foot[0] - SIZE.width / 2), Math.round(foot[1] - SIZE.foot));
        },
      },
      ...f.parts.flatMap((part) => rein(look, part, foot)),
    ];
  },
};
