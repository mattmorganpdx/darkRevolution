import { describe, expect, it } from 'vitest';
import { patches } from '../data/patches';
import { ROAD } from '../data/tuning';
import { stages } from '../data/stages';
import { worldOf } from './create';
import { layPatch, livesNow, sizeNow } from './patches';
import { makeWorld, type TestWorld } from './test-kit';

const lay = (w: TestWorld, id: string, ahead = 0, beside = 0) => layPatch(worldOf(w.state, w.events), id, { x: w.elf().x + ahead, z: w.elf().z + beside });

describe('ground that harms', () => {
  it('warns first, and does no harm until it is live', () => {
    const w = makeWorld();
    const { warns } = patches.get('skyfire');
    lay(w, 'skyfire');
    w.run(warns);
    expect(w.count('hit')).toBe(0);
    w.run(1);
    expect(w.all('patchLit')).toHaveLength(1);
    expect(w.all('hit')).toMatchObject([{ who: null, whom: w.elf().id, attack: 'skyfire', kind: 'fire', knocksDown: true }]);
    w.run(100);
    expect(w.count('hit')).toBe(1);
    expect(w.state.patches).toEqual([]);
  });

  it('warns for longer on Squire', () => {
    const [knight, squire] = ['knight', 'squire'].map((difficulty) => lay(makeWorld({ difficulty }), 'skyfire').warns);
    expect(squire).toBeGreaterThan(knight * 1.2);
  });

  it('burns whoever stays in it, every so often, and never interrupts them', () => {
    const w = makeWorld();
    const { warns, lives, every, harm } = patches.get('embers');
    lay(w, 'embers');
    const before = w.elf().health;
    w.run(warns + lives + 5);
    expect(before - w.elf().health).toBe(harm * Math.ceil(lives / every!));
    expect(w.elf().action.kind).toBe('idle');
    expect(w.count('staggered')).toBe(0);
  });

  it('harms whom it says: players, or anybody', () => {
    for (const [id, both] of [['embers', false], ['skyfire', true]] as const) {
      const w = makeWorld();
      const foe = w.put('blade', { ahead: 80, mind: null });
      lay(w, id, 80);
      w.run(120);
      expect(w.all('hit').some((h) => h.whom === foe.id)).toBe(both);
    }
  });

  it('goes out as a ring, over those near first, and is rolled through', () => {
    const w = makeWorld();
    const ring = lay(w, 'shock', 90);
    w.run(10);
    expect(sizeNow(ring)).toMatchObject({ is: 'ring' });
    const { radius } = sizeNow(ring) as { radius: number };
    expect(radius).toBeGreaterThan(patches.get('shock').shape.is === 'ring' ? 30 : 0);
    expect(w.count('hit')).toBe(0);
    expect(w.until('hit').knocksDown).toBe(true);

    const r = makeWorld();
    const next = lay(r, 'shock', 90);
    while ((sizeNow(next) as { radius: number }).radius < 72) r.run(1);
    r.press({ roll: true, moveX: 1 }).run(80);
    expect(r.count('hit')).toBe(0);
  });

  it('walks along the road', () => {
    const w = makeWorld();
    const wall = layPatch(worldOf(w.state, w.events), 'crawl', { x: w.elf().x - 120, z: ROAD.depth / 2, dir: 1 });
    const { x } = wall;
    w.run(patches.get('crawl').warns);
    expect(wall.x).toBe(x);
    const hit = w.until('hit');
    expect(hit).toMatchObject({ dir: 1, attack: 'crawl' });
    expect(wall.x).toBeGreaterThan(x + 80);
    expect(livesNow(wall)).toBe(true);
  });

  it('is laid by the road itself, again and again, only in sight', () => {
    const w = makeWorld({ stage: 'inside-the-mountain' });
    w.run(500);
    expect(w.count('patchLaid')).toBe(0);
    const [first] = stages.get('inside-the-mountain').hazards!;
    w.state.stage.scroll = first.x! - 200;
    Object.assign(w.elf(), { x: first.x! - 150, health: 1e6 });
    w.events.length = 0;
    w.run(first.every * 2 + 5);
    expect(w.all('patchLaid').filter((e) => e.at.x === first.x)).toHaveLength(2);
  });

  it('goes with the boss who laid it', () => {
    const w = makeWorld();
    w.put('varn', { ahead: 30, health: 1, phase: 2, mind: null });
    lay(w, 'crawl', -150);
    w.press({ light: true }).until('died');
    expect(w.state.patches).toEqual([]);
  });
});
