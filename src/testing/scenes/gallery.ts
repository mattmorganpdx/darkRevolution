// Every figure and every animation. `?scene=gallery` is the one to play with; the rest are for `pnpm shot`.
//
//   up, down        another animation          left, right   a step back or on
//   space           plays it                   B             hit and hurt boxes
//   Tab             another figure             X             as plain black shapes
//   W               another weapon             C             player two's colours
//   Z               larger
import { attacks } from '../../data/attacks';
import { fighters } from '../../data/fighters';
import { DAWNBURST } from '../../data/classes/cleric';
import { ARRIVE } from '../../data/crowd';
import { LENGTHS, PUSH, ROLL } from '../../data/tuning';
import { weapons } from '../../data/weapons';
import { drawText } from '../../render/font';
import { PALETTE } from '../../render/palette';
import { outline } from '../../render/pixels';
import { rigs } from '../../render/rig';
import { drawFigure } from '../../render/rig/figure';
import { createPlate } from '../../render/rig/plate';
import { blowsOf } from '../../render/rig/timing';
import { kingSword, knife, longsword, spear, sword, tollAxe, twinhead, paintWeapon, type WeaponArt } from '../../render/rig/weapons';
import type { Ctx } from '../../render/types';
import { hurtBox, strikeBoxes, type WorldBox } from '../../sim';
import { makeWorld } from '../../sim/test-kit';
import type { Action, Fighter } from '../../sim/types';
import type { Scene } from './types';

/** About as long as coming out of the ground takes, or down from a wall. */
const ENTER = 51;
/** How high somebody is who drops from a wall. */
const fallen = (step: number) => Math.max(0, ARRIVE.wall - (PUSH.gravity * step * step) / 2);

export interface Shown {
  def: string;
  weapon?: string;
  action: Action;
  facing?: -1 | 1;
  /** As it moves while it does this, for the cloak. */
  vx?: number;
  drawn?: number;
  colour?: number;
  risen?: boolean;
  /** Above the ground. */
  up?: number;
}

function fighterOf({ def, weapon, action, facing = 1, vx = 0, risen = false, up = 0 }: Shown): Fighter {
  const f = makeWorld().put(def, { mind: null });
  return Object.assign(f, { x: 0, y: up, z: 0, id: 3, warded: false, facing, vx, action, hasRisen: risen, weapon: weapon ?? fighters.get(def).weapons[0] ?? null });
}

export function draw(ctx: Ctx, shown: Shown, x: number, y: number, { zoom = 1, time = 0, flat, boxes = false }: { zoom?: number; time?: number; flat?: string; boxes?: boolean } = {}): void {
  const f = fighterOf(shown);
  const def = fighters.get(f.def);
  const finish = flat ? { flat } : undefined;
  drawFigure(ctx, { fighter: f, def, time, colour: def.weapons.length ? (shown.colour ?? 0) : null, lessFlashing: false, memory: { drawn: shown.drawn ?? null } }, x, y - Math.round(f.y * zoom), f.facing, { zoom, finish });
  if (!boxes) return;
  const show = (b: WorldBox, colour: string) => outline(ctx, Math.round(x + b.x0 * zoom), Math.round(y - b.y1 * zoom), Math.round((b.x1 - b.x0) * zoom), Math.round((b.y1 - b.y0) * zoom), colour);
  show(hurtBox(f), '#4cff6a');
  for (const { box } of strikeBoxes(f)) show(box, '#ff3b4a');
}

/** A dusk like the road's, with a line of ground for each row. */
export function ground(ctx: Ctx, rows: readonly number[], sky: string = '#3a2440'): void {
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 480, 270);
  for (const y of rows) {
    ctx.fillStyle = PALETTE.dusk;
    ctx.fillRect(0, y - 26, 480, 14);
    ctx.fillStyle = '#2b2530';
    ctx.fillRect(0, y - 12, 480, 24);
  }
}
export const label = (ctx: Ctx, text: string, x: number, y: number, colour: string = PALETTE.mist) => drawText(ctx, text.toUpperCase(), x, y, { align: 'center', colour });

export const attackAt = (id: string, step: number): Action => {
  const { windup } = attacks.get(id);
  const by = weapons.has(id.split('.')[0]) ? 'light' : 'own';
  return { kind: 'attack', attack: id, by, link: 0, windup, struck: [], step };
};

