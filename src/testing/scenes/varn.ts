// Varn and his horse: every pose, and moments of the fight in the ring of stones as the game plays it.
import { NO_INPUT } from '../../core/types';
import { attacks } from '../../data/attacks';
import { fighters } from '../../data/fighters';
import { stages } from '../../data/stages';
import { drawText } from '../../render/font';
import { PALETTE } from '../../render/palette';
import { drawFigure } from '../../render/rig/figure';
import type { Ctx } from '../../render/types';
import { bots } from '../../bots';
import { step } from '../../sim';
import { worldOf } from '../../sim/create';
import { beginAttack } from '../../sim/fighter';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Action, Fighter, SimEvent } from '../../sim/types';
import type { Scene } from './types';

const road = stages.get('stone-ring');
const at = road.encounters[0].at;

/** The elf in the ring as the screen locks. */
function ring(players = 1, difficulty = 'knight'): TestWorld {
  const w = makeWorld({ stage: road.id, beacon: 'ring', difficulty, players });
  Object.assign(w.state.stage, { scroll: at });
  // Whoever plays it must live to the last of it.
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: at + 190 - i * 40, z: 30 - i * 14, health: 1e5, maxHealth: 1e5 }));
  return w;
}
const of = (w: TestWorld, def: string): Fighter => w.state.fighters.find((f) => f.def === def)!;

/** Played by somebody who knows how, until this happens and so many steps before or after it. */
function played(id: string, is: (e: SimEvent, w: TestWorld) => boolean, { after = 0, players = 1 }: { after?: number; players?: number } = {}): Scene {
  return {
    id,
    make() {
      const go = (steps: number, stops: boolean) => {
        const w = ring(players);
        for (let i = 0; i < steps; i++) {
          const events = step(w.state, w.state.players.map((p, player) => (p.joined ? bots.get('careful').play(w.state, player, 3) : NO_INPUT)));
          if (stops && events.some((e) => is(e, w))) return { w, i };
        }
        return { w, i: steps };
      };
      const { i } = go(9000, true);
      const { w } = go(Math.max(0, i + after - 30), false);
      const events: SimEvent[] = [];
      return { phase: 'stage', state: w.state, events, runs: 30 };
    },
  };
}

/** On foot before the elf and in the middle of something, `from` steps after it first hits. */
const strikes = (id: string, move: string, ahead: number, from: number): Scene => ({
  id,
  make() {
    const w = ring();
    Object.assign(w.state.stage, { cleared: ['rider'] });
    const f = w.put('varn', { ahead, beside: 2, mind: null });
    beginAttack(worldOf(w.state, w.events), f, move, 'own');
    return { phase: 'stage', state: w.state, events: w.events, runs: attacks.get(move).windup + from, waits: 1 };
  },
});

// ---- Pages of poses

interface Shown {
  def: 'varn' | 'varn-horse';
  action: Action;
  memory?: Record<string, number>;
  rides?: boolean;
  up?: number;
  vx?: number;
}
function draw(ctx: Ctx, { def, action, memory = {}, rides = false, up = 0, vx = 0 }: Shown, x: number, y: number, facing: 1 | -1 = 1, flat?: string): void {
  const f = Object.assign(makeWorld().put(def, { mind: null }), { x: 0, z: 0, facing, action, vx, rides: rides ? 1 : null, memory });
  drawFigure(ctx, { fighter: f, def: fighters.get(def), time: 10, colour: null, lessFlashing: false }, x, y - up, facing, flat ? { finish: { flat } } : {});
}
/** The two of them together. */
function pair(ctx: Ctx, horse: Shown, x: number, y: number, more: Record<string, number> = {}, facing: 1 | -1 = 1, flat?: string): void {
  const { rears = 0 } = more;
  draw(ctx, { ...horse, memory: { ...horse.memory, ...more } }, x, y, facing, flat);
  draw(ctx, { def: 'varn', action: { kind: 'ride', step: 99 }, rides: true, memory: more }, x - facing * (3 + rears * 9), y - fighters.get('varn-horse').mount!.seat - rears * 12, facing, flat);
}
function ground(ctx: Ctx, rows: readonly number[], sky = '#2a3a50'): void {
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 480, 270);
  for (const y of rows) {
    ctx.fillStyle = '#1c242c';
    ctx.fillRect(0, y - 10, 480, 22);
  }
}
const page = (id: string, paint: (ctx: Ctx) => void): Scene => ({ id, make: () => ({ phase: 'title' }), paint });
const label = (ctx: Ctx, text: string, x: number, y: number) => drawText(ctx, text.toUpperCase(), x, y, { align: 'center', colour: PALETTE.mist });
const idle: Action = { kind: 'idle', step: 0 };
const run = (step: number, id = 'charge'): Action => ({ kind: 'attack', attack: `varn-horse.${id}`, by: 'own', link: 0, windup: attacks.get(`varn-horse.${id}`).windup, struck: [], step });
const trots: Action = { kind: 'trot', step: 4, line: [{ x: 0, z: 0 }, { x: 99, z: 0 }], pace: 1 };
const own = (id: string, step: number): Action => ({ kind: 'attack', attack: `varn.${id}`, by: 'own', link: 0, windup: attacks.get(`varn.${id}`).windup, struck: [], step: Math.floor(step) });

