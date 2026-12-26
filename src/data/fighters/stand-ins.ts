// Bosses who are named by a stage and not made yet. Each goes as soon as a real one with its id is in `index.ts`, so a
// stage and its boss can be finished in either order. PLACEHOLDER: all three.
import type { AttackDef, FighterDef } from '../types';

const blow = (id: string): AttackDef => ({
  id: `${id}.blow`,
  steps: 100, windup: 50,
  spans: [{ from: 50, to: 56, box: { x0: 0, x1: 70, y0: 0, y1: 80, z: 12 } }],
  harm: 20, kind: 'cut', poiseHarm: 30, knockback: 40, knocksDown: true, hold: 7,
  through: true, stamina: 0,
  moves: [{ from: 42, to: 50, speed: 1.5 }],
  cancelFrom: 100,
  pose: `${id}.blow`,
});

const boss = (id: string, name: string, more: Partial<FighterDef> = {}): FighterDef => ({
  id, name,
  health: 700,
  speed: { along: 0.9, across: 0.7 },
  poise: 120, poiseReturns: 900, staggers: 150, staggerTakes: 1.5, steady: true,
  size: { width: 36, height: 90, depth: 14 },
  takes: {},
  attacks: [blow(id)],
  weapons: [],
  mind: 'plain',
  waits: { ring: 60, rest: 60 },
  rig: 'stand-in',
  boss: true,
  sparks: 100,
  ...more,
});

const foot = { size: { width: 46, height: 40, depth: 22 }, y: 0, health: 160, brings: { part: 'head', steps: 300 } };

export const standIns: readonly FighterDef[] = [
  // Throws, too: the worked example of an attack that makes something.
  boss('varn', 'Varn the Barrow Rider', {
    attacks: [blow('varn'), { ...blow('varn'), id: 'varn.throw', pose: 'varn.throw', spans: [], moves: [], makes: [{ at: 50, missile: 'gob', x: 24, y: 60, aims: 'target' }] }],
  }),
  // Made of parts, and larger than the screen: work a foot, and the head comes down, where his health is.
  boss('skarn', 'Skarn, the Walking Mountain', {
    speed: { along: 0, across: 0 },
    size: { width: 60, height: 400, depth: 20 },
    bodiless: true,
    parts: [
      { ...foot, id: 'near-foot', x: 50, z: -14 },
      { ...foot, id: 'far-foot', x: -50, z: 16 },
      { id: 'head', x: 90, y: 0, z: 0, size: { width: 90, height: 70, depth: 40 }, away: true },
    ],
    bars: { poise: ['near-foot', 'far-foot'] },
    attacks: [{
      ...blow('skarn'), kind: 'crush', moves: [],
      spans: [{ from: 50, to: 55, part: 'near-foot', box: { x0: -30, x1: 30, y0: 0, y1: 30, z: 16 } }],
      makes: [{ at: 50, patch: 'shock', x: 50, z: -14 }],
    }],
    waits: { ring: 60, rest: 120 },
    rig: 'stand-in-giant',
    epitaph: null,
  }),
  boss('marrow-king', 'The Marrow King', { epitaph: 'THE CROWN IS BROKEN' }),
];