// ---- The one to play with

interface Animation {
  name: string;
  length: number;
  at(step: number): Partial<Shown> & { action: Action };
}

function animationsOf(def: string, weapon: string | undefined): Animation[] {
  const held = weapon ? weapons.get(weapon) : null;
  const own = held ? held.attacks : fighters.get(def).attacks;
  const lasting = (kind: 'hurt' | 'stagger' | 'down' | 'rise' | 'dead' | 'drink', length: number): Animation => ({ name: kind, length, at: (step) => ({ action: { kind, step, length } }) });
  const speed = fighters.get(def).speed.along;
  return [
    { name: 'idle', length: 120, at: (step) => ({ action: { kind: 'idle', step } }) },
    ...(held ? [{ name: 'draw', length: 24, at: (step: number) => ({ action: { kind: 'idle' as const, step }, drawn: step }) }] : []),
    ...(held ? [{ name: 'aim', length: 60, at: (step: number) => ({ action: { kind: 'aim' as const, step, loose: false } }) }] : []),
    { name: 'move', length: 120, at: (step) => ({ action: { kind: 'move', step }, vx: speed }) },
    ...own.map((a): Animation => ({ name: a.id, length: a.steps, at: (step) => ({ action: attackAt(a.id, step) }) })),
    ...(held ? [{ name: 'roll', length: ROLL.steps, at: (step: number) => ({ action: { kind: 'roll' as const, step, length: ROLL.steps, dirX: 1 as const, dirZ: 0 as const }, vx: 2 }) }] : []),
    lasting('hurt', LENGTHS.hurt),
    lasting('stagger', LENGTHS.stagger),
    lasting('down', LENGTHS.down),
    lasting('rise', LENGTHS.rise),
    lasting('dead', fighters.get(def).falls?.steps ?? LENGTHS.dead),
    ...(fighters.get(def).bound ? [{ name: 'enter: bound', length: fighters.get(def).bound!.tears, at: (step: number) => ({ action: { kind: 'enter' as const, step, length: fighters.get(def).bound!.tears, from: 'bound' as const } }) }] : []),
    ...(held ? [lasting('drink', LENGTHS.drink), { name: 'cast', length: DAWNBURST.steps, at: (step: number) => ({ action: { kind: 'cast' as const, step, length: DAWNBURST.steps, power: 'dawnburst' } }) }] : []),
    ...(!held && !fighters.get(def).leavesPile && fighters.get(def).mind ? [{ name: 'enter: ground', length: ENTER, at: (step: number) => ({ action: { kind: 'enter' as const, step, length: ENTER, from: 'ground' as const } }) }] : []),
    ...(fighters.get(def).leavesPile
      ? [
          { name: 'guard', length: 60, at: (step: number) => ({ action: { kind: 'guard' as const, step } }) },
          { name: 'pile', length: 240, at: (step: number) => ({ action: { kind: 'pile' as const, step, length: 240, rises: true } }) },
          { name: 'rise from a pile', length: LENGTHS.rise * 2, at: (step: number) => ({ action: { kind: 'rise' as const, step, length: LENGTHS.rise * 2 }, risen: true }) },
          ...(['ground', 'wall'] as const).map((from) => ({ name: `enter: ${from}`, length: ENTER, at: (step: number) => ({ action: { kind: 'enter' as const, step, length: ENTER, from }, up: from === 'wall' ? fallen(step) : 0 }) })),
        ]
      : []),
  ];
}

