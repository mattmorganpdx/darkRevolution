// A few moments of a fight side by side, as frames of a film: what `src/render/fx` does cannot be seen in one picture.
// `pnpm shot strip-hammer`. The first frame is the one in which it happens. Each number is the steps since then.
import { NO_INPUT, type InputFrame } from '../../core/types';
import { bots } from '../../bots';
import { VIEW } from '../../data/tuning';
import { defaultOptions } from '../../core/options';
import { pairs } from '../../bots/harm';
import { FIRST_HANDS, movesOf, weapons } from '../../data/weapons';
import { drawText } from '../../render/font';
import { createRenderer } from '../../render/renderer';
import type { Ctx } from '../../render/types';
import { arrive, equip, step } from '../../sim';
import { worldOf } from '../../sim/create';
import type { Fighter, SimEvent } from '../../sim/types';
import { DESCENT } from '../../data/crowd';
import { beginAttack } from '../../sim/fighter';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import { at } from './cinder';
import { atSeat, floored, seated } from './king';
import type { Scene } from './types';

export interface Strip {
  id: string;
  make(): TestWorld;
  /** What the first player holds, by steps since the start. */
  play(w: TestWorld, step: number): Partial<InputFrame>;
  /** The film begins when this happens, */
  from: (event: SimEvent) => boolean;
  /** for so many times before it, */
  after?: number;
  /** and these are its frames. */
  frames: readonly number[];
  /** Pictures across and down, each this part of the whole. */
  grid: readonly [number, number];
  /** Of the piece shown, from the first elf. */
  shift?: readonly [number, number];
  lessFlashing?: boolean;
}

const press = (button: keyof InputFrame, on = 4) => (_: TestWorld, now: number): Partial<InputFrame> => ({ [button]: now === on });
/** Buttons, each at its step. */
const taps = (list: ReadonlyArray<readonly [step: number, button: keyof InputFrame]>) => (_: TestWorld, now: number): Partial<InputFrame> => Object.fromEntries(list.filter(([at]) => at === now).map(([, button]) => [button, true]));
const is = (type: SimEvent['type']) => (e: SimEvent) => e.type === type;
const mill = 4540;

/** The elf on the road with enemies in front of it who only stand. */
export function meet(foes: Array<[def: string, ahead: number, beside: number, health?: number]>): TestWorld {
  const w = at(mill);
  w.state.stage.cleared = ['first', 'houses', 'lane', 'well', 'well-two', 'mill-yard', 'mill'];
  for (const [def, ahead, beside, health] of foes) w.put(def, { ahead, beside, mind: null, ...(health ? { health } : {}) });
  return w;
}

/** Under Skarn, past his entrance, he doing nothing but what he is told. */
function beneath(does: (w: TestWorld, skarn: Fighter) => void): TestWorld {
  const w = makeWorld({ stage: 'mountain-arena', beacon: 'smoke' });
  w.state.stage.scroll = 410;
  w.elf().x = 560;
  w.run(DESCENT.steps + 2);
  const f = w.state.fighters.find((each) => each.def === 'skarn')!;
  Object.assign(f, { mind: null, target: w.elf().id, action: { kind: 'idle', step: 0 } });
  f.parts[0].there = true;
  Object.assign(w.elf(), { x: 612, z: 20, vx: 0, action: { kind: 'idle', step: 0 }, health: 1e4 });
  does(w, f);
  return w;
}
const attacks = (id: string) => (w: TestWorld, f: Fighter) => {
  w.elf().x = 540;
  beginAttack(worldOf(w.state, w.events), f, id, 'own');
};

