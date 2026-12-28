// The Thornwood, part by part, the three who are new in it, and the hollow off its road.
import { attacks } from '../../data/attacks';
import { fighters } from '../../data/fighters';
import { stages } from '../../data/stages';
import { OAK } from '../../data/stages/thornwood';
import { LENGTHS, ROAD } from '../../data/tuning';
import { PALETTE } from '../../render/palette';
import { layPatch } from '../../sim';
import { worldOf } from '../../sim/create';
import { arrive } from '../../sim/arrive';
import { goAside, SIDES } from '../../sim/systems/sides';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Fighter } from '../../sim/types';
import { crush } from './cinder';
import { attackAt, draw, film, ground, label, page, rows } from './gallery';
import type { Scene } from './types';

const road = stages.get('thornwood');
const [hollow] = road.sides!;

/** The screen at a place in the wood, with nobody on it but the players. */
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
interface More {
  players?: number;
  change?: (w: TestWorld) => void;
}
const scene = (id: string, scroll: number, foes: Foe[] = [], { players = 1, change = () => {} }: More = {}): Scene => ({
  id,
  make() {
    const w = at(scroll, players);
    for (const [def, x, z, more] of foes) w.put(def, { x: scroll + x, z, facing: x < 190 ? 1 : -1, mind: null, ...more });
    change(w);
    w.events.length = 0;
    return { phase: 'stage', state: w.state, events: [] };
  },
});
const both = (id: string, scroll: number, foes: Foe[] = [], change?: (w: TestWorld) => void): Scene[] =>
  [1, 2].map((players) => scene(`${id}${players > 1 ? '-two' : ''}`, scroll, foes, { players, change }));
const doing = (id: string, share: number): Partial<Fighter> => ({ action: attackAt(id, Math.floor(attacks.get(id).windup * share)) });

/** One Twigling jumps on, and stays for so long. */
const held = (w: TestWorld, steps: number) => {
  const foe = w.put('twigling', { ahead: 62, turn: { mine: true, left: 150 } });
  w.until('clung');
  foe.mind = null;
  w.run(steps);
};
const thorns = (w: TestWorld, x: number, z: number, live: boolean) => {
  layPatch(worldOf(w.state, w.events), 'thorns', { x, z }).step = live ? 110 : 40;
};
const aside = (id: string, change: (w: TestWorld) => void, players = 1): Scene => ({
  id,
  make() {
    const w = at(hollow.way.x - 230, players);
    goAside(worldOf(w.state, w.events), hollow);
    w.state.stage.side!.step = 60;
    change(w);
    w.events.length = 0;
    return { phase: 'stage', state: w.state, events: [] };
  },
});

const NEW = ['twigling', 'briar', 'stumpback'];
const idle = { kind: 'idle', step: 3 } as const;
const figures = page('wood-figures', (ctx) => {
  ground(ctx, [112, 252], '#4a5a39');
  draw(ctx, { def: 'elf', weapon: 'sword', action: idle }, 36, 112);
  ['knifer', ...NEW].forEach((def, i) => draw(ctx, { def, action: idle, facing: -1 }, 100 + i * 80, 112));
  draw(ctx, { def: 'stumpback', action: { kind: 'enter', from: 'hidden', step: 0, length: 74 }, facing: -1 }, 430, 112);
  NEW.forEach((def, i) => draw(ctx, { def, action: idle }, 60 + i * 130, 252, { zoom: 2 }));
});
/** As black shapes: nobody is to be taken for anybody else, but a stump for a stump. */
const outlines = page('wood-outlines', (ctx) => {
  ground(ctx, [], '#9aa87a');
  const flat = { flat: '#000000' };
  NEW.forEach((def, i) => {
    draw(ctx, { def, action: idle, facing: -1 }, 60 + i * 80, 110, flat);
    label(ctx, fighters.get(def).name, 60 + i * 80, 114, PALETTE.soot);
  });
  draw(ctx, { def: 'elf', weapon: 'sword', action: idle }, 300, 110, flat);
  draw(ctx, { def: 'knifer', action: idle, facing: -1 }, 350, 110, flat);
  draw(ctx, { def: 'emberling', action: idle, facing: -1 }, 410, 110, flat);
  ['twigling.leap', 'briar.throw', 'briar.sow', 'stumpback.slam', 'stumpback.round'].forEach((id, i) => {
    draw(ctx, { def: id.split('.')[0], action: attackAt(id, Math.floor(attacks.get(id).windup * 0.88)) }, 50 + i * 95, 244, flat);
    label(ctx, id, 50 + i * 95, 250, PALETTE.soot);
  });
});
const films = NEW.map((def) =>
  page(`film-${def}`, (ctx) => {
    const ids = fighters.get(def).attacks.map((a) => a.id);
    ground(ctx, ids.map((_, i) => 100 + i * 120));
    ids.forEach((id, i) => film(ctx, def, id, 100 + i * 120));
  }),
);
const moves = NEW.map((def) => {
  const { falls, hides, speed } = fighters.get(def);
  const [dead, rises] = [falls?.steps ?? LENGTHS.dead, hides?.rises ?? 50];
  return rows(`${def}-moves`, [
    { name: 'Walk', shown: { def }, length: 60, at: (n) => ({ kind: 'move', step: n }), vx: speed.along },
    { name: 'Comes', shown: { def }, length: rises, at: (n) => ({ kind: 'enter', step: n, length: rises, from: hides ? 'hidden' : 'ground' }) },
    { name: 'Stagger', shown: { def }, length: LENGTHS.stagger, at: (n) => ({ kind: 'stagger', step: n, length: LENGTHS.stagger }) },
    { name: 'Falls', shown: { def }, length: dead, at: (n) => ({ kind: 'dead', step: n, length: dead }) },
  ]);
});

