// The Barrow Moor, part by part, and the two who are new on it.
import { NO_INPUT } from '../../core/types';
import { fighters } from '../../data/fighters';
import { attacks } from '../../data/attacks';
import { stages } from '../../data/stages';
import { LENGTHS } from '../../data/tuning';
import { PALETTE } from '../../render/palette';
import { arrow, longbow, paintWeapon, pike } from '../../render/rig/weapons';
import { createPlate } from '../../render/rig/plate';
import { step } from '../../sim';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Fighter, SimEvent } from '../../sim/types';
import { crush } from './cinder';
import { attackAt, draw, film, ground, label, page, rows } from './gallery';
import type { Scene } from './types';

const road = stages.get('barrow-moor');

/** The screen at a place on the moor, with whoever ought to be there and nobody else. */
function at(scroll: number, players = 1, difficulty = 'squire'): TestWorld {
  const w = makeWorld({ stage: road.id, players, difficulty });
  const { stage } = w.state;
  stage.scroll = scroll;
  stage.cleared = road.encounters.filter((e) => e.at < scroll).map((e) => e.id);
  // One that begins here is well under way, and sends nobody else.
  const now = road.encounters.find((e) => e.at === scroll && !e.boss);
  if (now) Object.assign(stage, { locked: true, encounter: { id: now.id, wave: now.waves.length - 1, step: 9999, come: 99, knit: 0 } });
  stage.lit = road.beacons.filter((b) => b.x < scroll + 200).map((b) => b.id);
  w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { x: scroll + 190 - i * 50, z: 34 - i * 14 }));
  return w;
}

type Foe = [def: string, x: number, z: number, does?: Partial<Fighter>];
const scene = (id: string, scroll: number, foes: Foe[] = [], { players = 1, change = () => {}, runs }: { players?: number; change?: (w: TestWorld) => void; runs?: number } = {}): Scene => ({
  id,
  make() {
    const w = at(scroll, players);
    for (const [def, x, z, more] of foes) w.put(def, { x: scroll + x, z, facing: x < 190 ? 1 : -1, mind: null, ...more });
    change(w);
    return { phase: 'stage', state: w.state, events: [], ...(runs ? { runs, waits: 1 } : {}) };
  },
});
const doing = (id: string, share: number): Partial<Fighter> => {
  const a = attacks.get(id);
  return { action: attackAt(id, Math.floor(a.windup * share)) };
};

/** Both ways round: alone, and with two. */
const both = (id: string, scroll: number, foes: Foe[] = [], change?: (w: TestWorld) => void): Scene[] =>
  [1, 2].map((players) => scene(`${id}${players > 1 ? '-two' : ''}`, scroll, foes, { players, change }));

const NEW = ['bowman', 'pikeman'];
const plate = createPlate();

const figures = page('moor-figures', (ctx) => {
  ground(ctx, [118, 246], '#2f485e');
  ['elf', 'knifer', 'blade', ...NEW].forEach((def, i) => draw(ctx, { def, weapon: def === 'elf' ? 'spear' : undefined, action: { kind: 'idle', step: 0 }, facing: i ? -1 : 1 }, 50 + i * 90, 118));
  draw(ctx, { def: 'bowman', action: attackAt('bowman.loose', Math.floor(attacks.get('bowman.loose').windup * 0.9)) }, 60, 246, { zoom: 2 });
  draw(ctx, { def: 'pikeman', action: attackAt('pikeman.level', attacks.get('pikeman.level').windup + 6), facing: 1 }, 220, 246, { zoom: 2 });
});
/** All that walk the road, as black shapes. */
const outlines = page('moor-outlines', (ctx) => {
  ground(ctx, [], '#8fa9b8');
  const flat = { flat: '#000000' };
  ['knifer', 'blade', ...NEW].forEach((def, i) => {
    draw(ctx, { def, action: { kind: 'idle', step: 0 }, facing: -1 }, 170 + i * 85, 120, flat);
    label(ctx, fighters.get(def).name, 170 + i * 85, 124, PALETTE.soot);
  });
  draw(ctx, { def: 'elf', weapon: 'spear', action: { kind: 'idle', step: 0 } }, 60, 120, flat);
  draw(ctx, { def: 'bowman', action: attackAt('bowman.loose', 56) }, 60, 246, flat);
  draw(ctx, { def: 'bowman', action: { kind: 'move', step: 14 }, vx: 1.2 }, 150, 246, flat);
  draw(ctx, { def: 'pikeman', action: attackAt('pikeman.level', 44) }, 240, 246, flat);
  draw(ctx, { def: 'pikeman', action: attackAt('pikeman.shove', 30) }, 400, 246, flat);
});
const films = page('film-moor', (ctx) => {
  const ids = NEW.flatMap((def) => fighters.get(def).attacks.map((a) => [def, a.id] as const));
  ground(ctx, ids.map((_, i) => 80 + i * 88));
  ids.forEach(([def, id], i) => film(ctx, def, id, 80 + i * 88));
});
const moves = NEW.map((def) =>
  rows(`${def}-moves`, [
    { name: def === 'bowman' ? 'Run' : 'Walk', shown: { def }, length: 40, at: (n) => ({ kind: 'move', step: n }), vx: fighters.get(def).speed.along },
    { name: 'Hurt', shown: { def }, length: LENGTHS.hurt, at: (n) => ({ kind: 'hurt', step: n, length: LENGTHS.hurt }) },
    { name: 'Stagger', shown: { def }, length: LENGTHS.stagger, at: (n) => ({ kind: 'stagger', step: n, length: LENGTHS.stagger }) },
    { name: 'To a pile', shown: { def }, length: 26, at: (n) => ({ kind: 'pile', step: n, length: 240, rises: true }) },
  ]),
);
const weapons = page('moor-weapons', (ctx) => {
  ground(ctx, [], '#1a2536');
  for (const [art, x, y, size] of [[longbow, 60, 130, 3], [arrow, 160, 60, 3], [pike, 170, 210, 2]] as const) {
    plate.begin(1, size);
    paintWeapon(plate, art, { at: [0, 0], turn: 0, long: 1, wide: 1 });
    plate.print(ctx, x, y);
    label(ctx, art.id, x + 60, y + 24);
  }
});