const STRIPS: Strip[] = [
  { id: 'strip-skarn-comes', make: () => {
    const w = makeWorld({ stage: 'mountain-arena', beacon: 'smoke' });
    w.state.stage.scroll = 410;
    w.elf().x = 530;
    return w;
  }, play: () => ({}), from: is('enemyEntered'), frames: [36, 80, 118, 134, 172, 200], grid: [2, 3] },
  { id: 'strip-skarn-stamp', make: () => beneath(attacks('skarn.stamp-near')), play: () => ({}), from: () => true, frames: [8, 16, 50, 68, 72, 84], grid: [2, 3] },
  { id: 'strip-skarn-sweep', make: () => beneath(attacks('skarn.sweep')), play: () => ({}), from: () => true, frames: [12, 40, 66, 84, 98, 120], grid: [2, 3] },
  { id: 'strip-skarn-line', make: () => beneath(attacks('skarn.line-1')), play: () => ({}), from: () => true, frames: [30, 70, 96, 130, 170, 200], grid: [2, 3] },
  { id: 'strip-skarn-stoops', make: () => beneath((_, f) => void (f.parts[0].health = 1)), play: press('light'), from: is('partBroken'), frames: [0, 20, 40, 47, 120, 470], grid: [2, 3] },
  { id: 'strip-skarn-falls', make: () => beneath((_, f) => Object.assign(f, { health: 1, phase: 2, burn: { harm: 5, every: 1, steps: 3, by: null } })), play: () => ({}), from: is('died'), frames: [20, 70, 120, 146, 170, 280], grid: [2, 3] },
  { id: 'strip-skyfire', make: () => {
    const w = meet([['blade', 96, 0, 200], ['knifer', 150, 4, 100]]);
    w.state.players[0].gifts = { twinhead: ['skyfire'] };
    return w;
  }, play: press('heavy'), from: is('patchLaid'), frames: [0, 5, 10, 16, 24, 34], grid: [2, 3] },
  { id: 'strip-sword', make: () => meet([['blade', 32, 0, 200]]), play: press('light'), from: is('hit'), frames: [0, 1, 2, 3, 5, 7, 9, 12, 16], grid: [3, 3] },
  { id: 'strip-hammer', make: () => meet([['blade', 34, 0, 60], ['knifer', 60, 10]]), play: press('heavy'), from: is('hit'), frames: [0, 3, 8, 14, 18, 22, 28, 36, 46], grid: [3, 3] },
  // Cuts, and what ends them: the first picture is the last cut landing.
  { id: 'strip-sweep', make: () => meet([['blade', 32, 0, 300], ['knifer', 44, 12, 300], ['knifer', -30, -8, 300]]), play: taps([[4, 'light'], [19, 'light'], [25, 'heavy']]), from: is('finisher'), after: 3, frames: [0, 3, 6, 9, 13, 16, 19, 24, 32], grid: [3, 3] },
  { id: 'strip-slam', make: () => meet([['blade', 32, 0, 300], ['knifer', 66, 12, 300]]), play: taps([[4, 'light'], [19, 'light'], [34, 'light'], [40, 'heavy']]), from: is('finisher'), after: 3, frames: [0, 4, 8, 12, 15, 17, 27, 34, 44], grid: [3, 3] },
  // The whole of it: cuts, a blow, and cuts again.
  { id: 'strip-flow', make: () => meet([['blade', 32, 0, 900]]), play: taps([[4, 'light'], [19, 'light'], [34, 'light'], [40, 'heavy'], [70, 'light'], [92, 'light']]), from: is('attackStarted'), frames: [7, 22, 37, 48, 56, 78, 86, 92, 106], grid: [3, 3] },
  // The same with every other pair, in time to each: as many hits as bring the late finisher.
  ...pairs().filter((p) => p.hit !== FIRST_HANDS.hit || p.big !== FIRST_HANDS.big).map((hands): Strip => ({
    id: `strip-${hands.hit}-${hands.big}`,
    make: () => {
      const w = meet([['blade', 40, 0, 900], ['knifer', 62, 10, 900]]);
      equip(w.state, 0, { hands });
      return w;
    },
    play: (w, now) => (now < 4 || now % 2 ? {} : (w.elf().chain?.link ?? 0) >= movesOf(hands).lateFrom ? { heavy: true } : { light: true }),
    from: is('attackStarted'), frames: [4, 9, 16, 28, 40, 52, 62, 70, 80], grid: [3, 3],
  })),
  // Every weapon's dash and its held blow.
  ...weapons.all.flatMap(({ id }): Strip[] => {
    const hands = { hit: id, big: id === FIRST_HANDS.big ? FIRST_HANDS.hit : FIRST_HANDS.big };
    const make = () => {
      const w = meet([['blade', 96, 0, 300], ['knifer', 122, 4, 300]]);
      equip(w.state, 0, { hands });
      return w;
    };
    const { dash, held, draws } = movesOf(hands);
    return [
      { id: `strip-dash-${id}`, make, play: (_, now) => ({ moveX: now < 20 ? 1 : 0, roll: now === 4, light: now === 16 }), from: (e) => e.type === 'attackStarted' && e.attack === dash, after: 2, frames: [0, 5, 8, 11, 14, 18, 22, 26, 34], grid: [3, 3] },
      { id: `strip-held-${id}`, make, play: (_, now) => ({ light: now >= 4 && now < 54, moveX: now > 20 && now < 54 ? 1 : 0 }), from: (e) => e.type === 'attackStarted' && e.attack === held, after: draws + 4, frames: [0, Math.round(draws / 2), draws, draws + 5, draws + 9, draws + 13, draws + 18, draws + 26, draws + 36], grid: [3, 3] },
    ];
  }),
  {
    id: 'strip-guard',
    // One that thinks for itself, struck until it has raised its guard.
    make: () => {
      const w = meet([['blade', 34, 0, 900]]);
      Object.assign(w.state.fighters.at(-1)!, { mind: 'blade', target: w.elf().id, poise: 1e6, turn: { mine: false, left: 9999 } });
      return w;
    },
    play: (_, now) => ({ light: now % 40 === 4 }),
    from: is('guarded'), frames: [0, 1, 2, 4, 6, 8, 10, 13, 16], grid: [3, 3],
  },
  { id: 'strip-dawnburst', make: () => {
    const w = meet([['blade', 60, 6], ['knifer', -70, -10], ['knifer', 40, 14]]);
    w.state.players[0].meter = 100;
    for (const f of w.state.fighters.filter((each) => each.def === 'knifer')) f.action = { kind: 'pile', step: 60, length: 240, rises: true };
    return w;
  }, play: press('power'), from: is('powerCast'), frames: [0, 4, 9, 15, 24, 44], grid: [2, 3] },
  { id: 'strip-beacon', make: () => {
    const w = at(3400);
    w.elf().x = 3615;
    return w;
  }, play: press('light'), from: is('beaconLit'), frames: [0, 6, 14, 28, 50, 90], grid: [2, 3] },
  { id: 'strip-windup', make: () => {
    const w = meet([['blade', 34, 0]]);
    Object.assign(w.state.fighters.at(-1)!, { mind: 'blade', target: w.elf().id, turn: { mine: true, left: 100 } });
    return w;
  }, play: () => ({}), from: is('attackStarted'), frames: [1, 4, 8, 12, 20, 40, 58, 66, 70], grid: [3, 3], shift: [-10, -24] },
  { id: 'strip-boss', make: () => {
    const w = meet([['grusk', 60, 0]]);
    Object.assign(w.state.fighters.at(-1)!, { mind: 'grusk', target: w.elf().id, turn: { mine: true, left: 100 } });
    return w;
  }, play: () => ({}), from: is('attackStarted'), frames: [4, 40, 71, 73, 79, 88], grid: [2, 3] },
  { id: 'strip-pile', make: () => {
    const w = meet([['blade', 50, 4]]);
    w.state.fighters.at(-1)!.action = { kind: 'pile', step: 150, length: 240, rises: true };
    return w;
  }, play: () => ({}), from: is('roseAgain'), after: 60, frames: [0, 12, 24, 36, 48, 59, 63, 74, 90], grid: [3, 3] },
  { id: 'strip-ground', make: () => {
    const w = meet([]);
    arrive(worldOf(w.state, w.events), { fighter: 'knifer', from: 'ground', x: 280, z: 30 });
    w.state.things.push({ id: 990, thing: 'barrel', x: w.elf().x + 34, z: w.elf().z, health: 10, holds: null });
    return w;
  }, play: press('heavy', 8), from: is('thingBroken'), frames: [0, 3, 7, 12, 18, 26, 36, 44, 52], grid: [3, 3] },
  // The Marrow King: awake, a rein cut, down from his seat, and gone.
  { id: 'strip-king-wakes', make: () => atSeat(0), play: () => ({}), from: is('enemyEntered'), frames: [40, 60, 84, 126, 162, 184], grid: [2, 3] },
  { id: 'strip-king-rein', make: () => seated((f, w) => {
    f.parts.find((p) => p.id === 'rein-bones')!.health = 12;
    Object.assign(w.elf(), { x: f.x - 34 });
  }), play: (_, now) => ({ light: now % 20 === 4 }), from: is('partBroken'), after: 3, frames: [0, 3, 6, 14, 26, 44], grid: [2, 3] },
  { id: 'strip-king-drops', make: () => seated((f) => f.parts.forEach((p) => Object.assign(p, { there: false, health: 0 }))), play: () => ({}), from: is('bossPhase'), after: 74, frames: [4, 30, 50, 66, 75, 110], grid: [2, 3] },
  { id: 'strip-king-falls', make: () => floored(46, (f) => (f.health = 1), 3), play: press('light'), from: is('died'), frames: [4, 40, 64, 110, 150, 230], grid: [2, 3] },
];