function playable(): Scene {
  // A giant has no poses to go through: see `src/testing/scenes/ground.ts`.
  const figures = fighters.all.filter((f) => rigs.has(f.rig)).map((f) => f.id);
  const at = { figure: 0, weapon: 0, animation: 0, step: 0, playing: false, boxes: true, black: false, colour: 0, zoom: 3 };
  let time = 0;
  const now = () => {
    const def = figures[at.figure];
    const carried = fighters.get(def).weapons.length ? weapons.all.map((w) => w.id) : [];
    const weapon = carried.length ? carried[at.weapon % carried.length] : undefined;
    const all = animationsOf(def, weapon);
    return { def, weapon, all, animation: all[at.animation % all.length] };
  };
  const wrap = (n: number, by: number) => ((n % by) + by) % by;
  return {
    id: 'gallery',
    make: () => ({ phase: 'title' }),
    press(code) {
      const { all, animation } = now();
      const keys: Record<string, () => void> = {
        ArrowRight: () => Object.assign(at, { step: wrap(at.step + 1, animation.length), playing: false }),
        ArrowLeft: () => Object.assign(at, { step: wrap(at.step - 1, animation.length), playing: false }),
        ArrowDown: () => Object.assign(at, { animation: wrap(all.indexOf(animation) + 1, all.length), step: 0 }),
        ArrowUp: () => Object.assign(at, { animation: wrap(all.indexOf(animation) - 1, all.length), step: 0 }),
        Tab: () => Object.assign(at, { figure: wrap(at.figure + 1, figures.length), animation: 0, step: 0 }),
        KeyW: () => Object.assign(at, { weapon: at.weapon + 1, step: 0 }),
        Space: () => (at.playing = !at.playing),
        KeyB: () => (at.boxes = !at.boxes),
        KeyX: () => (at.black = !at.black),
        KeyC: () => (at.colour = 1 - at.colour),
        KeyZ: () => (at.zoom = (at.zoom % 3) + 1),
      };
      keys[code]?.();
      return code in keys;
    },
    paint(ctx, live) {
      const { def, weapon, all, animation } = now();
      time++;
      if (at.playing || live) at.step = wrap(at.step + 1, animation.length);
      ground(ctx, [236]);
      const shown = animation.at(at.step);
      draw(ctx, { def, weapon, colour: at.colour, ...shown }, 220, 236, { zoom: at.zoom, time: at.playing || live ? time : 0, boxes: at.boxes, flat: at.black ? '#000000' : undefined });
      drawText(ctx, `${def} ${weapon ?? ''}`.toUpperCase(), 6, 6, { colour: PALETTE.bone });
      all.forEach((a, i) => drawText(ctx, a.name.toUpperCase(), 6, 20 + i * 9, { colour: a === animation ? PALETTE.gold : PALETTE.ash }));
      drawText(ctx, `STEP ${at.step} OF ${animation.length}`, 474, 6, { align: 'right', colour: PALETTE.bone });
      drawText(ctx, 'ARROWS  SPACE  TAB  W  B  X  C  Z', 474, 256, { align: 'right', colour: PALETTE.ash });
    },
  };
}

// ---- Still pages

export const page = (id: string, paint: (ctx: Ctx) => void): Scene => ({ id, make: () => ({ phase: 'title' }), paint });
const idle: Action = { kind: 'idle', step: 0 };
const elf = { def: 'elf', weapon: 'sword' };

const everybody: Shown[] = [
  ...['sword', 'twinhead', 'spear'].map((weapon) => ({ def: 'elf', weapon, action: idle })),
  { def: 'elf', weapon: 'sword', colour: 1, action: idle },
  { def: 'knifer', action: idle, facing: -1 },
  { def: 'blade', action: idle, facing: -1 },
];

const figures = page('figures', (ctx) => {
  ground(ctx, [128, 246]);
  everybody.forEach((s, i) => draw(ctx, s, 38 + i * 68 + (i > 3 ? 14 : 0), 128));
  draw(ctx, { def: 'dummy', action: idle }, 440, 128);
  draw(ctx, everybody[0], 74, 246, { zoom: 2 });
  draw(ctx, everybody[1], 172, 246, { zoom: 2 });
  draw(ctx, everybody[4], 300, 246, { zoom: 2 });
  draw(ctx, everybody[5], 420, 246, { zoom: 2 });
});

const outlines = page('outlines', (ctx) => {
  ground(ctx, [], '#b98a74');
  everybody.forEach((s, i) => draw(ctx, s, 38 + i * 74, 110, { flat: '#000000' }));
  draw(ctx, { def: 'grusk', action: idle, facing: -1 }, 410, 246, { flat: '#000000' });
  ['sword.light1', 'twinhead.heavy', 'spear.lunge'].forEach((id, i) => draw(ctx, { def: 'elf', weapon: id.split('.')[0], action: attackAt(id, attacks.get(id).windup - 2) }, 60 + i * 110, 236, { flat: '#000000' }));
});

