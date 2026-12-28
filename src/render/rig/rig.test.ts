import { describe, expect, it } from 'vitest';
import { fighters } from '../../data/fighters';
import { missiles } from '../../data/missiles';
import type { AttackDef } from '../../data/types';
import { attacks } from '../../data/attacks';
import { weapons } from '../../data/weapons';
import { defaultOptions } from '../../core/options';
import { makeWorld, type TestWorld } from '../../sim/test-kit';
import type { Action, Fighter } from '../../sim/types';
import { createFighterPainter } from '../fighters';
import type { RoadFrame } from '../types';
import { rigs } from '.';
import { endsOf, KINDS } from './emberlings';
import { ANKLE, bendTo, distance, onWeapon, solve, turned, type Build } from './body';
import { STANCES } from './moves/elf';
import { createPlate, ink } from './plate';
import { strikeFor } from './motion';
import { boundChain } from './marrowbound';
import { briarTip, paintStump } from './timber';
import { mix, pose, sample, settle, type Pose } from './pose';
import { blowsOf, evenStep, strikePose, type Strike } from './timing';
import type { Look } from './types';
import { weaponArt } from './weapons';

const { build } = rigs.get('elf');

const lookAt = (def: string, action: Action, more: Partial<Fighter> = {}): Look => {
  const f = Object.assign(makeWorld().put(def, { mind: null }), { facing: 1, action, weapon: fighters.get(def).weapons[0] ?? null }, more);
  return { fighter: f, def: fighters.get(def), time: 10, colour: null, lessFlashing: false, memory: { drawn: null } };
};
const inAttack = (a: AttackDef, step: number, by: 'light' | 'heavy' | 'finisher' | 'own' = 'own', windup = a.windup): Action => ({ kind: 'attack', attack: a.id, by, link: 0, windup, struck: [], step });

describe('blending', () => {
  it('goes through every number of two poses evenly', () => {
    const [a, b] = [pose({ aim: 100, x: -4 }), pose({ aim: -20, x: 4 })];
    expect(mix(a, b, 0)).toEqual(a);
    expect(mix(a, b, 1)).toEqual(b);
    expect(mix(a, b, 0.25)).toMatchObject({ aim: 70, x: -2, reach: a.reach });
  });

  it('goes the short way round between poses that know nothing of each other', () => {
    expect(settle(pose({ spin: -360 }), pose({ spin: 0 }), 0.5).spin).toBeCloseTo(0);
    expect(settle(pose({ aim: 170 }), pose({ aim: -170 }), 0.5).aim).toBeCloseTo(-180);
  });

  it('is at each key when it is due, and in the stance for what a key leaves out', () => {
    const stance = pose({ lean: 9 });
    const keys = [[0, { aim: 10 }], [0.5, { aim: 50, lean: 0 }], [1, {}]] as const;
    expect(sample(keys, stance, 0)).toMatchObject({ aim: 10, lean: 9 });
    expect(sample(keys, stance, 0.5)).toMatchObject({ aim: 50, lean: 0 });
    expect(sample(keys, stance, 1)).toEqual(stance);
  });
});

describe('the body', () => {
  it('bends an arm to reach a place, and keeps its lengths', () => {
    const { root, joint, end } = bendTo([0, 30], [9, 26], 8, 7, -1);
    expect(distance(end, [9, 26])).toBeCloseTo(0);
    expect(distance(root, joint)).toBeCloseTo(8);
    expect(distance(joint, end)).toBeCloseTo(7);
    expect(joint[1]).toBeLessThan(28);
  });

  it('stretches towards what is out of reach', () => {
    const { end } = bendTo([0, 0], [100, 0], 8, 7, -1);
    expect(end[0]).toBeCloseTo(15, 1);
  });

  it.each(Object.keys(STANCES))('holds the %s in the hands', (weapon) => {
    const p = pose(STANCES[weapon]);
    const b = solve(build, p);
    expect(distance(onWeapon(b.weapon, p.grip, 0), b.nearArm.end)).toBeCloseTo(0);
    if (p.both) {
      const along = [-30, -20, -10, 0, 10, 20, 30].map((u) => onWeapon(b.weapon, u, 0));
      const [from, to] = [along[0], along.at(-1)!];
      const hand = b.farArm.end;
      const off = Math.abs((to[0] - from[0]) * (from[1] - hand[1]) - (from[0] - hand[0]) * (to[1] - from[1])) / distance(from, to);
      expect(off).toBeLessThan(0.5);
    }
  });

  it('stands on the ground, however low it crouches', () => {
    for (const y of [0, -4, -9]) {
      const b = solve(build, pose({ y }));
      expect(b.nearLeg.end[1]).toBeCloseTo(ANKLE);
      expect(b.farLeg.end[1]).toBeCloseTo(ANKLE);
    }
  });

  it('can have other proportions: the same pose on a body twice as large', () => {
    const giant: Build = { ...build, hips: 40, thigh: 21, shin: 20, torso: 30, upper: 16, fore: 16 };
    const b = solve(giant, pose({ arm: 0, reach: 1, aim: 0 }));
    expect(b.nearLeg.end[1]).toBeCloseTo(ANKLE);
    expect(b.nearArm.end[0] - b.nearArm.root[0]).toBeCloseTo(32, 0);
  });
});