export const wood: Scene[] = [
  figures, outlines, ...films, ...moves,
  scene('wood-1-eaves', 0),
  ...both('wood-1-twiglings', 540, [['twigling', 330, 20], ['twigling', 268, 34, doing('twigling.leap', 0.8)], ['twigling', 60, 46]]),
  // Held, and told what to do about it.
  ...both('wood-1-held', 540, [['twigling', 380, 50]], (w) => held(w, 40)),
  scene('wood-2-lamps', 1300),
  ...both('wood-2-pack', 1060, [['twigling', 330, 14], ['twigling', 370, 40], ['knifer', 90, 22], ['twigling', 420, 26]]),
  ...both('wood-3-briar', 2260, [['briar', 350, 32, doing('briar.throw', 0.9)]], (w) => thorns(w, 2260 + 262, 26, false)),
  ...both('wood-3-thorns', 2760, [['briar', 370, 20, doing('briar.sow', 1.1)], ['blade', 60, 40]], (w) => (thorns(w, 2760 + 192, 34, true), thorns(w, 2760 + 290, 46, false))),
  // One of these is not a stump.
  ...both('wood-4-stumps', 3480),
  scene('wood-4-way', hollow.way.x - 240, [], { change: (w) => void Object.assign(w.elf(), { x: hollow.way.x + 6, z: 46 }) }),
  // Past it, and it gets up.
  scene('wood-4-wakes', 3560, [], {
    change(w) {
      arrive(worldOf(w.state, w.events), { fighter: 'stumpback', from: 'hidden', x: 306, z: 40 });
      w.elf().x = 3560 + 350;
      w.run(64);
    },
  }),
  ...both('wood-4-stumpback', 4060, [['stumpback', 262, 32, doing('stumpback.slam', 0.94)], ['twigling', 400, 14]]),
  ...both('wood-5-field', 4640, [['blade', 320, 44], ['briar', 420, 20, doing('briar.throw', 0.7)], ['knifer', 90, 16], ['pikeman', 380, 40]]),
  ...both('wood-6-deep', 5700, [['stumpback', 130, 44], ['briar', 420, 24], ['twigling', 300, 12], ['twigling', 340, 50], ['blade', 270, 34]]),
  scene('wood-7-oak', OAK),
  aside('wood-hollow', () => {}),
  aside('wood-hollow-two', (w) => {
    [0, 1].forEach((i) => Object.assign(w.elf(i), { x: hollow.at + 200 - i * 50 }));
    w.state.stage.locked = true;
    for (const [def, x, z, more] of [['stumpback', 268, 40, doing('stumpback.round', 0.9)], ['briar', 430, 20], ['twigling', 90, 14]] satisfies Foe[] as Foe[]) w.put(def, { x: hollow.at + x, z, facing: x < 200 ? 1 : -1, mind: null, ...more });
  }, 2),
  aside('wood-hollow-won', (w) => {
    Object.assign(w.elf(), { x: hollow.at + 350, z: 36 });
    w.state.stage.sidesWon = [hollow.id];
  }),
  // On the way there: it grows dark.
  scene('wood-hollow-going', hollow.way.x - 230, [], { change: (w) => (Object.assign(w.elf(), { x: hollow.way.x, z: ROAD.depth }), void (w.state.stage.leaving = Math.round(SIDES.walks * 0.6))) }),
  // For `pnpm speed`.
  { id: 'speed-wood', make: () => ({ phase: 'stage', state: crush(5700, ['stumpback', 'briar', 'twigling', 'blade', 'twigling', 'briar'], road).state }) },
];
