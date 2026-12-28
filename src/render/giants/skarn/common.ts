// What more than one piece of him needs.
import { VIEW } from '../../../data/tuning';
import { attackOf } from '../../../sim';
import type { Fighter } from '../../../sim/types';
import { evenStep } from '../../rig/timing';
import type { Ctx } from '../../types';
import { clamp01 } from './paint';

/** The attack he is in, at an even pace, and how far through its wind-up. */
export function windOf(f: Fighter): { id: string; at: number; windup: number; t: number } | null {
  const now = attackOf(f);
  if (!now || f.action.kind !== 'attack') return null;
  const at = evenStep(f.action.step, f.action.windup, now.def);
  return { id: now.def.id, at, windup: now.def.windup, t: clamp01(at / now.def.windup) };
}

/** A black chain from a place to another, its links seen from the side and from the front by turns. */
export function chain(ctx: Ctx, from: { x: number; y: number }, to: { x: number; y: number }, sag = 0): void {
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  const count = Math.max(1, Math.floor(long / 8));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = Math.round(from.x + (to.x - from.x) * t + Math.sin(t * Math.PI) * sag);
    const y = Math.round(from.y + (to.y - from.y) * t);
    if (y < -8 || y > VIEW.height) continue;
    const wide = i % 2 ? 3 : 7;
    ctx.fillStyle = '#050409';
    ctx.fillRect(x - (wide >> 1) - 1, y - 5, wide + 2, 10);
    ctx.fillStyle = '#4a4756';
    ctx.fillRect(x - (wide >> 1), y - 4, wide, 8);
    ctx.fillStyle = '#8f8b9e';
    ctx.fillRect(x + (wide >> 1), y - 4, 1, 6);
    if (wide > 3) {
      ctx.fillStyle = '#050409';
      ctx.fillRect(x - 1, y - 2, 3, 4);
    }
  }
}

/** Dark on the road where a foot will come down: small and faint at first. In its last moments it stays put, and has an edge of light. */
export function shadowOf(ctx: Ctx, x: number, y: number, t: number, locked: boolean, time: number, edge = '#a8d8ff'): void {
  const [rx, ry] = [16 + 42 * t, 6 + 13 * t];
  for (let dy = -Math.round(ry); dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
    ctx.fillStyle = `rgba(3, 2, 8, ${(0.25 + 0.5 * t).toFixed(2)})`;
    ctx.fillRect(x - half, y + dy, half * 2, 1);
    if (!locked || Math.floor(time / 3) % 2) continue;
    ctx.fillStyle = edge;
    ctx.fillRect(x - half - 1, y + dy, 2, 1);
    ctx.fillRect(x + half - 1, y + dy, 2, 1);
  }
}