describe('timing', () => {
  const box = { x0: 0, x1: 1, y0: 0, y1: 1, z: 1 };
  const def = { windup: 10, steps: 40, spans: [{ from: 10, to: 14, box }, { from: 20, to: 24, box, blow: 1 }] };
  const strike: Strike = { wind: [[0.5, { aim: 150 }]], blows: [[[0, { aim: 0 }], [1, { aim: -40 }]], [[0, { aim: 10 }], [1, { aim: 90 }]]] };
  const stance = pose({ aim: 45 });
  const aim = (at: number, d: Pick<AttackDef, 'windup' | 'steps' | 'spans'> = def) => strikePose(strike, d, stance, at).aim;

  it('puts each blow where the data says it can hit', () => {
    expect(aim(0)).toBe(45);
    expect(aim(5)).toBe(150);
    expect(aim(10)).toBe(0);
    expect(aim(20)).toBeCloseTo(10);
    expect(aim(40)).toBe(45);
  });

  it('follows other data', () => {
    const slow = { windup: 30, steps: 90, spans: [{ from: 30, to: 34, box }] };
    expect(aim(15, slow)).toBe(150);
    expect(aim(30, slow)).toBe(0);
    expect(aim(90, slow)).toBe(45);
  });

  it('counts spans of the same number as one blow', () => {
    expect(blowsOf({ spans: [{ from: 5, to: 8, box }, { from: 5, to: 12, box }, { from: 20, to: 22, box, blow: 2 }] })).toEqual([{ from: 5, to: 12 }, { from: 20, to: 22 }]);
  });

  it('goes evenly through a stretched wind-up', () => {
    expect(evenStep(9, 15, { windup: 10 })).toBe(6);
    expect(evenStep(15, 15, { windup: 10 })).toBe(10);
    expect(evenStep(17, 15, { windup: 10 })).toBe(12);
  });
});

describe('the plate', () => {
  it('draws the same figure both ways round', () => {
    const plate = createPlate();
    const c = ink('#ffffff');
    const at = (facing: -1 | 1) => {
      plate.begin(facing);
      plate.polygon([[2, 0], [10, 0], [10, 6], [2, 6]], c);
      return [plate.solidAt(5, 3), plate.solidAt(-6, 3)];
    };
    expect(at(1)).toEqual([true, false]);
    expect(at(-1)).toEqual([false, true]);
  });

  it('forgets the last figure', () => {
    const plate = createPlate();
    plate.begin(1);
    plate.disc([0, 20], 8, ink('#ffffff'));
    expect(plate.solidAt(0, 20)).toBe(true);
    plate.begin(1);
    expect(plate.solidAt(0, 20)).toBe(false);
  });
});

/** Where the point of the weapon is, from the feet, in pixels. */
function pointOf(def: string, p: Pose, art: string, off = false) {
  const b = solve(rigs.get(def).build, p);
  return turned(onWeapon(off ? b.offWeapon : b.weapon, weaponArt[art].tip, 0), b.hips[0], p.yaw);
}

