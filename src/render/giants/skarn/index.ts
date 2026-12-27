// Skarn, the Walking Mountain (GDD §7.4). Two legs, a tail, and now and then a head: the rest of him is above the picture.
// The sim's parts and the step he is at say where everything is; nothing here decides a hit.
import { DESCENT } from '../../../data/crowd';
import { SKARN } from '../../../data/fighters/skarn';
import { ROAD, VIEW } from '../../../data/tuning';
import { isAlive } from '../../../sim';
import { partOf } from '../../../sim/parts';
import type { Fighter } from '../../../sim/types';
import { glow } from '../../light';
import { fillPolygon } from '../../pixels';
import { FLASH } from '../../rig/figure';
import type { Ctx } from '../../types';
import type { GiantDef, GiantLook, Piece } from '../types';
import { chain, windOf } from './common';
import { fallen, paintsOfMouth } from './fall';
import { headArt, placesOf } from './head';
import { legArt, levelOf } from './leg';
import { clamp01, lay } from './paint';
import { paintsOfTail, raisedTail } from './tail';

const BLUE = '#4fa0ff';
/** High enough for all of a leg to be out of the picture. */
const AWAY = 300;
const inward = (t: number) => clamp01(t) ** 2;
const outward = (t: number) => 1 - (1 - clamp01(t)) ** 2;

type FootId = 'near-foot' | 'far-foot';

/** How far off the ground a foot is. */
function heightOf(f: Fighter, foot: FootId): number {
  const { action } = f;
  if (action.kind === 'enter') {
    const lands = foot === 'far-foot' ? DESCENT.far : DESCENT.near;
    return AWAY * (1 - inward((action.step - lands + 9) / 9));
  }
  const now = windOf(f);
  if (now?.id !== (foot === 'near-foot' ? 'skarn.stamp-near' : 'skarn.stamp-far')) return 0;
  const { up } = SKARN.stamp;
  if (now.at >= now.windup) return 0;
  const [rises, falls] = [inward(now.at / (up + 12)), inward((now.at - now.windup + 7) / 7)];
  return AWAY * Math.min(rises, 1 - falls);
}

/** Dark on the road where a foot will come down: small and faint at first. In its last moments it stays put, and has a blue edge. */
function shadowOf(ctx: Ctx, x: number, y: number, t: number, locked: boolean, time: number): void {
  const [rx, ry] = [16 + 42 * t, 6 + 13 * t];
  for (let dy = -Math.round(ry); dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
    ctx.fillStyle = `rgba(3, 2, 8, ${(0.25 + 0.5 * t).toFixed(2)})`;
    ctx.fillRect(x - half, y + dy, half * 2, 1);
    if (!locked || Math.floor(time / 3) % 2) continue;
    ctx.fillStyle = '#a8d8ff';
    ctx.fillRect(x - half - 1, y + dy, 2, 1);
    ctx.fillRect(x + half - 1, y + dy, 2, 1);
  }
}