const together = page('varn', (ctx) => {
  ground(ctx, [124, 252]);
  draw(ctx, { def: 'varn', action: idle }, 40, 124);
  pair(ctx, { def: 'varn-horse', action: idle }, 120, 124);
  pair(ctx, { def: 'varn-horse', action: idle }, 230, 124, { rears: 1 });
  pair(ctx, { def: 'varn-horse', action: run(120) }, 360, 124, { gait: 0.2, couched: 1 });
  pair(ctx, { def: 'varn-horse', action: trots }, 70, 252, { gait: 0.3 });
  draw(ctx, { def: 'varn-horse', action: idle }, 180, 252, -1);
  draw(ctx, { def: 'varn-horse', action: idle, memory: { free: 3 } }, 280, 252, 1);
  draw(ctx, { def: 'varn-horse', action: { ...trots, pace: 0.7 } as Action, memory: { free: 4, gait: 0.6 } }, 390, 252);
});
const outlines = page('varn-outlines', (ctx) => {
  ground(ctx, [], '#b9c4d0');
  const flat = '#000000';
  ['thrust', 'sweep', 'hop'].forEach((id, i) => {
    draw(ctx, { def: 'varn', action: own(id, attacks.get(`varn.${id}`).windup * 0.85) }, 70 + i * 130, 110, 1, flat);
    label(ctx, id, 70 + i * 130, 116);
  });
  pair(ctx, { def: 'varn-horse', action: run(120) }, 90, 250, { gait: 0.2, couched: 1 }, 1, flat);
  pair(ctx, { def: 'varn-horse', action: idle }, 240, 250, {}, 1, flat);
  draw(ctx, { def: 'varn', action: { kind: 'stagger', step: 60, length: 126 } }, 390, 250, 1, flat);
});
const gallop = page('varn-gallop', (ctx) => {
  ground(ctx, [84, 168, 256]);
  for (let i = 0; i < 4; i++) {
    pair(ctx, { def: 'varn-horse', action: run(120) }, 60 + i * 120, 84, { gait: i / 4, couched: 1 });
    draw(ctx, { def: 'varn-horse', action: trots, memory: { gait: i / 4 } }, 60 + i * 120, 168);
    draw(ctx, { def: 'varn-horse', action: [run(203), run(222), run(232), { kind: 'shakes', step: 30, length: 84 } as Action][i], memory: {} }, 60 + i * 120, 256);
  }
});
const film = (id: string) =>
  page(`film-varn.${id}`, (ctx) => {
    const a = attacks.get(`varn.${id}`);
    const last = a.spans.at(-1)?.to ?? a.windup + 4;
    const list = [0, a.windup * 0.4, a.windup * 0.75, a.windup - 1, a.windup, ...(a.spans.length > 1 ? [a.spans[1].from - 8, a.spans[1].from] : [a.windup + 3, last]), last + (a.steps - last) * 0.4].map(Math.floor);
    ground(ctx, [120, 250]);
    list.forEach((step, i) => {
      const [x, y] = [56 + (i % 4) * 118, i < 4 ? 120 : 250];
      if (a.spans.length) draw(ctx, { def: 'varn', action: own(id, step) }, x, y);
      else {
        draw(ctx, { def: 'varn-horse', action: idle }, x, y);
        draw(ctx, { def: 'varn', action: own(id, step), rides: true }, x - 3, y - 37);
      }
      label(ctx, `${step}`, x, y + 2);
    });
    drawText(ctx, a.id.toUpperCase(), 4, 4, { colour: PALETTE.mist });
  });