function shoot({ make, play, from, after = 0, frames, grid: [across, down], shift = [0, 0], lessFlashing = false }: Strip, ctx: Ctx): void {
  const [width, height] = [Math.floor(VIEW.width / across), Math.floor(VIEW.height / down)];
  const canvas = Object.assign(document.createElement('canvas'), { width: VIEW.width, height: VIEW.height });
  const options = { ...defaultOptions(), lessFlashing };
  // Played once to find when it happens, and again to be filmed.
  const tick = (w: TestWorld, now: number) => step(w.state, [{ ...NO_INPUT, ...play(w, now) }, NO_INPUT]);
  const first = make();
  let start = 0;
  while (!tick(first, start).some(from)) if (++start > 900) throw new Error('It never happens');
  start -= after;
  const w = make();
  const renderer = createRenderer(canvas.getContext('2d', { alpha: false })!);
  renderer.draw(w.state, [], options);
  for (let now = 0; now <= start + frames.at(-1)!; now++) {
    const events = tick(w, now);
    renderer.draw(w.state, events, options);
    const i = frames.indexOf(now - start);
    if (i < 0) continue;
    const [x, y] = [(i % across) * width, Math.floor(i / across) * height];
    const whole = width >= VIEW.width / 2;
    const [sw, sh] = whole ? [VIEW.width, height * 2] : [width, height];
    const sx = whole ? 0 : Math.max(0, Math.min(VIEW.width - sw, Math.round(w.elf().x - w.state.stage.scroll - 50 + shift[0])));
    ctx.drawImage(canvas, sx, VIEW.height - sh - (whole ? 0 : 14) + shift[1], sw, sh, x, y, width - 1, height - 1);
    drawText(ctx, String(now - start), x + 3, y + 3, { colour: '#ffffff', shadow: '#000000' });
  }
}

/** The masher bot in the big fight, from the first blow: one picture for about every quarter of a second. */
const masher: Strip = {
  id: 'strip-masher',
  make: () => {
    const w = at(mill - 30);
    w.state.players[0].meter = 90;
    return w;
  },
  play: (w) => bots.get('masher').play(w.state, 0),
  from: is('hit'), frames: Array.from({ length: 9 }, (_, i) => i * 14 + 1), grid: [3, 3], shift: [-20, -14],
};

/** A strip as a scene of its own. */
export function film(strip: Strip): Scene {
  let shown: HTMLCanvasElement | null = null;
  return {
    id: strip.id,
    make: () => ({ phase: 'title' as const }),
    paint(ctx) {
      if (!shown) {
        shown = Object.assign(document.createElement('canvas'), { width: VIEW.width, height: VIEW.height });
        shoot(strip, shown.getContext('2d')!);
      }
      ctx.drawImage(shown, 0, 0);
    },
  };
}

export const strips: Scene[] = [...STRIPS, masher].map(film);
