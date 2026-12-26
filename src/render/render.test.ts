import { describe, expect, it } from 'vitest';
import { KEYS, keyName } from '../core/bindings';
import { fighters } from '../data/fighters';
import { makeWorld } from '../sim/test-kit';
import type { Action } from '../sim/types';
import { canDraw, measureText, wrapText } from './font';
import { fillPolygon } from './pixels';
import { rigs } from './rig';
import { placeJoints } from './rig/figure';
import type { Ctx } from './types';
import { fitScreen } from './view';

describe('the picture on the screen', () => {
  it('is as many whole steps larger as fit, and centred', () => {
    expect(fitScreen(1920, 1080, 1)).toEqual({ left: 0, top: 0, width: 1920, height: 1080 });
    expect(fitScreen(1366, 700, 1)).toEqual({ left: 203, top: 80, width: 960, height: 540 });
  });

  it('counts the pixels of the screen, not of the page', () => {
    const { width } = fitScreen(1280, 720, 1.5);
    expect((width * 1.5) / 480).toBe(4);
  });

  it('is made smaller only when it must be', () => expect(fitScreen(240, 400, 1).width).toBe(240));
});

describe('the font', () => {
  it('has every key a prompt may name', () => {
    for (const code of Object.values(KEYS).flatMap((t) => Object.values(t).flat())) expect(canDraw(keyName(code))).toBe(true);
    expect(canDraw('ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 .,!?\'":;-+/()%×←→↑↓')).toBe(true);
  });

  it('measures what it draws', () => {
    expect(measureText('AB')).toEqual({ width: 11, height: 7 });
    expect(measureText('AB', { scale: 3 })).toEqual({ width: 33, height: 21 });
    expect(measureText('').width).toBe(0);
  });

  it('breaks lines at words', () => {
    const lines = wrapText('the road goes on and on', 60);
    expect(lines.join(' ')).toBe('the road goes on and on');
    for (const line of lines) expect(measureText(line).width).toBeLessThanOrEqual(60);
  });
});

it('fills a polygon with whole pixels', () => {
  const rows: number[][] = [];
  const ctx = { fillStyle: '', fillRect: (...r: number[]) => rows.push(r) } as unknown as Ctx;
  fillPolygon(ctx, [[1, 1], [4, 1], [4, 3], [1, 3]], '#fff');
  expect(rows).toEqual([[1, 1, 3, 1], [1, 2, 3, 1]]);
});

describe.each(rigs.all.map((r) => [r.id, r] as const))('the rig %s', (id, rig) => {
  const actions: Action[] = [
    { kind: 'idle', step: 3 },
    { kind: 'move', step: 9 },
    { kind: 'roll', step: 2, length: 20, dirX: 1, dirZ: 0 },
    { kind: 'guard', step: 1 },
    ...(['hurt', 'stagger', 'down', 'rise', 'dead', 'drink'] as const).map((kind) => ({ kind, step: 4, length: 20 })),
    { kind: 'pile', step: 4, length: 20, rises: true },
    { kind: 'enter', step: 4, length: 20, from: 'ground' },
    { kind: 'cast', step: 4, length: 20, power: 'dawnburst' },
  ];

  it('has a figure for everything a fighter can be doing', () => {
    const def = fighters.all.find((f) => f.rig === id)!;
    const f = makeWorld().put(def.id);
    const attacks = def.attacks.flatMap((a): Action[] => [0, a.windup, a.steps - 1].map((step) => ({ kind: 'attack', attack: a.id, by: 'own', link: 0, windup: a.windup, struck: [], step })));
    for (const action of [...actions, ...attacks]) {
      f.action = action;
      const figure = rig.look(f, def, { time: 10, colour: null, lessFlashing: false });
      const joints = placeJoints(figure);
      for (const part of figure.rig.parts) expect(joints.has(part.joint)).toBe(true);
      for (const { x, y } of joints.values()) expect(Number.isFinite(x + y)).toBe(true);
    }
  });
});