/** What is not an attack, a row for each. */
const rest = page('film-varn-rest', (ctx) => {
  ground(ctx, [66, 132, 196, 260]);
  const rows: Array<[string, (i: number) => Shown]> = [
    ['Thrown', (i) => ({ def: 'varn', action: { kind: 'thrown', step: i * 5, stunned: true }, vx: 2, up: Math.max(0, Math.sin((i / 7) * Math.PI) * 14) })],
    ['Stunned', (i) => ({ def: 'varn', action: { kind: 'stagger', step: [1, 8, 40, 86, 100, 108, 116, 124][i], length: 126 } })],
    ['His poise breaks. The whistle', (i) => ({ def: 'varn', action: i < 4 ? { kind: 'stagger', step: i * 30 + 2, length: 120 } : { kind: 'calls', step: (i - 4) * 5, length: 40 } })],
    ['The fall', (i) => ({ def: 'varn', action: { kind: 'dead', step: [2, 14, 30, 60, 80, 92, 97, 140][i], length: 620 } })],
  ];
  rows.forEach(([name, shown], r) => {
    for (let i = 0; i < 8; i++) draw(ctx, shown(i), 40 + i * 57, 66 + r * 65);
    drawText(ctx, name.toUpperCase(), 4, 4 + r * 65, { colour: PALETTE.mist });
  });
});

const later = (w: TestWorld) => {
  const f = of(w, 'varn');
  return !!f && f.phase > 1;
};

export const varn: Scene[] = [
  together, outlines, gallop, rest, ...['thrust', 'thrusts', 'sweep', 'hop', 'hops', 'lance'].map(film),
  played('varn-comes', (e) => e.type === 'roared', { after: 8 }),
  played('varn-shows', (e) => e.type === 'attackStarted' && e.attack === 'varn-horse.charge', { after: 60 }),
  played('varn-shows-thrown', (e) => e.type === 'thrown', { after: 12 }),
  played('varn-follows', (e) => e.type === 'attackStarted' && e.attack === 'varn-horse.charge' && isSecond(e), { after: 40 }),
  played('varn-line-set', (e) => e.type === 'chargeSet', { after: 14 }),
  played('varn-charges', (e) => e.type === 'chargeSet', { after: 48 }),
  played('varn-rammed', (e, w) => e.type === 'rammed' && w.state.step > 900, { after: 3 }),
  played('varn-thrown', (e, w) => e.type === 'rammed' && w.state.step > 900, { after: 18 }),
  played('varn-stunned', (e, w) => e.type === 'rammed' && w.state.step > 900, { after: 70 }),
  played('varn-whistles', (e) => e.type === 'whistled', { after: 20 }),
  played('varn-mounts', (e) => e.type === 'mounted', { after: 14 }),
  played('varn-roars', (e) => e.type === 'bossPhase', { after: 8 }),
  played('varn-lance', (e) => e.type === 'attackStarted' && e.attack === 'varn.lance', { after: 44 }),
  played('varn-lance-flies', (e) => e.type === 'missileThrown', { after: 16 }),
  played('varn-horse-alone', (e, w) => e.type === 'chargeSet' && later(w) && of(w, 'varn').rides === null, { after: 58 }),
  played('varn-falls', (e) => e.type === 'died', { after: 52 }),
  played('varn-horse-looks', (e) => e.type === 'shookFree', { after: -60 }),
  played('varn-horse-shakes', (e) => e.type === 'shookFree', { after: -8 }),
  played('varn-horse-free', (e) => e.type === 'shookFree', { after: 110 }),
  strikes('varn-thrust', 'varn.thrust', 74, 3),
  strikes('varn-sweep', 'varn.sweep', 54, 3),
  strikes('varn-hop', 'varn.hop', 38, 12),
];

/** The line after the one he shows them comes from off the screen. */
function isSecond(e: SimEvent): boolean {
  return e.type === 'attackStarted' && (e.at.x < at || e.at.x > at + 480);
}
