import type { BeaconPlace } from '../../data/types';
import { drawFlame, glow } from '../light';
import type { RoadFrame } from '../types';
import { project } from '../view';

const STONE = { mid: '#5a515e', light: '#8d8290', dark: '#342d38', line: '#17121a', iron: '#2a2630', ironLight: '#77717f' };

/** A stone pillar with an iron basket on it. Cold, it is grey. Lit, its flame is pale gold. */
export function drawBeacon({ ctx, camera, time }: Pick<RoadFrame, 'ctx' | 'camera' | 'time'>, { x: at, z, small }: BeaconPlace, lit: boolean): void {
  const { x, y } = project(camera, at, 0, z);
  if (x < -80 || x > 560) return;
  const rect = (dx: number, up: number, width: number, height: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x + dx, y - up, width, height);
  };
  const block = (half: number, up: number, height: number) => {
    rect(-half - 1, up + 1, half * 2 + 2, height + 1, STONE.line);
    rect(-half, up, half * 2, height, STONE.mid);
    rect(-half, up, half * 2, 1, lit ? '#f0d596' : STONE.light);
    rect(half - 3, up + 1, 3, height - 1, STONE.dark);
    rect(-half, up + 1, 1, height - 1, STONE.light);
  };
  const high = small ? 22 : 44;
  rect(-22, 1, 44, 4, 'rgba(0, 0, 0, 0.45)');
  block(small ? 12 : 18, 5, 6);
  block(small ? 9 : 14, 10, 5);
  block(small ? 5 : 8, high, high - 10);
  // Dawn, cut into the stone: half a sun and its rays.
  const mark = lit ? '#fff0c0' : STONE.dark;
  const middle = Math.round(high * 0.66);
  rect(-3, middle, 6, 1, mark);
  rect(-2, middle + 1, 4, 1, mark);
  for (const [dx, up] of [[-5, 2], [-3, 4], [0, 5], [3, 4], [5, 2]]) if (!small) rect(dx - (dx > 0 ? 1 : 0), middle + up, 1, 2, mark);
  block(small ? 8 : 12, high + 4, 4);
  // The basket.
  const [half, foot] = small ? [7, high + 4] : [11, high + 4];
  rect(-half, foot + 3, half * 2, 3, STONE.iron);
  if (lit) {
    glow(ctx, x, y - foot - 12, small ? 30 : 46, '#f0d596', 0.6);
    drawFlame(ctx, x, y - foot - 2, small ? 20 : 34, time, 'holy');
  } else for (let dx = -half + 2; dx < half - 1; dx += 3) rect(dx, foot + 6 + (dx & 1), 3, 4, '#1c181f');
  for (const dx of [-half - 1, -Math.round(half / 2), Math.round(half / 2) - 1, half - 1]) {
    rect(dx, foot + 11, 2, 11, STONE.iron);
    rect(dx, foot + 11, 1, 3, STONE.ironLight);
  }
  rect(-half - 1, foot + 9, half * 2 + 2, 2, STONE.iron);
}