const elfAttacks = weapons.all.flatMap((w) => w.attacks.map((a) => [a, w.id, 'light'] as const));
describe.each(elfAttacks.map((x) => [x[0].id, x] as const))('%s', (_, [a, weapon, by]) => {
  const poseAt = (step: number) => rigs.get('elf').pose(lookAt('elf', inAttack(a, step, by), { weapon }));
  it('has the weapon in the box at the moment it hits', () => {
    // A shoulder comes before the axe: it is the second blow that the weapon is in.
    const { from, box } = a.spans.find((s) => s.blow) ?? a.spans[0];
    // Of two, the one that is further forward.
    const p = poseAt(from);
    const points = [false, true].slice(0, weaponArt[weapon].pair ? 2 : 1).map((off) => pointOf('elf', p, weapon, off));
    const [x, y] = points.reduce((a, b) => (b[0] > a[0] ? b : a));
    expect(x).toBeGreaterThan(box.x1 - 4);
    expect(x).toBeLessThan(box.x1 + 12);
    expect(y).toBeGreaterThan(box.y0 - 3);
    expect(y).toBeLessThan(box.y1 + 3);
  });
});

describe.each(rigs.all.map((r) => [r.id, r] as const))('the rig %s', (id, rig) => {
  const def = fighters.all.find((f) => f.rig === id)!;
  const lasting = (['hurt', 'stagger', 'down', 'rise', 'dead', 'drink'] as const).flatMap((kind) => [0, 10, 20].map((step): Action => ({ kind, step, length: 20 })));
  const own = def.weapons.length ? elfAttacks.map(([a, weapon, by]) => ({ a, weapon, by })) : def.attacks.map((a) => ({ a, weapon: undefined, by: 'own' as const }));
  const actions: Array<[Action, Partial<Fighter>?]> = [
    [{ kind: 'idle', step: 3 }],
    [{ kind: 'move', step: 9 }],
    [{ kind: 'roll', step: 9, length: 24, dirX: 1, dirZ: 0 }],
    [{ kind: 'guard', step: 1 }],
    [{ kind: 'pile', step: 230, length: 240, rises: true }],
    [{ kind: 'rise', step: 5, length: 20 }, { hasRisen: true }],
    ...(['ground', 'wall', 'left'] as const).map((from): [Action] => [{ kind: 'enter', step: 30, length: 40, from }]),
    [{ kind: 'cast', step: 20, length: 40, power: 'dawnburst' }],
    // Something nobody has told the rig about.
    [{ kind: 'juggle', step: 4 } as unknown as Action],
    ...lasting.map((a): [Action] => [a]),
    ...own.flatMap(({ a, weapon, by }) => [0, a.windup, a.spans[0]?.to ?? a.windup + 1, a.steps - 1].map((step): [Action, Partial<Fighter>?] => [inAttack(a, step, by), weapon ? { weapon } : {}])),
  ];
  const plate = createPlate();
  const drawn = () => {
    let count = 0;
    plate.print({ set fillStyle(_: string) {}, fillRect: () => count++ } as unknown as CanvasRenderingContext2D, 0, 0);
    return count;
  };

  it('has a figure for everything a fighter can be doing', () => {
    for (const [action, more] of actions) {
      const look = lookAt(def.id, action, more);
      const p = rig.pose(look);
      for (const [key, value] of Object.entries(p)) expect(Number.isFinite(value), `${key} in ${JSON.stringify(action)}`).toBe(true);
      plate.begin(1, rig.build.scale);
      rig.paint(plate, p, look);
      expect(drawn(), JSON.stringify(action)).toBeGreaterThan(20);
    }
  });
});

it('draws an attack it has no poses for as the nearest it has', () => {
  const a = attacks.get('twinhead.sweep');
  const known = rigs.get('elf').pose(lookAt('elf', inAttack(a, 10, 'finisher'), { weapon: 'twinhead' }));
  expect(known.yaw).not.toBe(0);
  expect(strikeFor({ 'x.light1': { wind: [], blows: [[[0, {}]]] } }, 'x.light9', ['x.light8', 'x.light1'])).toBeDefined();
});

describe('Blackbones’ blades', () => {
  // A bow strikes nobody, and a shove is done with the other end.
  const cases = fighters.all.filter((f) => f.leavesPile).flatMap((f) => f.attacks.filter((a) => a.spans.length && a.id !== 'pikeman.shove').map((a) => [a.id, f.id, a] as const));
  const holds: Record<string, string> = { knifer: 'knife', blade: 'longsword', pikeman: 'pike' };
  it.each(cases)('%s is in its box when it hits', (_, def, a) => {
    blowsOf(a).forEach(({ from }, i) => {
      const { box } = a.spans.find((s) => s.from === from)!;
      const [x, y] = pointOf(def, rigs.get(def).pose(lookAt(def, inAttack(a, from))), holds[def], def === 'knifer' && i % 2 === 1);
      expect(x).toBeGreaterThan(box.x1 - 4);
      expect(x).toBeLessThan(box.x1 + 20);
      expect(y).toBeGreaterThan(box.y0 - 3);
      expect(y).toBeLessThan(box.y1 + 6);
    });
  });
});