function leg(look: GiantLook, foot: FootId): Piece[] {
  const { ctx, fighter: f, time, elves } = look;
  const part = partOf(f, foot);
  const up = heightOf(f, foot);
  const now = windOf(f);
  const pieces: Piece[] = [];
  const at = look.at(foot);
  const landing = f.action.kind === 'enter' ? clamp01((f.action.step - DESCENT.fire - 16) / (DESCENT.near - DESCENT.fire - 16)) : now ? clamp01((now.at - SKARN.stamp.up) / (now.windup - SKARN.stamp.up)) : 0;
  if (up > 0 && landing > 0 && (f.action.kind !== 'enter' || foot === 'near-foot')) {
    const locked = f.action.kind !== 'enter' && !!now && now.at >= now.windup - SKARN.stamp.locks;
    pieces.push({ z: ROAD.depth + 2, draw: () => shadowOf(ctx, at.x, at.y - 4, landing, locked, time) });
  }
  if (up >= AWAY) return pieces;

  const gone = f.action.kind === 'stoop' && !part.warded;
  const burns = !part.warded && f.action.kind !== 'enter' ? true : f.action.kind === 'enter' && foot === 'near-foot' && f.action.step >= DESCENT.near;
  const level = burns ? (gone ? 3 : f.action.kind === 'enter' ? 1 : levelOf((part.health ?? 0) / Math.max(1, part.maxHealth))) : null;
  // Fire runs down into it before he calls more of it from above.
  const calls = now && !now.id.startsWith('skarn.stamp') && now.at < now.windup ? now.t : 0;
  const hides = elves.some((e) => e.z > f.z + part.z && Math.abs(e.x - (f.x + f.facing * part.x)) < 62);
  pieces.push({
    // The far one is behind everybody, whatever depth it is hit at.
    z: foot === 'far-foot' ? ROAD.depth + 1 : f.z + part.z,
    draw() {
      const name = `leg ${foot} ${level}`;
      const hip = (f.facing * part.x * -0.42) / 300;
      // One that has given way shakes, and leans.
      const shake = gone ? Math.round(Math.sin(time * 1.3)) : 0;
      const bend = gone ? 26 * Math.sin(clamp01(f.action.step / 30) * Math.PI * 0.5) : 0;
      ctx.save();
      // Whoever is behind it can be seen through it.
      if (hides && foot === 'near-foot') ctx.globalAlpha = 0.55;
      const lean = (high: number) => high * hip + Math.sin(clamp01(high / 260) * Math.PI) * bend;
      lay(ctx, legArt(foot, level), at.x + shake, at.y - Math.round(up), { lean });
      if (look.flash(foot)) {
        // Only the foot goes pale: all of him would light up the whole picture.
        ctx.beginPath();
        ctx.rect(0, at.y - 58, VIEW.width, 64);
        ctx.clip();
        ctx.globalAlpha = 0.6;
        lay(ctx, legArt(foot, level), at.x + shake, at.y - Math.round(up), { lean, flat: { id: name, colour: FLASH } });
      }
      ctx.restore();
      if (level !== null && up < 60) {
        const beat = 0.5 + 0.5 * Math.sin(time / 11);
        glow(ctx, at.x, at.y - 22 - up, 46 + level * 10, BLUE, 0.16 + level * 0.09 + beat * 0.1 + calls * 0.35);
      }
      if (calls) glow(ctx, at.x + Math.round(150 * hip), at.y - 150, 70, BLUE, calls * 0.3);
      const ring = { x: at.x + 2 + 70 * hip, y: at.y - 78 - up };
      chain(ctx, ring, { x: ring.x + (foot === 'near-foot' ? -26 : 34), y: -10 }, Math.sin(time / 50 + part.z) * 4);
    },
  });
  return pieces;
}

/** Where his head is between the sky and the road, from 0 down to 1, and how wide its mouth is open. */
function headNow(f: Fighter): { down: number; open: number } | null {
  const { action } = f;
  if (action.kind === 'enter') {
    const { near, bows, shouts, rises, steps } = DESCENT;
    const [comes, goes] = [outward((action.step - near - 8) / (bows - near - 8)), inward((action.step - rises) / (steps - rises))];
    if (action.step < near + 8) return null;
    return { down: comes * (1 - goes) * 0.94, open: action.step >= shouts - 4 && action.step < rises - 6 ? 22 : 8 };
  }
  if (action.kind !== 'stoop') return null;
  const { comes, goes } = SKARN.stoop;
  const { step } = action;
  const lies = action.length - comes - goes;
  const lands = inward(step / comes);
  const hop = step >= comes && step < comes + 14 ? Math.sin(((step - comes) / 14) * Math.PI) * 0.03 : 0;
  return { down: Math.max(0, lands - hop - inward((step - comes - lies) / goes)), open: step < comes ? 22 : step > comes + lies - 20 ? 8 : step % 90 < 24 ? 8 : 0 };
}

function head(look: GiantLook): Piece[] {
  const { ctx, fighter: f, time } = look;
  const now = headNow(f);
  if (!now || now.down <= 0) return [];
  const { down, open } = now;
  const flip = f.action.kind === 'stoop' && f.memory.looks === 1;
  const way = flip ? -1 : 1;
  const comes = f.action.kind === 'enter';
  // As he comes in it is in front of his foot, for all to see.
  const at = comes ? look.at('near-foot', 62, 10) : look.at('head');
  const pieces: Piece[] = [];
  if (!comes) pieces.push({ z: ROAD.depth + 2, draw: () => shadowOf(ctx, at.x, at.y - 3, down, false, time) });
  pieces.push({
    // On the road it lies before his own feet: it is what there is to hit.
    z: comes ? ROAD.depth + 0.5 : f.z + Math.min(partOf(f, 'head').z, partOf(f, 'near-foot').z - 1),
    draw() {
      const breath = down > 0.98 ? Math.round(Math.sin(time / 16)) : 0;
      const y = at.y - Math.round(310 * (1 - down)) + breath;
      lay(ctx, headArt(open), at.x, y, { flip, flat: look.flash('head') ? { id: `head ${open}`, colour: FLASH } : null });
      const { ring, eye } = placesOf(open);
      glow(ctx, at.x + way * eye[0], y - eye[1], 12, '#b8f0d0', 0.7);
      if (open > 0) glow(ctx, at.x + way * 6, y - 20, 34, BLUE, 0.25 + open / 60);
      chain(ctx, { x: at.x + way * (ring[0] - 4), y: y - ring[1] - 8 }, { x: at.x + way * (ring[0] + 34), y: -12 }, 8 + Math.sin(time / 30) * 3);
    },
  });
  return pieces;
}

