// The floor drops at one end, and the whole picture leans with it: every column of it a little lower than the one before.
import { patches } from '../../data/patches';
import { VIEW } from '../../data/tuning';
import type { Patch } from '../../sim/types';
import type { Layer } from '../types';

/** Pixels up at one side and down at the other. */
const MOST = 9;
/** Steps it takes to go, and to come back. */
const TAKES = 26;

const ease = (t: number) => Math.min(1, Math.max(0, t)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, t)));

/** How far the picture leans, -1 to 1: the way it goes down. */
export function leanOf({ patch, step, warns, dir }: Pick<Patch, 'patch' | 'step' | 'warns' | 'dir'>): number {
  const { slides, lives } = patches.get(patch);
  if (!slides) return 0;
  return dir * ease((step - warns + TAKES * 0.4) / TAKES) * ease((warns + lives - step) / TAKES);
}

export const createTilt = (): Layer => ({
  // Over all that is drawn already, so it is the last of the layers.
  draw({ ctx, state, options }) {
    const lean = state.patches.reduce((sum, p) => sum + leanOf(p), 0) * MOST * Math.min(1, options.shake * 2);
    const steps = Math.round(Math.abs(lean));
    if (!steps) return;
    const wide = VIEW.width / (2 * steps + 1);
    for (let i = 0; i <= 2 * steps; i++) {
      const by = (i - steps) * Math.sign(lean);
      const [from, to] = [Math.round(i * wide), Math.round((i + 1) * wide)];
      if (by) ctx.drawImage(ctx.canvas, from, 0, to - from, VIEW.height, from, by, to - from, VIEW.height);
    }
  },
});
