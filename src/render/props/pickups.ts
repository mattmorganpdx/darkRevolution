import type { PickupKind } from '../../data/types';
import type { Pickup } from '../../sim/types';
import { drawFlame, glow } from '../light';
import type { RoadFrame } from '../types';
import { project } from '../view';

// One letter to a pixel. A dot is nothing.
const COLOURS: Record<string, string> = {
  o: '#120e14', g: '#f0d596', w: '#fffbe8', e: '#e8a03c', b: '#3f8f8a', c: '#8fe0d0', s: '#6b4a35', l: '#d09a5a', t: '#8a5a30',
};
const ART: Record<PickupKind, string[]> = {
  sparks: ['....o....', '...ogo...', '..oggeo..', '.oggwgeo.', 'oggwwwgeo', '.oegwgeo.', '..oegeo..', '...oeo...', '....o....'],
  flask: ['...ooo...', '...oso...', '..ooooo..', '...oco...', '..obcbo..', '.obcbbbo.', 'obcwbbbbo', 'obcbbbbbo', '.obbbbbo.', '..ooooo..'],
  health: ['...ooooooo...', '..olllllllo..', '.ollwlwlwllo.', 'ollwlwlwllllo', 'olllllllllto', '.ottttttttto.', '..ooooooooo..'],
};
const SHINE: Record<PickupKind, string> = { sparks: '#f0d596', flask: '#8fe0d0', health: '#e8a03c' };

/** A cut gem of light, a bottle, a loaf. Each hangs a little over the road and shines. */
export function drawPickup({ ctx, camera, time }: RoadFrame, { id, kind, x: at, z }: Pickup): void {
  const { x, y } = project(camera, at, 0, z);
  if (x < -20 || x > 500) return;
  const rows = ART[kind];
  const up = 5 + Math.round(1.5 * Math.sin(time / 14 + id));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x - 5, y - 1, 10, 3);
  glow(ctx, x, y - up - rows.length / 2, 18, SHINE[kind], 0.4);
  rows.forEach((row, dy) => [...row].forEach((letter, dx) => {
    if (letter === '.') return;
    ctx.fillStyle = COLOURS[letter];
    ctx.fillRect(x - Math.floor(row.length / 2) + dx, y - up - rows.length + dy, 1, 1);
  }));
}

/** Where the Sparks of a fall lie: cold and green among all the orange, to be seen from far off. */
export function drawFlameOfSparks({ ctx, time }: RoadFrame, { x, y }: { x: number; y: number }): void {
  if (x < -60 || x > 540) return;
  glow(ctx, x, y - 9, 50, '#7fd8b0', 0.5);
  glow(ctx, x, y, 44, '#7fd8b0', 0.45, 0.3);
  drawFlame(ctx, x, y, 20, time, 'sparks');
  for (let i = 0; i < 4; i++) {
    const life = (time * 0.6 + i * 17) % 60;
    ctx.fillStyle = '#d8ffe8';
    ctx.fillRect(Math.round(x + Math.sin(life / 8 + i * 2) * 6), Math.round(y - 10 - life * 0.6), 1, 1);
  }
}