/** Varn on the real ring, so many steps after this first happens. He shows how he falls before anybody has to know. */
const rider = (id: string, when: SimEvent['type'], more: number, players = 1): Scene => ({
  id,
  make() {
    const w = makeWorld({ stage: road.id, players, difficulty: 'squire', beacon: 'ring', seed: 2 });
    w.state.players.forEach((p, i) => p.joined && Object.assign(w.elf(i), { z: 31 - i * 4 }));
    while (!w.count('encounterBegan')) w.both([{ moveX: 1 }, { moveX: 1 }], 1);
    w.until(when, 60 * 40);
    w.run(more);
    w.events.length = 0;
    return { phase: 'stage', state: w.state, events: [], runs: 1, waits: 1 };
  },
});

export const moor: Scene[] = [
  figures, outlines, films, weapons, ...moves,
  ...both('moor-1-lanterns', 300),
  ...both('moor-2-bowman', 1100, [['bowman', 400, 32, doing('bowman.loose', 0.7)]], (w) => Object.assign(w.elf(), { z: 30 })),
  // The line goes over whoever is in it, and is white when it is time to roll.
  scene('moor-2-aim', 1580, [['bowman', 420, 30, doing('bowman.loose', 0.97)], ['knifer', 90, 14]]),
  // He stands on the ridge where the horn is heard.
  ...both('moor-3-horn', 2320, [], () => {}),
  ...both('moor-4-pikeman', 2660, [['pikeman', 340, 14, doing('pikeman.level', 1.2)]], (w) => Object.assign(w.elf(), { z: 40 })),
  // Behind the stone, and the pike has caught on it.
  {
    id: 'moor-4-caught',
    make() {
      const w = at(2660);
      Object.assign(w.elf(), { x: 2838, z: 32 });
      const f = w.put('pikeman', { x: 2960, z: 32, facing: -1, turn: { mine: true, left: 100 }, target: w.elf().id });
      f.memory.sees = 0;
      while (!w.count('caught')) step(w.state, [NO_INPUT]).forEach((e) => w.events.push(e));
      w.events.splice(0, w.events.length - 2);
      return { phase: 'stage', state: w.state, events: w.events, runs: 4, waits: 1 };
    },
  },
  ...both('moor-5-barrows', 4260, [['pikeman', 330, 44], ['bowman', 430, 20, doing('bowman.loose', 0.5)], ['blade', 90, 40], ['knifer', 250, 10]]),
  // For `pnpm speed`.
  { id: 'speed-moor', make: () => ({ phase: 'stage', state: crush(4260, ['pikeman', 'bowman', 'blade', 'knifer', 'pikeman'], road).state }) },
  ...both('moor-6-high', 5420, [['pikeman', 262, 32, doing('pikeman.shove', 0.9)], ['bowman', 60, 50]]),
  scene('moor-7-ring-road', 6140, [], { change: (w) => void Object.assign(w.elf(), { x: 6350 }) }),
  ...both('moor-8-ring', road.length - 480),
  rider('moor-9-varn-line', 'chargeSet', 4),
  rider('moor-9-varn-line-two', 'chargeSet', 4, 2),
  rider('moor-9-varn-thrown', 'thrown', 10),
  rider('moor-9-varn-down', 'thrown', 80),
];