it('a Pikeman shoves with the butt of his pike, and a Bowman has the arrow where it flies from', () => {
  const at = (id: string, step: number) => {
    const def = id.split('.')[0];
    const a = fighters.get(def).attacks.find((each) => each.id === id)!;
    return { a, b: solve(rigs.get(def).build, rigs.get(def).pose(lookAt(def, inAttack(a, step)))) };
  };
  const { a: shove, b: pushing } = at('pikeman.shove', 34);
  const [x, y] = onWeapon(pushing.weapon, -28, 0);
  const { box } = shove.spans[0];
  expect(x > box.x1 - 6 && x < box.x1 + 12 && y > box.y0 && y < box.y1).toBe(true);
  const { a: loose, b: drawn } = at('bowman.loose', 62);
  const make = loose.makes![0];
  const tip = onWeapon(drawn.weapon, weaponArt.arrow.tip, 0);
  // A place is the middle of an arrow, and this one is as long as the box that hits.
  expect(Math.abs(tip[0] - make.x - missiles.get('arrow').size.width / 2)).toBeLessThan(8);
  expect('y' in make && Math.abs(tip[1] - make.y)).toBeLessThan(4);
});

describe('the Marrowbound’s chain', () => {
  it.each(fighters.get('marrowbound').attacks.map((a) => [a.id, a] as const))('%s has its iron in the box when it hits', (_, a) => {
    const { from, box } = a.spans[0];
    const b = solve(rigs.get('marrowbound').build, rigs.get('marrowbound').pose(lookAt('marrowbound', inAttack(a, from))));
    const [x, y] = onWeapon(b.weapon, boundChain.tip, 0);
    expect(x).toBeGreaterThan(box.x1 - 6);
    expect(x).toBeLessThan(box.x1 + 12);
    expect(y).toBeGreaterThan(box.y0 - 3);
    expect(y).toBeLessThan(box.y1 + 3);
  });

  it('is back where it lay in wait, slumped, once it has been pulled back', () => {
    const { falls } = fighters.get('marrowbound');
    const poseAt = (action: Action) => rigs.get('marrowbound').pose(lookAt('marrowbound', action));
    const [before, after] = [poseAt({ kind: 'enter', step: 0, length: 64, from: 'bound' }), poseAt({ kind: 'dead', step: falls!.steps, length: falls!.steps })];
    // Where it stood, with its head down and its arms hanging.
    expect(Math.abs(before.y - after.y) + Math.abs(before.x - after.x)).toBeLessThan(5);
    expect(after.nod).toBeGreaterThan(before.nod + 30);
    expect(after.arm).toBeLessThan(before.arm - 20);
  });
});

describe('Grusk’s axe', () => {
  const swings = fighters.get('grusk').attacks.filter((a) => !['grusk.charge', 'grusk.stamp'].includes(a.id));
  it.each(swings.map((a) => [a.id, a] as const))('%s is in its box when it hits', (_, a) => {
    for (const { from } of blowsOf(a)) {
      const { box } = a.spans.find((s) => s.from === from)!;
      const p = rigs.get('grusk').pose(lookAt('grusk', inAttack(a, from)));
      const b = solve(rigs.get('grusk').build, p);
      const { scale } = rigs.get('grusk').build;
      const [x, y] = turned(onWeapon(b.weapon, weaponArt.tollAxe.tip, 0), b.hips[0], p.yaw);
      expect(x * scale).toBeGreaterThan(box.x1 - 4);
      expect(x * scale).toBeLessThan(box.x1 + 20);
      expect(y * scale).toBeGreaterThan(box.y0 - 3);
      expect(y * scale).toBeLessThan(box.y1 + 6);
    }
  });

  it('winds up in four ways that cannot be taken for each other', () => {
    const points = ['sweep', 'chop', 'charge', 'stamp'].map((id) => {
      const a = fighters.get('grusk').attacks.find((each) => each.id === `grusk.${id}`)!;
      const p = rigs.get('grusk').pose(lookAt('grusk', inAttack(a, Math.floor(a.windup * 0.8))));
      const b = solve(rigs.get('grusk').build, p);
      return { axe: turned(onWeapon(b.weapon, weaponArt.tollAxe.tip, 8), b.hips[0], p.yaw), head: b.head, foot: b.farLeg.end };
    });
    // In units: half as many pixels.
    points.forEach((a, i) => points.slice(i + 1).forEach((b) => expect(distance(a.axe, b.axe) + distance(a.head, b.head) + distance(a.foot, b.foot)).toBeGreaterThan(18)));
  });
});