const GRUSK: Shown = { def: 'grusk', action: idle, facing: -1 };
const giant = page('grusk', (ctx) => {
  ground(ctx, [246]);
  draw(ctx, { def: 'elf', weapon: 'sword', action: idle }, 60, 246);
  draw(ctx, GRUSK, 130, 246);
  draw(ctx, GRUSK, 340, 246, { zoom: 2 });
  plate.begin(1, 4);
  paintWeapon(plate, tollAxe, { at: [0, 0], turn: 0, long: 1, wide: 1 });
  plate.print(ctx, 90, 56);
});
/** Each wind-up at its fullest as a black shape, and his other poses. */
const gruskOutlines = page('grusk-outlines', (ctx) => {
  ground(ctx, [], '#b98a74');
  const flat = { flat: '#000000' };
  ['grusk.sweep', 'grusk.chop', 'grusk.charge', 'grusk.stamp'].forEach((id, i) => {
    draw(ctx, { ...GRUSK, action: attackAt(id, Math.floor(attacks.get(id).windup * 0.85)) }, 62 + i * 122, 126, flat);
    label(ctx, id.slice(6), 62 + i * 122, 130, PALETTE.soot);
  });
  draw(ctx, { ...elf, action: idle }, 24, 256, flat);
  draw(ctx, GRUSK, 100, 256, flat);
  draw(ctx, { ...GRUSK, action: { kind: 'stagger', step: 70, length: 190 } }, 230, 256, flat);
  draw(ctx, { ...GRUSK, action: { kind: 'roar', step: 54, length: 100 } }, 350, 256, flat);
});
/** The rest of what he does, close to. */
const gruskClose = page('grusk-close', (ctx) => {
  ground(ctx, [250]);
  draw(ctx, { ...GRUSK, action: { kind: 'roar', step: 54, length: 100 } }, 110, 250, { zoom: 2 });
  draw(ctx, { ...GRUSK, action: { kind: 'stagger', step: 70, length: 190 } }, 320, 250, { zoom: 2 });
});

const KINGS = ['king.chain', 'king.thrust', 'king.ring', 'king.knit'];
const KING: Shown = { def: 'marrow-king', action: idle, facing: -1 };
const kingPage = page('king', (ctx) => {
  ground(ctx, [246]);
  draw(ctx, { def: 'elf', weapon: 'sword', action: idle }, 40, 246);
  draw(ctx, { def: 'blade', action: idle }, 86, 246);
  draw(ctx, KING, 160, 246);
  draw(ctx, KING, 350, 246, { zoom: 2 });
  plate.begin(1, 4);
  paintWeapon(plate, kingSword, { at: [0, 0], turn: 0, long: 1, wide: 1 });
  plate.print(ctx, 60, 50);
});
/** Each wind-up at its fullest as a black shape beside the others he could be taken for, and his other poses. */
const kingOutlines = page('king-outlines', (ctx) => {
  ground(ctx, [], '#b98a74');
  const flat = { flat: '#000000' };
  KINGS.forEach((id, i) => {
    draw(ctx, { ...KING, action: attackAt(id, Math.floor(attacks.get(id).windup * 0.85)) }, 62 + i * 122, 126, flat);
    label(ctx, id.slice(5), 62 + i * 122, 130, PALETTE.soot);
  });
  draw(ctx, { def: 'blade', action: idle, facing: -1 }, 24, 256, flat);
  draw(ctx, KING, 90, 256, flat);
  draw(ctx, { ...KING, action: { kind: 'stagger', step: 70, length: 170 } }, 200, 256, flat);
  draw(ctx, { ...KING, action: { kind: 'roar', step: 54, length: 96 } }, 310, 256, flat);
  draw(ctx, { ...GRUSK, action: idle }, 420, 256, flat);
});

const plate = createPlate();
const WEAPONS: Array<[WeaponArt, string, number, number]> = [
  [sword, 'Sword', 44, 40],
  [twinhead, 'Twinhead', 98, 110],
  [spear, 'Spear', 150, 196],
  [knife, "Knifer's knife", 330, 40],
  [longsword, "Blade's sword", 290, 110],
];
const large = page('weapons', (ctx) => {
  ground(ctx, [], '#241a2e');
  for (const [art, name, x, y] of WEAPONS) {
    plate.begin(1, 3);
    paintWeapon(plate, art, { at: [0, 0], turn: 0, long: 1, wide: 1 });
    plate.print(ctx, x, y);
    drawText(ctx, name.toUpperCase(), art === twinhead ? x - 46 : art === spear ? x + 60 : x, y + (art === twinhead ? 14 : art === spear ? 16 : 27), { colour: PALETTE.mist });
  }
  WEAPONS.forEach(([art], i) => {
    plate.begin(1);
    paintWeapon(plate, art, { at: [0, 0], turn: 50, long: 1, wide: 1 });
    plate.print(ctx, 60 + i * 84, 256);
  });
});

