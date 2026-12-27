// The Scorched Shore: its Emberlings close to, and each part of its road.
import { attacks } from '../../data/attacks';
import { fighters } from '../../data/fighters';
import { LENGTHS } from '../../data/tuning';
import { stages } from '../../data/stages';
import { drawText } from '../../render/font';
import { PALETTE } from '../../render/palette';
import { layPatch, throwMissile } from '../../sim';
import { worldOf } from '../../sim/create';
import { beginAttack } from '../../sim/fighter';
import type { TestWorld } from '../../sim/test-kit';
import type { Action } from '../../sim/types';
import { at, meet, scene } from './cinder';
import { attackAt, draw, ground, label, page, type Shown } from './gallery';
import type { Scene } from './types';

const idle: Action = { kind: 'idle', step: 0 };
const small = { def: 'emberling' };
const great = { def: 'emberling-brute' };

/** Beside the elf, and twice as large. */
const both = page('emberlings', (ctx) => {
  ground(ctx, [128, 246]);
  draw(ctx, { def: 'elf', weapon: 'spear', action: idle }, 40, 128);
  draw(ctx, { ...small, action: idle, facing: -1 }, 110, 128);
  draw(ctx, { ...great, action: idle, facing: -1 }, 230, 128);
  draw(ctx, { ...small, action: attackAt('emberling.spit', 42), facing: -1 }, 340, 128, { zoom: 2 });
  draw(ctx, { ...small, action: idle }, 70, 246, { zoom: 3 });
  draw(ctx, { ...great, action: idle }, 300, 246, { zoom: 2 });
});

/** As black shapes, with everybody they must not be taken for. */
const outlines = page('emberlings-outlines', (ctx) => {
  ground(ctx, [], '#b98a74');
  const flat = { flat: '#000000' };
  const row: Shown[] = [{ def: 'elf', weapon: 'sword', action: idle }, { def: 'knifer', action: idle, facing: -1 }, { def: 'blade', action: idle, facing: -1 }, { ...small, action: idle, facing: -1 }, { ...great, action: idle, facing: -1 }];
  row.forEach((s, i) => draw(ctx, s, 40 + i * 82, 116, flat));
  const poses: Array<[Shown, string]> = [
    [{ ...small, action: attackAt('emberling.bite', 28) }, 'bite'], [{ ...small, action: attackAt('emberling.spit', 42) }, 'spit'],
    [{ ...great, action: attackAt('emberling-brute.tail', 46) }, 'tail'], [{ ...great, action: attackAt('emberling-brute.breath', 52) }, 'breath'],
  ];
  poses.forEach(([s, name], i) => {
    const x = i < 2 ? 50 + i * 80 : 60 + i * 110;
    draw(ctx, s, x, 246, flat);
    label(ctx, name, x, 252, PALETTE.soot);
  });
});

/** Moments of an attack: the wind-up, what lands, and what is left. */
const film = (id: string) =>
  page(`film-${id}`, (ctx) => {
    const a = attacks.get(id);
    const from = a.windup;
    const to = a.spans.at(-1)?.to ?? from + 4;
    const mid = (from + to) / 2;
    const steps = [from * 0.3, from * 0.62, from * 0.93, from, mid, to - 1, to + (a.steps - to) * 0.3, to + (a.steps - to) * 0.7].map(Math.floor);
    ground(ctx, [120, 246]);
    steps.forEach((step, i) => {
      const [x, y] = [70 + (i % 4) * 110, i < 4 ? 120 : 246];
      draw(ctx, { def: id.split('.')[0], action: attackAt(id, step) }, x, y, { boxes: true });
      label(ctx, `${step}`, x, y + 4);
    });
    drawText(ctx, id.toUpperCase(), 4, 4, { colour: PALETTE.mist });
  });

const moves = [small, great].map(({ def }) =>
  page(`${def}-moves`, (ctx) => {
    const { speed, staggers = LENGTHS.stagger, falls } = fighters.get(def);
    const lasts = (kind: 'hurt' | 'stagger' | 'down' | 'rise' | 'dead', length: number) => ({ name: kind, length, at: (step: number): Action => ({ kind, step, length }) });
    const rows = [
      { name: 'walk', length: 60, at: (step: number): Action => ({ kind: 'move', step }), vx: speed.along },
      { name: 'out of the sand', length: 51, at: (step: number): Action => ({ kind: 'enter', step, length: 51, from: 'ground' }) },
      def === 'emberling' ? lasts('down', LENGTHS.down) : lasts('stagger', staggers),
      lasts('dead', falls?.steps ?? LENGTHS.dead),
      ...(def === 'emberling' ? [lasts('stagger', staggers)] : []),
    ];
    const gap = Math.floor(256 / rows.length);
    ground(ctx, rows.map((_, i) => gap * (i + 1) - 6));
    rows.forEach(({ name, length, at, ...more }, i) => {
      const many = def === 'emberling' ? 7 : 4;
      for (let k = 0; k < many; k++) draw(ctx, { def, ...more, action: at(Math.min(length - 1, Math.round((k * length) / (many - 0.5)))) }, 60 + (k * 430) / many, gap * (i + 1) - 6);
      drawText(ctx, name.toUpperCase(), 4, gap * (i + 1) - gap + 2, { colour: PALETTE.mist });
    });
  }),
);

