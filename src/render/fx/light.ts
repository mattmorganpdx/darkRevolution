// Light over the whole road: a Dawnburst, a Beacon taking fire.
import { ROAD, VIEW } from '../../data/tuning';
import { powers } from '../../sim/powers';
import type { Point } from '../../sim/types';
import { glow } from '../light';
import type { Layer, RoadFrame } from '../types';
import { NEAR_Y, project } from '../view';
import type { Pulse } from './pulse';
import { ring } from './shapes';

interface Burst {
  kind: 'dawn' | 'beacon';
  at: Point;
  radius: number;
  age: number;
}
const LIFE = { dawn: 54, beacon: 110 };
/** Steps for a ring to get to its edge. */
const SWEEP = 22;

/** Light over everything, 0 to 1, by step. With less flashing it comes slowly and stays dim. */
export function washOf(kind: Burst['kind'], age: number, lessFlashing: boolean): number {
  const [most, up] = lessFlashing ? [0.1, 24] : kind === 'dawn' ? [0.34, 3] : [0.26, 10];
  return most * (age < up ? (age + 1) / (up + 1) : Math.max(0, 1 - (age - up) / (LIFE[kind] - up)) ** 2);
}

export function createLight(pulse: Pulse): Layer {
  let bursts: Burst[] = [];
  const reach = ({ radius, age }: Burst) => radius * (1 - (1 - Math.min(1, (age + 3) / SWEEP)) ** 2.2);
  const onRoad = ({ ctx, camera }: RoadFrame, draw: () => void) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, NEAR_Y - ROAD.depth - 8 + camera.shakeY, VIEW.width, ROAD.depth + 30);
    ctx.clip();
    draw();
    ctx.restore();
  };
  return {
    update({ events }) {
      for (const b of bursts) b.age += pulse.steps;
      bursts = bursts.filter((b) => b.age < LIFE[b.kind]);
      for (const e of events) {
        if (e.type === 'powerCast' && powers.get(e.power).dusts) bursts.push({ kind: 'dawn', at: e.at, radius: e.radius, age: 0 });
        if (e.type === 'beaconLit') bursts.push({ kind: 'beacon', at: e.at, radius: 420, age: 0 });
      }
    },
    under(frame) {
      const { ctx, camera } = frame;
      for (const b of bursts) {
        const { x, y } = project(camera, b.at.x, 0, b.at.z);
        const r = reach(b);
        const left = 1 - b.age / LIFE[b.kind];
        onRoad(frame, () => {
          // The road is as deep as it looks, so a ring on it is round.
          glow(ctx, x, y, r * 1.25, '#f0d596', (b.kind === 'dawn' ? 0.7 : 0.4) * left, b.kind === 'dawn' ? 0.8 : 0.3);
          const flat = b.kind === 'dawn' ? 1 : 0.4;
          for (const [back, colour, thick] of [[0, '#ffffff', 3], [5, '#fff3cf', 2], [11, '#f0d596', 2], [19, '#d2a558', 1]] as const) if (r > back + 2 && left > 0.35) ring(ctx, x, y, r - back, (r - back) * flat, colour, thick);
        });
      }
    },
    draw(frame) {
      const { ctx, camera, options } = frame;
      for (const b of bursts) {
        const { x, y } = project(camera, b.at.x, b.kind === 'beacon' ? 60 : 24, b.at.z);
        const r = reach(b);
        const left = 1 - b.age / LIFE[b.kind];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(240, 206, 140, ${washOf(b.kind, b.age, options.lessFlashing).toFixed(3)})`;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        ctx.restore();
        glow(ctx, x, y, b.kind === 'dawn' ? 40 + r * 0.5 : 120, '#f7dca0', (b.kind === 'dawn' ? 0.5 : 0.42) * left * left);
        if (b.kind === 'beacon') continue;
        // Shafts of light stand up along the edge of the ring as it goes.
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + 0.2;
          const z = Math.sin(a) * r;
          if (b.at.z + z < 0 || b.at.z + z > ROAD.depth) continue;
          const high = Math.round((26 + ((i * 7) % 5) * 7) * left);
          const px = Math.round(x + Math.cos(a) * r);
          const foot = Math.round(y + 24 - z);
          ctx.fillStyle = 'rgba(255, 243, 207, 0.55)';
          ctx.fillRect(px - 1, foot - high, 3, high);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px, foot - Math.round(high * 0.7), 1, Math.round(high * 0.7));
        }
      }
    },
  };
}