const ofElf = weapons.all.flatMap((w) => w.attacks.map((a) => [w.id, a.id] as const));
/** Each attack of a weapon at the moment it can first hit, over the box it hits. */
const impact = (weapon: string) =>
  page(`impact-${weapon}`, (ctx) => {
    const ids = ofElf.filter(([w]) => w === weapon).map(([, id]) => id);
    ground(ctx, [120, 240]);
    ids.forEach((id, i) => {
      const [x, y] = [56 + (i % 3) * 160, i < 3 ? 120 : 240];
      const { spans } = attacks.get(id);
      draw(ctx, { def: 'elf', weapon, action: attackAt(id, spans[0].from + 1) }, x, y, { boxes: true });
      label(ctx, id, x + 20, y + 14);
    });
  });

/** Moments of one of a boss's attacks. */
const filmBoss = (def: string, id: string) =>
  page(`film-${id}`, (ctx) => {
    const a = attacks.get(id);
    const from = a.spans[0]?.from ?? a.windup;
    const end = a.spans.at(-1)?.to ?? a.windup + 6;
    const steps = [0.3, 0.62, 0.95].map((t) => a.windup * t).concat(a.spans.length > 1 && a.spans.at(-1)!.from !== from ? [from, a.spans[1].from - 6, a.spans[1].from] : [from, from + (end - from) * 0.4, end], [end + (a.steps - end) * 0.3, end + (a.steps - end) * 0.7]);
    ground(ctx, [120, 246]);
    steps.map(Math.floor).forEach((step, i) => {
      const [x, y] = [56 + (i % 4) * 118, i < 4 ? 120 : 246];
      draw(ctx, { def, facing: 1, action: attackAt(id, step) }, x, y, { boxes: true });
      label(ctx, `${step}`, x, y + 4);
    });
    drawText(ctx, id.toUpperCase(), 4, 4, { colour: PALETTE.mist });
  });

/** Moments of an attack side by side. */
export function film(ctx: Ctx, def: string, id: string, y: number, gap = 88): void {
  const a = attacks.get(id);
  const { from } = blowsOf(a)[0];
  const { to } = blowsOf(a).at(-1)!;
  const steps = [0, a.windup * 0.5, a.windup - 1, from, to - 1, to + (a.steps - to) * 0.4, a.steps - 2].map(Math.floor);
  steps.forEach((step, i) => {
    draw(ctx, { def, weapon: fighters.get(def).weapons.length ? id.split('.')[0] : undefined, action: attackAt(id, step) }, 34 + i * 66, y, { boxes: true });
    drawText(ctx, `${step}`, 34 + i * 66, y + 3, { align: 'center', colour: PALETTE.ash });
  });
  drawText(ctx, id.toUpperCase(), 4, y - (gap > 70 ? 76 : 62), { colour: PALETTE.mist });
}
const films = weapons.all.flatMap((w) => {
  const ids = ofElf.filter(([of]) => of === w.id).map(([, id]) => id);
  return Array.from({ length: Math.ceil(ids.length / 3) }, (_, n) =>
    page(`film-${w.id}-${n + 1}`, (ctx) => {
      const some = ids.slice(n * 3, n * 3 + 3);
      ground(ctx, [80, 168, 256]);
      some.forEach((id, i) => film(ctx, 'elf', id, 80 + i * 88));
    }),
  );
});
const bones = page('film-blackbones', (ctx) => {
  const ids = ['knifer', 'blade'].flatMap((def) => fighters.get(def).attacks.map((a) => [def, a.id] as const)).slice(0, 4);
  const gap = ids.length > 3 ? 64 : 84;
  ground(ctx, ids.map((_, i) => 66 + i * gap));
  ids.forEach(([def, id], i) => film(ctx, def, id, 66 + i * gap, gap));
});