describe('the Marrow King', () => {
  const def = fighters.get('marrow-king');
  const { build, pose: poseOf } = rigs.get('marrow-king');
  const onFoot = (action: Fighter['action']) => {
    const look = lookAt('marrow-king', action);
    return { ...look, fighter: { ...look.fighter, warded: false } };
  };
  it.each(def.attacks.filter((a) => a.spans.length).map((a) => [a.id, a] as const))('%s has his sword in its box when it hits', (_, a) => {
    for (const { from } of blowsOf(a)) {
      const { box } = a.spans.find((s) => s.from === from)!;
      const b = solve(build, poseOf(onFoot(inAttack(a, from))));
      const [x, y] = onWeapon(b.weapon, weaponArt.kingSword.tip, 0);
      expect(x * build.scale).toBeGreaterThan(box.x1 - 6);
      expect(x * build.scale).toBeLessThan(box.x1 + 20);
      expect(y * build.scale).toBeGreaterThan(box.y0 - 3);
      expect(y * build.scale).toBeLessThan(box.y1 + 6);
    }
  });

  it('winds up on the floor in four ways that cannot be taken for each other', () => {
    const points = ['chain', 'thrust', 'ring', 'knit'].map((id) => {
      const a = def.attacks.find((each) => each.id === `king.${id}`)!;
      const b = solve(build, poseOf(onFoot(inAttack(a, Math.floor(a.windup * 0.8)))));
      return { tip: onWeapon(b.weapon, weaponArt.kingSword.tip, 0), head: b.head, hand: b.farArm.end };
    });
    points.forEach((a, i) => points.slice(i + 1).forEach((b) => expect(distance(a.tip, b.tip) + distance(a.head, b.head) + distance(a.hand, b.hand)).toBeGreaterThan(18)));
  });
});

describe('Varn’s lance', () => {
  const { attacks } = fighters.get('varn');
  it.each(attacks.filter((a) => a.spans.length).map((a) => [a.id, a] as const))('%s is in its box when it hits', (_, a) => {
    for (const { from } of blowsOf(a)) {
      const { box } = a.spans.find((s) => s.from === from)!;
      const { build, pose: poseOf } = rigs.get('varn');
      const p = poseOf(lookAt('varn', inAttack(a, from)));
      const b = solve(build, p);
      const [x, y] = turned(onWeapon(b.weapon, weaponArt.lance.tip, 0), b.hips[0], p.yaw);
      expect(x * build.scale).toBeGreaterThan(box.x1 - 4);
      expect(x * build.scale).toBeLessThan(box.x1 + 20);
      expect(y * build.scale).toBeGreaterThan(box.y0 - 3);
      expect(y * build.scale).toBeLessThan(box.y1 + 6);
    }
  });

  it('winds up in three ways that cannot be taken for each other', () => {
    const points = ['thrust', 'sweep', 'hop'].map((id) => {
      const a = attacks.find((each) => each.id === `varn.${id}`)!;
      const { build, pose: poseOf } = rigs.get('varn');
      const p = poseOf(lookAt('varn', inAttack(a, Math.floor(a.windup * 0.8))));
      const b = solve(build, p);
      return { lance: turned(onWeapon(b.weapon, weaponArt.lance.tip, 0), b.hips[0], p.yaw), head: b.head };
    });
    points.forEach((a, i) => points.slice(i + 1).forEach((b) => expect(distance(a.lance, b.lance) + distance(a.head, b.head)).toBeGreaterThan(18)));
  });
});

describe('what the picture remembers', () => {
  const nowhere = { fillStyle: '', fillRect() {} } as unknown as CanvasRenderingContext2D;
  const frameOf = (w: TestWorld): RoadFrame => ({ ctx: nowhere, state: w.state, events: [], marks: new Map(), camera: { x: 0, shakeX: 0, shakeY: 0 }, time: 0, options: defaultOptions(), label: () => '' });

  it('leaves dust where a pile was taken away, for a while', () => {
    const w = makeWorld();
    const pile = w.put('knifer', { mind: null, action: { kind: 'pile', step: 60, length: 240, rises: true } });
    const painter = createFighterPainter();
    painter.draw(frameOf(w), pile);
    expect(painter.remains(frameOf(w))).toHaveLength(0);
    w.state.fighters = w.state.fighters.filter((f) => f !== pile);
    expect(painter.remains(frameOf(w))).toHaveLength(1);
    w.run(60);
    expect(painter.remains(frameOf(w))).toHaveLength(0);
  });
});

