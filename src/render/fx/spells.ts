// The moment of a spell, and what stays about whoever cast it. A Dawnburst has light of its own (`light.ts`).
import { STAND } from '../../data/classes/warden';
import type { Point } from '../../sim/types';
import { glow } from '../light';
import { drawLine, fillPolygon } from '../pixels';
import type { Layer } from '../types';
import { project } from '../view';
import type { Pulse } from './pulse';
import { ring } from './shapes';

/** Of each spell that is more than its sparks: its colours from the outside in, how far it goes, and how long it takes. */
const LOOKS: Partial<Record<string, { colours: readonly [string, string, string]; radius: number; life: number }>> = {
  mend: { colours: ['#d2a558', '#f7e2ae', '#ffffff'], radius: 26, life: 26 },
  stand: { colours: ['#46608a', '#a9c4dc', '#f4fbff'], radius: 40, life: 24 },
  bulwark: { colours: ['#46608a', '#a9c4dc', '#f4fbff'], radius: 104, life: 28 },
  shot: { colours: ['#28705f', '#7fe0c0', '#ffffff'], radius: 24, life: 14 },
  volley: { colours: ['#28705f', '#7fe0c0', '#ffffff'], radius: 34, life: 22 },
  brand: { colours: ['#8c2f22', '#ffa04a', '#fff0c8'], radius: 32, life: 22 },
  pyre: { colours: ['#8c2f22', '#ffa04a', '#fff0c8'], radius: 60, life: 28 },
};

interface Cast {
  power: string;
  at: Point;
  age: number;
}

export function createSpells(pulse: Pulse): Layer {
  let casts: Cast[] = [];
  return {
    update({ events }) {
      for (const c of casts) c.age += pulse.steps;
      casts = casts.filter((c) => c.age < LOOKS[c.power]!.life);
      for (const e of events) if (e.type === 'powerCast' && LOOKS[e.power]) casts.push({ power: e.power, at: e.at, age: 0 });
    },
    under({ ctx, camera, state, options, time }) {
      for (const { power, at, age } of casts) {
        const { colours: [far, mid, near], radius, life } = LOOKS[power]!;
        const t = age / life;
        const r = radius * (1 - (1 - Math.min(1, (age + 3) / (life * 0.7))) ** 2);
        const { x, y } = project(camera, at.x, 0, at.z);
        for (const [back, colour] of [[0, near], [4, mid], [9, far]] as const) if (r > back + 3 && t < 0.85) ring(ctx, x, y, r - back, (r - back) * 0.45, colour, back ? 1 : 2);
      }
      // Whoever Stands has stone under him. It goes out from the edge as it runs out.
      for (const f of state.fighters) {
        if (f.stands <= 0) continue;
        const { x, y } = project(camera, f.x, 0, f.z);
        const left = f.stands / STAND.lasts;
        const lit = options.lessFlashing || left > 0.25 || Math.floor(time / 4) % 2 === 0;
        ring(ctx, x, y, 21, 9, lit ? '#a9c4dc' : '#46608a', 2);
        ring(ctx, x, y, 21 * left, 9 * left, '#f4fbff');
      }
    },
    draw({ ctx, camera, state, time }) {
      for (const { power, at, age } of casts) {
        const { colours, radius, life } = LOOKS[power]!;
        const t = age / life;
        const { x, y } = project(camera, at.x, 26, at.z);
        glow(ctx, x, y, Math.min(70, radius), colours[1], 0.6 * (1 - t));
        // Up they go, over the top of the picture, before they come down.
        if (power === 'volley') for (let i = 0; i < 9; i++) {
          const up = 20 + (age + (i * 5) % 7) * 15;
          const lean = (i - 4) * 0.13;
          const tip: [number, number] = [x + lean * up, y - up];
          drawLine(ctx, [tip[0] - lean * 20, tip[1] + 20], tip, '#12201c', 3);
          drawLine(ctx, [tip[0] - lean * 20, tip[1] + 20], tip, '#dcfff0');
          drawLine(ctx, [tip[0] - lean * 40, tip[1] + 40], [tip[0] - lean * 24, tip[1] + 24], 'rgba(127, 224, 192, 0.5)');
        }
      }
      // Four small slabs of stone go round him, before him and behind.
      for (const f of state.fighters) {
        if (f.stands <= 0) continue;
        const { x, y } = project(camera, f.x, f.y, f.z);
        const up = Math.min(1, (STAND.lasts - f.stands + 4) / 12);
        for (let i = 0; i < 4; i++) {
          const a = time / 26 + (i * Math.PI) / 2;
          const [sx, sy] = [Math.round(x + Math.cos(a) * 21), Math.round(y - 22 * up - Math.sin(a) * 5)];
          const half = 2 + Math.round(2 * Math.abs(Math.sin(a)));
          fillPolygon(ctx, [[sx - half - 1, sy - 8], [sx + half + 1, sy - 8], [sx + half + 1, sy + 3], [sx, sy + 9], [sx - half - 1, sy + 3]], '#12131a');
          fillPolygon(ctx, [[sx - half, sy - 7], [sx + half, sy - 7], [sx + half, sy + 3], [sx, sy + 8], [sx - half, sy + 3]], '#76869a');
          ctx.fillStyle = '#dff0ff';
          ctx.fillRect(sx - half, sy - 7, half * 2, 1);
          ctx.fillRect(sx, sy - 4, 1, 7);
        }
      }
    },
  };
}