/** Animations that are not attacks, a row for each. */
export function rows(id: string, list: Array<{ name: string; shown: Partial<Shown> & { def: string }; length: number; at: (step: number) => Action; vx?: number; drawn?: boolean }>): Scene {
  return page(id, (ctx) => {
    const gap = Math.floor(256 / list.length);
    ground(ctx, list.map((_, i) => gap * (i + 1) - 8));
    list.forEach(({ name, shown, length, at, vx, drawn }, i) => {
      for (let k = 0; k < 8; k++) {
        const step = Math.min(length - 1, Math.round((k * length) / 7.5));
        draw(ctx, { ...shown, vx, action: at(step), drawn: drawn ? step : undefined }, 40 + k * 56, gap * (i + 1) - 8);
      }
      drawText(ctx, name.toUpperCase(), 4, gap * (i + 1) - 58, { colour: PALETTE.mist });
    });
  });
}
const lasts = (kind: 'hurt' | 'stagger' | 'down' | 'rise' | 'dead' | 'drink') => (step: number): Action => ({ kind, step, length: LENGTHS[kind] });
const moves = [
  rows('elf-moves', [
    { name: 'Walk', shown: elf, length: 28, at: (step) => ({ kind: 'move', step }), vx: 1.7 },
    { name: 'Draw', shown: { ...elf, weapon: 'twinhead' }, length: 16, at: (step) => ({ kind: 'idle', step }), drawn: true },
    { name: 'Roll', shown: elf, length: ROLL.steps, at: (step) => ({ kind: 'roll', step, length: ROLL.steps, dirX: 1, dirZ: 0 }), vx: 2 },
    { name: 'Hurt', shown: elf, length: LENGTHS.hurt, at: lasts('hurt') },
  ]),
  rows('elf-falls', [
    { name: 'Down', shown: elf, length: LENGTHS.down, at: lasts('down') },
    { name: 'Getting up', shown: elf, length: LENGTHS.rise, at: lasts('rise') },
    { name: 'Fallen', shown: elf, length: LENGTHS.dead, at: lasts('dead') },
    { name: 'Drink', shown: elf, length: LENGTHS.drink, at: lasts('drink') },
  ]),
  rows('elf-cast', [
    { name: 'Dawnburst', shown: elf, length: DAWNBURST.steps, at: (step) => ({ kind: 'cast', step, length: DAWNBURST.steps, power: 'dawnburst' }) },
    { name: 'Walk, Twinhead', shown: { ...elf, weapon: 'twinhead' }, length: 28, at: (step) => ({ kind: 'move', step }), vx: 1.7 },
    { name: 'Walk, spear, player two', shown: { ...elf, weapon: 'spear', colour: 1 }, length: 28, at: (step) => ({ kind: 'move', step }), vx: 1.7 },
  ]),
  ...['knifer', 'blade'].map((def) =>
    rows(`${def}-moves`, [
      { name: 'Walk', shown: { def }, length: def === 'blade' ? 40 : 28, at: (step) => ({ kind: 'move', step }), vx: fighters.get(def).speed.along },
      { name: def === 'blade' ? 'Guard' : 'Hurt', shown: { def }, length: LENGTHS.hurt, at: def === 'blade' ? (step) => ({ kind: 'guard', step }) : lasts('hurt') },
      { name: 'Stagger', shown: { def }, length: LENGTHS.stagger, at: lasts('stagger') },
      { name: 'Out of the ground', shown: { def }, length: ENTER, at: (step) => ({ kind: 'enter', step, length: ENTER, from: 'ground' }) },
    ]),
  ),
  rows('bone-piles', [
    { name: 'To a pile', shown: { def: 'blade' }, length: 26, at: (step) => ({ kind: 'pile', step, length: 240, rises: true }) },
    { name: 'Stirring', shown: { def: 'blade' }, length: 70, at: (step) => ({ kind: 'pile', step: 170 + step, length: 240, rises: true }) },
    { name: 'Broken: it stays down', shown: { def: 'blade' }, length: 40, at: (step) => ({ kind: 'pile', step, length: 300, rises: false }) },
    { name: 'Rising', shown: { def: 'knifer', risen: true }, length: 44, at: (step) => ({ kind: 'rise', step, length: 44 }) },
  ]),
];