const road = stages.get('scorched-shore');
/** Each part of the shore, with none of its own fire falling. */
const on = (scroll: number, players = 1) => {
  const w = at(scroll, players, road);
  // As in the middle of its fight, if there is one here, but with nobody coming to it.
  w.state.stage.locked = road.encounters.some((e) => e.at === scroll);
  w.state.stage.cleared = road.encounters.filter((e) => e.at <= scroll).map((e) => e.id);
  w.state.stage.hazards = road.hazards!.map(() => 1e9);
  return w;
};
/** The same, so many steps on: for what flies and falls. */
const after = (id: string, runs: number, make: () => TestWorld): Scene => ({
  id,
  make() {
    const w = make();
    return { phase: 'stage', state: w.state, events: w.events, runs, waits: 1 };
  },
});
const { first, falls } = road.tremors!;

const parts: Scene[] = [
  // The first step of it, seen.
  after('shore-1-beach', 1, () => {
    const w = on(0);
    w.state.step = first + falls[1].at + 30;
    return w;
  }),
  scene('shore-1-emberlings', () => {
    const w = meet(on(580, 2), [['emberling', 60, -10], ['emberling', 150, 14]]);
    w.state.fighters.at(-2)!.action = attackAt('emberling.bite', 30);
    w.state.fighters.at(-1)!.action = attackAt('emberling.spit', 44);
    return w;
  }),
  scene('shore-2-wrecks', () => meet(on(1500, 2), [['knifer', 70, -10], ['emberling', 130, 10], ['knifer', -90, 6]])),
  scene('shore-2-hulk', () => meet(on(2040), [['blade', 70, -4], ['emberling', 150, 16], ['emberling', -80, -14]])),
  after('shore-3-brute', 98, () => {
    const w = on(2900);
    const brute = w.put('emberling-brute', { ahead: 110, mind: null });
    Object.assign(w.elf(), { z: 12 });
    brute.z = 34;
    beginAttack(worldOf(w.state, w.events), brute, 'emberling-brute.breath', 'own');
    return w;
  }),
  scene('shore-3-dunes', () => meet(on(3440, 2), [['blade', 80, 0], ['emberling', 140, 20], ['emberling', -110, -8]])),
  // The first of it that anybody sees.
  after('shore-4-lesson', 64, () => {
    const w = on(3829);
    w.state.stage.scroll = 3830;
    w.elf().x = 4060;
    return w;
  }),
  // The ring that warns, and the fire that comes down on somebody who did not read it.
  after('shore-4-tracks', 74, () => {
    const w = on(4360);
    const { x } = w.elf();
    w.put('emberling', { ahead: 90, beside: 4, mind: null });
    layPatch(worldOf(w.state, w.events), 'skyfire', { x: x + 90, z: 38 });
    w.run(30);
    layPatch(worldOf(w.state, w.events), 'skyfire', { x: x - 70, z: 24 });
    return w;
  }),
  scene('shore-4-beacon', () => {
    const w = on(4710, 2);
    w.elf().x = 4915;
    w.elf(1).x = 4850;
    return w;
  }),
  after('shore-5-gob', 40, () => {
    const w = meet(on(5220), [['emberling', 150, 0], ['blade', -90, 10]]);
    layPatch(worldOf(w.state, w.events), 'embers', { x: w.elf().x + 50, z: 20 });
    throwMissile(worldOf(w.state, w.events), 'gob', { from: { x: w.elf().x + 132, y: 30, z: w.elf().z }, to: { x: w.elf().x - 30, z: 24 } });
    return w;
  }),
  after('shore-5-flats', 80, () => {
    const w = meet(on(5760, 2), [['emberling-brute', 120, 0], ['emberling', -80, 14]]);
    layPatch(worldOf(w.state, w.events), 'skyfire', { x: w.elf().x + 200, z: 50 });
    w.run(20);
    layPatch(worldOf(w.state, w.events), 'skyfire', { x: w.elf().x + 20, z: 20 });
    return w;
  }),
  // For `pnpm speed`.
  scene('speed-shore', () => {
    const w = on(5760, 2);
    ['emberling-brute', 'emberling', 'blade', 'emberling', 'knifer', 'emberling'].forEach((def, i) => w.put(def, { ahead: (i % 2 ? -1 : 1) * (50 + i * 16), beside: (i % 3) * 14 - 14, health: 900 }));
    for (const i of [0, 1]) Object.assign(w.elf(i), { health: 1e6, maxHealth: 1e6 });
    w.state.stage.hazards = road.hazards!.map(() => 60);
    return w;
  }),
  scene('shore-6-smoke', () => on(6100)),
  scene('shore-6-last', () => on(road.length - 480, 2)),
];

export const shore: Scene[] = [...parts, both, outlines, ...['emberling', 'emberling-brute'].flatMap((id) => fighters.get(id).attacks.map((a) => film(a.id))), ...moves];
