// Sparks on their way from the road to the counter at the top of the screen.
import { VIEW } from '../../data/tuning';
import type { Point } from '../../sim/types';
import { PALETTE } from '../palette';
import { drawLine } from '../pixels';
import type { Layer, RoadFrame } from '../types';
import { project } from '../view';
import { between, type Pulse } from './pulse';

/** Where the HUD draws the counter. */
const COUNTER = { x: VIEW.width / 2 - 10, y: 12 };
const MOST_AT_ONCE = 14;

/** How many fly for an amount. */
export const flockOf = (amount: number): number => Math.min(MOST_AT_ONCE, Math.max(amount > 0 ? 1 : 0, Math.round(Math.sqrt(amount) * 1.6)));

interface Flight {
  from: { x: number; y: number };
  /** Where it is thrown first. */
  by: { x: number; y: number };
  age: number;
  life: number;
}

const along = ({ from, by, life }: Flight, age: number) => {
  const t = Math.min(1, Math.max(0, age / life)) ** 1.5;
  const mix = (a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
  return { x: mix(from.x, by.x, COUNTER.x), y: mix(from.y, by.y, COUNTER.y) };
};

export function createFlights(pulse: Pulse): Layer {
  let flights: Flight[] = [];
  let arrived = 99;
  const fly = ({ camera }: RoadFrame, at: Point, amount: number) => {
    const from = project(camera, at.x, at.y + 14, at.z);
    const { luck } = pulse;
    for (let i = flockOf(amount); i > 0; i--) flights.push({ from, by: { x: from.x + between(luck, -90, 90), y: from.y + between(luck, -70, 20) }, age: -i * 1.5, life: between(luck, 30, 44) });
  };
  return {
    update(frame) {
      arrived += pulse.steps;
      for (const f of flights) f.age += pulse.steps;
      if (flights.some((f) => f.age >= f.life)) arrived = 0;
      flights = flights.filter((f) => f.age < f.life);
      for (const e of frame.events) {
        if (e.type === 'sparksGained' || e.type === 'sparksReclaimed' || (e.type === 'pickedUp' && e.kind === 'sparks')) fly(frame, e.at, e.amount);
      }
    },
    draw({ ctx }) {
      for (const f of flights) {
        if (f.age < 0) continue;
        const [now, was] = [along(f, f.age), along(f, f.age - 4)];
        drawLine(ctx, [was.x, was.y], [now.x, now.y], PALETTE.ember);
        ctx.fillStyle = '#ffd878';
        ctx.fillRect(Math.round(now.x) - 1, Math.round(now.y) - 1, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(now.x), Math.round(now.y), 1, 1);
      }
      if (arrived < 7) {
        ctx.fillStyle = '#fff0b8';
        const long = 7 - arrived;
        ctx.fillRect(COUNTER.x - long, COUNTER.y, long * 2 + 1, 1);
        ctx.fillRect(COUNTER.x, COUNTER.y - long, 1, long * 2 + 1);
      }
    },
  };
}
