// The Marrow chains, wherever they hang: black, with a cold edge to each link.
import type { Vec } from './pixels';
import type { Ctx } from './types';

const INK = { line: '#0a080d', body: '#262330', light: '#7a768c' };

/** From one place to another, hanging down between them by `sag`. Whole pixels, a link every four. */
export function hangChain(ctx: Ctx, [x0, y0]: Vec, [x1, y1]: Vec, sag: number, size: 1 | 2 = 1): void {
  const long = Math.hypot(x1 - x0, y1 - y0) + sag;
  const count = Math.max(2, Math.round(long / (size === 2 ? 6 : 4)));
  const [half, w] = size === 2 ? [3, 5] : [2, 3];
  const at = (i: number): Vec => {
    const t = i / count;
    return [Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t))];
  };
  const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
  ctx.fillStyle = INK.line;
  for (let i = 0; i <= count; i++) ctx.fillRect(at(i)[0] - half, at(i)[1] - half, half * 2 + 1, half * 2 + 1);
  for (let i = 0; i <= count; i++) {
    const [x, y] = at(i);
    ctx.fillStyle = INK.body;
    if (i % 2) ctx.fillRect(x - (w >> 1), y - (w >> 1), w, w);
    else ctx.fillRect(x - (steep ? 1 : w >> 1), y - (steep ? w >> 1 : 1), steep ? size + 1 : w + 1, steep ? w + 1 : size + 1);
    ctx.fillStyle = INK.light;
    ctx.fillRect(x - (i % 2 ? w >> 1 : 0), y - (w >> 1), i % 2 ? size : 1, 1);
  }
}
