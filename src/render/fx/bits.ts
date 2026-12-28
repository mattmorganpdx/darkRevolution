// Everything small that flies: sparks, splinters, dust, embers. Places are on the road, so that they fall onto it.
import { PALETTE } from '../palette';
import { drawLine } from '../pixels';
import type { Ctx, Layer } from '../types';
import { project } from '../view';
import type { Pulse } from './pulse';

export type BitKind = 'spark' | 'bone' | 'wood' | 'straw' | 'dirt' | 'dust' | 'ember' | 'mote' | 'cold' | 'leaf';

export interface Bit {
  kind: BitKind;
  x: number;
  y: number;
  z: number;
  /** Pixels a step. */
  vx: number;
  vy: number;
  vz: number;
  /** Steps it lasts. */
  life: number;
  size: number;
}
interface Flying extends Bit {
  age: number;
  /** Its turn and how fast it turns, in radians. */
  turn: number;
  spin: number;
}

interface Way {
  /** Down, a step a step. Embers and motes rise. */
  falls: number;
  /** What is left of its speed after each step. */
  keeps: number;
  /** What is left of its fall when it hits the road. 0 lies where it lands. */
  bounces: number;
}
const WAYS: Record<BitKind, Way> = {
  spark: { falls: 0.16, keeps: 0.93, bounces: 0.35 },
  bone: { falls: 0.2, keeps: 0.985, bounces: 0.45 },
  wood: { falls: 0.2, keeps: 0.98, bounces: 0.35 },
  straw: { falls: 0.07, keeps: 0.94, bounces: 0 },
  dirt: { falls: 0.2, keeps: 0.98, bounces: 0.2 },
  dust: { falls: -0.006, keeps: 0.88, bounces: 0 },
  ember: { falls: -0.012, keeps: 0.965, bounces: 0 },
  mote: { falls: -0.012, keeps: 0.95, bounces: 0 },
  cold: { falls: -0.01, keeps: 0.95, bounces: 0 },
  leaf: { falls: 0.035, keeps: 0.95, bounces: 0 },
};
/** Old ones go first. */
const MOST = 420;

const HOT = ['#ffffff', '#fff0b8', '#ffc45a', PALETTE.ember, '#a83c24'];
const HOLY = ['#ffffff', '#fff3cf', PALETTE.gold, '#d2a558', '#8a6a3a'];
const COLD = ['#ffffff', PALETTE.deadlight, '#7fd8b0', '#4f9a78', '#2f5a4a'];
const SHARDS: Partial<Record<BitKind, readonly [dark: string, light: string]>> = {
  bone: ['#1a1620', '#a9bfcb'],
  wood: ['#4a3020', '#b98757'],
  straw: ['#8a6a30', '#e8c774'],
  dirt: ['#2c2429', '#6e5e60'],
  leaf: ['#1c3a1a', '#7fae48'],
};

export interface Bits extends Layer {
  add(bit: Bit): void;
  readonly count: number;
}

export function createBits(pulse: Pulse): Bits {
  let flying: Flying[] = [];
  const step = (b: Flying) => {
    const { falls, keeps, bounces } = WAYS[b.kind];
    b.age++;
    b.x += b.vx;
    b.z += b.vz;
    b.y += b.vy;
    b.vx *= keeps;
    b.vz *= keeps;
    b.vy = b.vy * keeps - falls;
    b.turn += b.spin;
    if (b.y > 0) return;
    b.y = 0;
    if (falls <= 0) return;
    const hard = -b.vy * bounces;
    b.vy = hard > 0.35 ? hard : 0;
    b.vx *= 0.6;
    b.vz *= 0.6;
    b.spin = b.vy ? -b.spin * 0.7 : 0;
    if (!b.vy) b.turn = Math.round(b.turn / Math.PI) * Math.PI;
  };
  return {
    get count() {
      return flying.length;
    },
    add(bit) {
      const b = { ...bit, age: 0, turn: pulse.luck.float() * 6, spin: (pulse.luck.float() - 0.5) * 0.9 };
      // On its way already in the first frame, or that would be a dot.
      if (b.kind !== 'dust') for (let i = 0; i < 2; i++) step(b);
      flying.push(b);
    },
    update() {
      for (let i = 0; i < pulse.steps; i++) for (const b of flying) step(b);
      flying = flying.filter((b) => b.age < b.life).slice(-MOST);
    },
    under({ ctx, camera }) {
      for (const b of flying) if (b.kind === 'dust') draw(ctx, b, project(camera, b.x, b.y, b.z));
    },
    draw({ ctx, camera }) {
      for (const b of flying) if (b.kind !== 'dust') draw(ctx, b, project(camera, b.x, b.y, b.z));
    },
  };
}

function draw(ctx: Ctx, b: Flying, { x, y }: { x: number; y: number }): void {
  if (x < -20 || x > 500) return;
  const t = b.age / b.life;
  const shard = SHARDS[b.kind];
  if (shard) {
    // Blinks away at the end, as things did on old boards.
    if (t > 0.8 && b.age % 4 < 2) return;
    const [cos, sin] = [Math.cos(b.turn) * b.size, Math.sin(b.turn) * b.size];
    if (b.size > 1.5 && b.kind !== 'straw') drawLine(ctx, [x - cos, y - sin], [x + cos, y + sin], shard[0], 3);
    drawLine(ctx, [x - cos, y - sin], [x + cos, y + sin], shard[1]);
    return;
  }
  if (b.kind === 'dust') {
    const r = Math.round(b.size * (0.5 + t * 1.1));
    ctx.fillStyle = `rgba(172, 150, 142, ${(0.55 * (1 - t)).toFixed(2)})`;
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.round(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(x - half, y + dy - r, half * 2 + 1, 1);
    }
    return;
  }
  const ramp = b.kind === 'mote' ? HOLY : b.kind === 'cold' ? COLD : HOT;
  const colour = ramp[Math.min(ramp.length - 1, Math.floor(t * ramp.length))];
  if (b.kind === 'spark') {
    const long = 2.2 + b.size;
    drawLine(ctx, [x, y], [x - b.vx * long, y + b.vy * long], colour, t < 0.35 && b.size > 1.5 ? 2 : 1);
    return;
  }
  const sway = Math.round(Math.sin(b.age / 6 + b.turn) * 2);
  ctx.fillStyle = colour;
  const s = t < 0.5 && b.size > 1 ? 2 : 1;
  ctx.fillRect(x + sway, y, s, s);
  if (b.kind !== 'ember' && b.size > 1 && b.age % 12 < 5) {
    ctx.fillRect(x + sway - 1, y, s + 2, 1);
    ctx.fillRect(x + sway, y - 1, 1, s + 2);
  }
}