const BOUND: Shown = { def: 'marrowbound', action: idle };
const TEARS = fighters.get('marrowbound').bound!.tears;
const HAULS = fighters.get('marrowbound').falls!.steps;
const bound = [
  rows('marrowbound-moves', [
    { name: 'Walk', shown: { def: 'marrowbound' }, length: 40, at: (step) => ({ kind: 'move', step }), vx: 0.75 },
    { name: 'Out of the wall', shown: { def: 'marrowbound' }, length: TEARS, at: (step) => ({ kind: 'enter', step, length: TEARS, from: 'bound' }) },
    { name: 'Felled: back to the wall', shown: { def: 'marrowbound' }, length: HAULS, at: (step) => ({ kind: 'dead', step, length: HAULS }) },
  ]),
  page('film-marrowbound', (ctx) => {
    ground(ctx, [126, 250]);
    fighters.get('marrowbound').attacks.forEach((a, row) => {
      const { from, to } = a.spans[0];
      [a.windup * 0.4, a.windup * 0.8, from, Math.floor((from + to) / 2), to + 20].map(Math.floor).forEach((step, i) => draw(ctx, { ...BOUND, action: attackAt(a.id, step) }, 40 + i * 78 + (i > 2 ? 40 : 0), 126 + row * 124, { boxes: true }));
      label(ctx, a.id, 60, 8 + row * 124);
    });
  }),
  // Beside the others it must be told from, as black shapes and close to.
  page('marrowbound', (ctx) => {
    ground(ctx, [246]);
    const flat = { flat: '#000000' };
    ctx.fillStyle = '#b98a74';
    ctx.fillRect(0, 0, 480, 110);
    ['elf', 'knifer', 'blade', 'marrowbound', 'grusk'].forEach((def, i) => draw(ctx, { def, action: idle, facing: i > 3 ? -1 : 1 }, 30 + i * 66 + (i > 3 ? 20 : 0), 104, flat));
    ['marrowbound.lash', 'marrowbound.round'].forEach((id, i) => draw(ctx, { ...BOUND, action: attackAt(id, Math.floor(attacks.get(id).windup * 0.85)) }, 420, 104 + i * 142, i ? {} : flat));
    draw(ctx, BOUND, 100, 246, { zoom: 2 });
    draw(ctx, { ...BOUND, action: { kind: 'enter', step: 0, length: TEARS, from: 'bound' } }, 270, 246, { zoom: 2 });
  }),
];

const landing = page('landing', (ctx) => {
  ground(ctx, [140, 250]);
  for (let k = 0; k < 8; k++) {
    const step = [8, 20, 28, 34, 36, 40, 45, 50][k];
    draw(ctx, { def: 'knifer', action: { kind: 'enter', step, length: ENTER, from: 'wall' }, up: fallen(step) }, 34 + k * 58, 140);
    const f = fighterOf({ def: k % 2 ? 'knifer' : 'blade', action: { kind: 'pile', step: 80, length: 240, rises: true } });
    drawFigure(ctx, { fighter: f, def: fighters.get(f.def), time: 0, colour: null, lessFlashing: false }, 34 + k * 58, 250, 1, { finish: { gone: k / 8 } });
  }
  drawText(ctx, 'DROPPING IN', 4, 4, { colour: PALETTE.mist });
  drawText(ctx, 'TO DUST', 4, 200, { colour: PALETTE.mist });
});

/** Twelve on the road, all in the middle of something: what drawing costs is measured on this one. */
const crowd: Scene = {
  id: 'crowd',
  make() {
    const w = makeWorld({ players: 2 });
    for (let i = 0; i < 10; i++) {
      const def = i % 2 ? 'knifer' : 'blade';
      const a = fighters.get(def).attacks[0];
      w.put(def, { ahead: (i % 5) * 52 - 60, beside: (i % 4) * 12 - 20, mind: null, facing: i % 3 ? -1 : 1, action: { ...attackAt(a.id, a.spans[0].from + 1), step: a.spans[0].from + 1 } as Action });
    }
    for (const player of [0, 1]) w.elf(player).action = attackAt('sword.light1', attacks.get('sword.light1').windup + 1);
    return { phase: 'stage', state: w.state };
  },
};

export const gallery: Scene[] = [playable(), figures, outlines, large, giant, gruskOutlines, gruskClose, ...fighters.get('grusk').attacks.map((a) => filmBoss('grusk', a.id)), kingPage, kingOutlines, ...KINGS.map((id) => filmBoss('marrow-king', id)), ...weapons.all.map((w) => impact(w.id)), ...films, bones, ...bound, ...moves, landing, crowd];
