// Large bright shapes that last a moment: the star of an impact, rings, streaks, the glint of a wind-up.
import { matterOf, sizeOf } from '../../data/blows';
import { attacks, strikeOf } from '../../data/attacks';
import { fighters } from '../../data/fighters';
import { isCharge } from '../../data/gifts';
import type { HarmKind } from '../../data/types';
import { weaponFor } from '../../data/weapons';
import type { Fit, Point, Side, SimEvent, SimState } from '../../sim/types';
import { fillPolygon } from '../pixels';
import type { Ctx, Layer, RoadFrame } from '../types';
import { project } from '../view';
import type { Pulse } from './pulse';

interface Shape {
  life: number;
  /** `age` is in steps from 0, and `t` the same from 0 to 1. */
  draw(frame: RoadFrame, age: number, t: number): void;
}

/** From the outside in. */
type Glow = readonly [string, string, string];
const COLOURS: Record<Fit | 'elf' | 'metal' | 'holy' | 'pod', Glow> = {
  right: ['#f08a34', '#ffd878', '#ffffff'],
  plain: ['#7fa8c8', '#e4f0f8', '#ffffff'],
  wrong: ['#5f6a78', '#a9b6c2', '#e0e8ee'],
  elf: ['#a8323a', '#ff8a5a', '#fff0e0'],
  metal: ['#5a7fa8', '#bfe0ff', '#ffffff'],
  holy: ['#d2a558', '#f7e2ae', '#ffffff'],
  pod: ['#3c8a2a', '#c4ff7a', '#ffffff'],
};
/** The colour each weapon comes in with. */
export const STREAKS: Readonly<Record<string, Glow>> = {
  sword: ['#3a78b8', '#8fd0ff', '#f4fbff'],
  twinhead: ['#b84a24', '#ff9a4a', '#fff0c8'],
  spear: ['#3a8a68', '#8af0be', '#f2fff8'],
  fangs: ['#8a7a24', '#ffe45a', '#fffce0'],
  reaper: ['#6a3a9a', '#c890ff', '#faf0ff'],
  chainstar: ['#a83a5a', '#ff8aa0', '#fff0f2'],
};
const OTHER: Glow = COLOURS.plain;

/** A dash blow or a held one. */
const rushes = (attack: string): boolean => {
  const set = weaponFor(attack)?.hit;
  return set?.dash === attack || set?.held === attack;
};

const RAD = Math.PI / 180;
/** Thin triangles from a middle. */
function star(ctx: Ctx, x: number, y: number, spikes: ReadonlyArray<readonly [angle: number, long: number]>, wide: number, colour: string): void {
  for (const [angle, long] of spikes) {
    const [cos, sin] = [Math.cos(angle * RAD), -Math.sin(angle * RAD)];
    fillPolygon(ctx, [[x + sin * wide, y - cos * wide], [x + cos * long, y + sin * long], [x - sin * wide, y + cos * wide], [x - cos * wide, y - sin * wide]], colour);
  }
}

/** A ring of whole pixels. */
export function ring(ctx: Ctx, x: number, y: number, rx: number, ry: number, colour: string, thick = 1): void {
  if (rx < 1 || ry < 1) return;
  ctx.fillStyle = colour;
  const round = Math.ceil(Math.max(rx, ry) * 6.3);
  let [px, py] = [NaN, NaN];
  for (let i = 0; i < round; i++) {
    const a = (i / round) * Math.PI * 2;
    const [qx, qy] = [Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry)];
    if (qx === px && qy === py) continue;
    [px, py] = [qx, qy];
    ctx.fillRect(qx, qy, thick, thick);
  }
}

/** Short lines that point at a middle, from `near` to `far` of it. */
function rays(ctx: Ctx, x: number, y: number, near: number, far: number, count: number, turn: number, colour: string, { flat = 1, wide = 1.4 } = {}): void {
  for (let i = 0; i < count; i++) {
    const a = turn + (i / count) * Math.PI * 2;
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    // Every other one is shorter, so that it is a burst and not a wheel.
    const end = i % 2 ? far : near + (far - near) * 0.6;
    const at = (r: number, side: number): [number, number] => [x + cos * r - sin * side, y + (sin * r + cos * side) * flat];
    fillPolygon(ctx, [at(near, 0), at((near + end) / 2, wide), at(end, 0), at((near + end) / 2, -wide)], colour);
  }
}

/** The spikes of a star for each kind of harm, as shares of its size: a slash, a burst, a thrust. */
function spikesOf(kind: HarmKind, dir: Side): Array<[number, number]> {
  const way = dir > 0 ? 0 : 180;
  switch (kind) {
    case 'cut':
      return [[way + dir * 38, 1.9], [way + 180 + dir * 38, 1.5], [way - dir * 52, 0.6], [way + 180 - dir * 52, 0.6]];
    case 'crush':
      return [0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => [a + 12, i % 2 ? 0.75 : 1.35]);
    case 'pierce':
      return [[way, 2.3], [way + 180, 0.9], [90, 0.5], [270, 0.5]];
    // Licks upwards.
    case 'fire':
      return [[90, 1.7], [65, 1.1], [115, 1.1], [35, 0.7], [145, 0.7]];
  }
}