describe('Emberlings’ teeth and tails', () => {
  const at = (kind: (typeof KINDS)[keyof typeof KINDS], id: string, step: number) => endsOf(kind, rigs.get(kind.id).pose(lookAt(kind.id, inAttack(fighters.get(kind.id).attacks.find((a) => a.id === id)!, step))));
  const boxOf = (def: string, id: string) => fighters.get(def).attacks.find((a) => a.id === id)!.spans[0];

  it('has its teeth in the box as it bites', () => {
    const { from, box } = boxOf('emberling', 'emberling.bite');
    const [x, y] = at(KINDS.emberling, 'emberling.bite', from).snout;
    expect(x).toBeGreaterThan(box.x1 - 5);
    expect(x).toBeLessThan(box.x1 + 10);
    expect(y > box.y0 && y < box.y1).toBe(true);
  });

  it('has its tail in the box as it comes round', () => {
    const { from, box } = boxOf('emberling-brute', 'emberling-brute.tail');
    const [x, y] = at(KINDS.brute, 'emberling-brute.tail', from).tail;
    expect(x).toBeGreaterThan(box.x1 - 8);
    expect(x).toBeLessThan(box.x1 + 16);
    expect(y > box.y0 && y < box.y1).toBe(true);
  });

  it('throws its gob out of its mouth', () => {
    const { makes: [gob] = [] } = fighters.get('emberling').attacks.find((a) => a.id === 'emberling.spit')!;
    const [x, y] = at(KINDS.emberling, 'emberling.spit', gob.at).snout;
    expect(Math.hypot(x - gob.x, y - ('y' in gob ? gob.y : 0))).toBeLessThan(9);
  });
});

describe('those of the Thornwood', () => {
  const poseAt = (id: string, step: number) => rigs.get(id.split('.')[0]).pose(lookAt(id.split('.')[0], inAttack(attacks.get(id), step)));

  it('a Stumpback has a fist in the box as it hits', () => {
    const { build: his } = rigs.get('stumpback');
    for (const id of ['stumpback.slam', 'stumpback.round']) {
      const { from, box } = attacks.get(id).spans[0];
      const [x, y] = solve(his, poseAt(id, from)).nearArm.end;
      // Its knuckles go on from there.
      expect(x + 8, id).toBeGreaterThan(box.x1 * 0.6);
      expect(x, id).toBeLessThan(box.x1);
      expect(y + 6, id).toBeGreaterThan(box.y0);
      expect(y, id).toBeLessThan(box.y1);
    }
  });

  it('a Briar has its thorn where that flies from', () => {
    const { at, x, y } = attacks.get('briar.throw').makes![0] as { at: number; x: number; y: number };
    const [tx, ty] = briarTip(poseAt('briar.throw', at));
    expect(tx).toBeGreaterThan(x);
    expect(Math.abs(ty - y)).toBeLessThan(12);
  });

  it('a Stumpback that hides is a stump and nothing more, and has fallen when it is said to land', () => {
    const stump = createPlate();
    stump.begin(1);
    stump.floor(0);
    paintStump(stump, [0, 0], 0);
    const hides = createPlate();
    const look = lookAt('stumpback', { kind: 'enter', from: 'hidden', step: 0, length: 74 });
    hides.begin(1);
    rigs.get('stumpback').paint(hides, rigs.get('stumpback').pose(look), look);
    const falls = createPlate();
    const { steps, lands } = fighters.get('stumpback').falls!;
    const down = lookAt('stumpback', { kind: 'dead', step: lands[0], length: steps });
    falls.begin(1);
    rigs.get('stumpback').paint(falls, rigs.get('stumpback').pose(down), down);
    let high = 0;
    for (let x = -60; x < 60; x++) for (let y = 0; y < 70; y++) {
      expect(hides.solidAt(x, y), `${x}, ${y}`).toBe(stump.solidAt(x, y));
      if (falls.solidAt(x, y) && x < -30) high = Math.max(high, y);
    }
    expect(high).toBeGreaterThan(4);
    expect(high).toBeLessThan(40);
  });
});
