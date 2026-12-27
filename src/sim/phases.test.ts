// No phase of a boss is ever skipped, however hard he is hit and by however many.
import { describe, expect, it } from 'vitest';
import { BOSS } from '../data/crowd';
import { fighters } from '../data/fighters';
import { takeHarm } from './hits';
import { leastHealth } from './fighter';
import { makeWorld } from './test-kit';
import { worldOf } from './create';
import type { Fighter } from './types';

const bosses = fighters.all.filter((f) => f.boss && f.phases);
const smite = (w: ReturnType<typeof makeWorld>, f: Fighter, harm: number) =>
  takeHarm(worldOf(w.state, w.events), { by: w.elf(), whom: f, dir: 1, def: { id: 'sword.light1', harm, kind: 'cut', poiseHarm: 0, knockback: 0, knocksDown: false, hold: 0 } }, harm);

describe.each(bosses.map((b) => [b.id, b] as const))('%s', (id, def) => {
  const last = def.phases!.length;
  // The Marrow King's first ends by his reins, and not by his health.
  const phase = def.seated ? 2 : 1;
  const { below } = def.phases![phase - 1];

  it('cannot be felled before his last phase', () => {
    const w = makeWorld({ players: 2 });
    const f = w.put(id, { ahead: 60, mind: null, phase, warded: false });
    expect(smite(w, f, 1e6)).toBe(false);
    expect(f.health).toBe(Math.ceil(f.maxHealth * below * BOSS.holds));
    expect(w.until('bossPhase')).toMatchObject({ who: f.id, phase: phase + 1 });
    expect(phase).toBe(last);
    expect(leastHealth(f)).toBe(0);
    expect(smite(w, f, 1e6)).toBe(true);
    expect(w.count('died')).toBe(1);
  });

  it('gets up at once from where he was brought so low', () => {
    const w = makeWorld();
    const f = w.put(id, { ahead: 60, mind: null, phase, warded: false, action: id === 'skarn' ? { kind: 'stoop', step: 100, length: 500 } : { kind: 'stagger', step: 0, length: 400 } });
    w.run(20);
    expect(w.count('roarStarted')).toBe(0);
    smite(w, f, 1e6);
    w.until('roarStarted', 60);
  });
});