export function createShapes(pulse: Pulse): Layer {
  let shapes: Array<Shape & { age: number }> = [];
  const show = (shape: Shape) => shapes.push({ ...shape, age: 0 });

  const impact = (at: Point, kind: HarmKind, dir: Side, hold: number, glow: Glow, more = 1) => {
    const size = (10 + hold * 0.95) * more;
    const tilt = pulse.luck.float() * 16 - 8;
    show({
      life: 5 + hold,
      draw({ ctx, camera, options }, age, t) {
        const { x, y } = project(camera, at.x, at.y, at.z);
        // Large for an instant, then out of the way of the two it is between.
        const now = size * (age < 2 ? 1 : t < 0.45 ? 0.62 : 0.62 * (1 - (t - 0.45) / 0.55));
        glow.forEach((colour, i) => {
          if (options.lessFlashing && i === 2) return;
          const share = [1, 0.68, 0.38][i];
          star(ctx, x, y, spikesOf(kind, dir).map(([a, long]) => [a + tilt, long * now * share]), Math.max(1, now * 0.26 * share), colour);
        });
      },
    });
  };
  /** Rays that fly out of a place. `flat` lays them on the road. */
  const burst = (at: Point, to: number, life: number, glow: Glow, { flat = 1, from = 6, count = 10 } = {}) => {
    const turn = pulse.luck.float();
    show({
      life,
      draw({ ctx, camera }, _, t) {
        const { x, y } = project(camera, at.x, at.y, at.z);
        const [far, near] = [from + (to - from) * (1 - (1 - t) ** 2.6), from + (to - from) * t ** 0.8];
        if (far - near < 2) return;
        rays(ctx, x, y, near, far, count, turn, glow[t < 0.35 ? 2 : t < 0.7 ? 1 : 0], { flat, wide: 1.6 * (1 - t) + 0.5 });
      },
    });
  };
  /** Lines of speed behind somebody, and a hoop as the weapon comes out, in the colour of the weapon that comes in. */
  const streak = (who: number, glow: Glow) =>
    show({
      life: 15,
      draw({ ctx, camera, state }, age, t) {
        const f = state.fighters.find((each) => each.id === who);
        if (!f) return;
        const { x, y } = project(camera, f.x, f.y, f.z);
        const back = -f.facing;
        [9, 17, 25, 33, 41].forEach((up, i) => {
          const long = (54 - Math.abs(i - 2) * 11) * (1 - t);
          const start = x + back * (4 + age * 1.6 + (i % 2) * 5);
          glow.forEach((colour, k) => {
            const share = [1, 0.7, 0.35][k];
            const thick = 2.2 - k * 0.7;
            fillPolygon(ctx, [[start, y - up - thick], [start + back * long * share, y - up], [start, y - up + thick]], colour);
          });
        });
        if (t < 0.4) ring(ctx, x, y - 24, 12 + 40 * t, 11 + 36 * t, glow[t < 0.2 ? 2 : 1], 2);
      },
    });
  /** Larger for a larger attack. For a great one, light is drawn in to its weapon until it falls. */
  const glint = (who: number, attack: string, windup: number) => {
    const def = attacks.get(attack);
    const size = sizeOf(def);
    const winding = (state: SimState) => {
      const f = state.fighters.find((each) => each.id === who);
      return f?.action.kind === 'attack' && f.action.attack === attack ? f.action.step : null;
    };
    show({
      life: 16,
      draw({ ctx, marks, state, options }, _, t) {
        const tip = marks.get(who)?.tip;
        if (!tip || winding(state) === null) return;
        const r = (9 + 15 * size) * (options.lessFlashing ? 0.7 : 1) * Math.sin(Math.min(1, t * 1.25 + 0.2) * Math.PI);
        if (r < 1) return;
        const spikes = [[90, 1], [270, 1], [0, 1.25], [180, 1.25], [45, 0.45], [135, 0.45], [225, 0.45], [315, 0.45]] as const;
        (['#e05548', '#ffd878', '#ffffff'] as const).forEach((colour, i) => star(ctx, tip.x, tip.y, spikes.map(([a, long]) => [a, long * r * [1, 0.75, 0.5][i]] as const), Math.max(1, 2.6 - i * 0.6), colour));
      },
    });
    if (size < 0.7) return;
    show({
      life: windup * 2,
      draw({ ctx, marks, state }) {
        const step = winding(state);
        const tip = marks.get(who)?.tip;
        if (!tip || step === null || step >= windup) return;
        const left = 1 - step / windup;
        const near = 5 + 30 * size * left;
        rays(ctx, tip.x, tip.y, near, near + 5 + 9 * (1 - left), 8, 0.4, left > 0.5 ? '#c03c3e' : left > 0.2 ? '#ff8a5a' : '#fff0e0');
      },
    });
  };

  const hear = (e: SimEvent, state: SimState) => {
    const high = (who: number, share: number) => {
      const f = state.fighters.find((each) => each.id === who);
      return f ? fighters.get(f.def).size.height * share : 24;
    };
    switch (e.type) {
      case 'attackStarted':
        if (fighters.get(e.def).weapons.length === 0) glint(e.who, e.attack, e.windup);
        else if (rushes(e.attack)) streak(e.who, STREAKS[e.weapon ?? ''] ?? OTHER);
        else if (isCharge(state.fighters.find((f) => f.id === e.who)?.action)) streak(e.who, STREAKS.sword);
        break;
      case 'hit': {
        const whom = state.fighters.find((f) => f.id === e.whom);
        const by = state.fighters.find((f) => f.id === e.who);
        const hurt = whom?.team === 'elves';
        const holy = !!by?.glow && !!whom && matterOf(fighters.get(whom.def)) === 'bone';
        // A hammer blow is large enough without: whoever is under it should be seen.
        impact(e.at, e.kind, e.dir, e.hold, hurt ? COLOURS.elf : holy ? COLOURS.holy : COLOURS[e.fit], hurt ? 0.7 + 1.1 * sizeOf(strikeOf(e.attack)) : (e.kind === 'crush' ? 0.62 : 1) * (e.fit === 'right' || holy ? 1.45 : e.fit === 'wrong' ? 0.85 : 1));
        if (e.fit === 'right' || e.fells || e.hold >= 8) burst(e.at, 26 + e.hold * 2.4, 9 + e.hold / 2, hurt ? COLOURS.elf : COLOURS.right, { from: 12, count: 12 });
        break;
      }
      case 'guarded':
        impact(e.at, 'crush', e.dir, 4, COLOURS.metal, 0.75);
        burst(e.at, 24, 10, COLOURS.metal, { count: 7 });
        break;
      case 'missileSentBack':
        impact(e.at, 'crush', e.dir, 8, COLOURS.pod, 1.1);
        burst(e.at, 54, 16, COLOURS.pod, { from: 12, count: 14 });
        break;
      case 'turned':
        impact(e.at, 'crush', e.dir, 2, COLOURS.wrong, 0.6);
        break;
      case 'missileEnded':
        if (e.how === 'struck') burst(e.at, 20, 9, COLOURS.metal, { count: 7 });
        break;
      case 'rammed':
        impact(e.at, 'crush', e.dir, 8, COLOURS.plain, 1.4);
        burst(e.at, 70, 18, COLOURS.plain, { from: 12, count: 14 });
        break;
      case 'shookFree':
        burst({ ...e.at, y: 40 }, 90, 30, COLOURS.holy, { from: 20, count: 16 });
        break;
      case 'partBroken':
        burst(e.at, 80, 20, COLOURS.right, { from: 10, count: 16 });
        break;
      case 'staggered':
        burst({ ...e.at, y: e.at.y + high(e.who, 0.6) }, high(e.who, 0.75), 14, COLOURS.plain, { from: 10 });
        break;
      case 'died':
        burst({ ...e.at, y: e.at.y + 22 }, 34, 16, e.team === 'elves' ? COLOURS.elf : COLOURS.right, { from: 8 });
        break;
      case 'finisher':
        streak(e.who, STREAKS[e.weapon] ?? OTHER);
        break;
      case 'thingHit':
        impact(e.at, 'crush', e.dir, 3, COLOURS.plain, 0.6 + 0.6 * sizeOf(attacks.get(e.attack)));
        break;
      case 'roared':
        for (const [from, to] of [[8, 80], [2, 160]]) burst({ ...e.at, y: e.at.y + high(e.who, 0.8) }, to, 24 + to / 8, COLOURS.plain, { from, flat: 0.7 });
        break;
      case 'bossPhase':
        for (const [from, to] of [[10, 90], [4, 150], [2, 220]]) burst({ ...e.at, y: e.at.y + high(e.who, 0.8) }, to, 26 + to / 8, COLOURS.elf, { from, flat: 0.7 });
        break;
      case 'flaskDrunk':
        burst({ ...e.at, y: 24 }, 26, 18, STREAKS.spear);
        break;
      case 'gotUp':
      case 'raised':
        burst({ ...e.at, y: 2 }, 46, 24, COLOURS.holy, { flat: 0.35 });
        burst({ ...e.at, y: 24 }, 34, 20, COLOURS.holy);
        break;
      default:
    }
  };

  return {
    update({ events, state }) {
      for (const shape of shapes) shape.age += pulse.steps;
      shapes = shapes.filter((s) => s.age < s.life);
      for (const e of events) hear(e, state);
      for (const s of pulse.sights) if (s.type === 'slam' && s.size >= 0.4) burst(s.at, 30 + 60 * s.size, 18, ['#5d5763', '#b8a898', '#fff0d8'], { flat: 0.32, from: 10, count: 16 });
    },
    draw(frame) {
      for (const s of shapes) s.draw(frame, s.age, s.age / s.life);
    },
  };
}