/** The spike of glass that his own fire leaves in the sand, and that he then treads on. */
function spike(look: GiantLook): Piece[] {
  const { ctx, fighter: f } = look;
  const { action } = f;
  if (action.kind !== 'enter' || action.step < DESCENT.fire - 14) return [];
  const { x, y } = look.at('near-foot');
  const since = action.step - DESCENT.fire;
  const broken = action.step >= DESCENT.near;
  return [{
    z: f.z + partOf(f, 'near-foot').z + 0.5,
    draw() {
      if (since < 18) {
        // As the fire that falls all along the beach.
        const half = 24 * (since < 0 ? 0.2 + (since + 14) / 20 : 1 - since / 20);
        for (const [share, colour] of [[1, '#2350b8'], [0.74, BLUE], [0.46, '#a8d8ff'], [0.22, '#ffffff']] as const) {
          ctx.fillStyle = colour;
          for (let row = -8; row < y + 4; row += 4) ctx.fillRect(Math.round(x - half * share + Math.sin(row / 9 + action.step * 0.9) * 3 * share), row, Math.max(1, Math.round(half * share * 2)), 4);
        }
        glow(ctx, x, y - 30, 90, BLUE, 0.5);
      }
      if (since < 0 || broken) return;
      const heat = clamp01(1 - since / 90);
      for (const [dx, wide, high, lean] of [[-13, 9, 16, -5], [12, 10, 20, 6], [-4, 13, 36, -2], [5, 9, 27, 3]] as const) {
        fillPolygon(ctx, [[x + dx - wide / 2 - 1, y + 2], [x + dx + lean, y - high - 2], [x + dx + wide / 2 + 1, y + 2]], '#070b1c');
        fillPolygon(ctx, [[x + dx - wide / 2, y + 1], [x + dx + lean, y - high], [x + dx + wide / 2, y + 1]], heat > 0.6 ? '#a8d8ff' : heat > 0.25 ? '#3f7fd8' : '#24406e');
        fillPolygon(ctx, [[x + dx, y + 1], [x + dx + lean, y - high], [x + dx + wide / 2, y + 1]], heat > 0.4 ? '#ffffff' : '#8fc4f4');
      }
      glow(ctx, x, y - 14, 40, BLUE, 0.2 + heat * 0.6);
    },
  }];
}

/** Blue light at the top of the picture, where his mouth must be, before fire comes down. */
function gathering(look: GiantLook): Piece[] {
  const { ctx, fighter: f, time } = look;
  const now = windOf(f);
  if (!now || now.id.startsWith('skarn.stamp') || now.id === 'skarn.sweep') return [];
  const left = now.at < now.windup ? now.t : clamp01(1 - (now.at - now.windup) / 60);
  const x = look.at(null, 60).x;
  return [{ z: ROAD.depth + 3, draw: () => glow(ctx, x, 0, 150, BLUE, left * (0.62 + 0.1 * Math.sin(time / 3)), 0.6) }];
}

/** All that has to be painted, one a frame while he is still on his way, so that no moment of the fight waits for it. */
const PAINTS: ReadonlyArray<() => unknown> = [
  ...(['far-foot', 'near-foot'] as const).flatMap((foot) => [null, 0, 1, 2, 3].map((level) => () => legArt(foot, level))),
  ...[0, 8, 22].map((open) => () => headArt(open)),
  ...paintsOfTail,
  ...paintsOfMouth,
];

export const skarnGiant: GiantDef = {
  id: 'skarn',
  pieces(look) {
    const { fighter: f } = look;
    if (f.action.kind === 'enter') PAINTS[f.action.step]?.();
    if (!isAlive(f)) return fallen(look);
    return [...gathering(look), ...raisedTail(look), ...leg(look, 'far-foot'), ...leg(look, 'near-foot'), ...spike(look), ...head(look)];
  },
  glint(look) {
    const now = windOf(look.fighter);
    if (now?.id === 'skarn.stamp-near') return look.at('near-foot', 0, 60);
    if (now?.id === 'skarn.stamp-far') return look.at('far-foot', 0, 60);
    if (now?.id === 'skarn.sweep') return { x: VIEW.width - 40, y: 90 };
    return { x: look.at(null, 60).x, y: 14 };
  },
};
