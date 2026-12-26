import { describe, expect, it, vi } from 'vitest';
import type { Phase } from '../core/types';
import { attacks } from '../data/attacks';
import { sizeOf } from '../data/blows';
import { FIRST_STAGE, stages } from '../data/stages';
import { makeWorld } from '../sim/test-kit';
import { CUES, SIGHTS } from './cues';
import { TRACKS, wantedMusic } from './music';
import { lengthOf, pitch, tune, type Sound } from './notes';
import { PHRASES } from './phrases';
import { eventsOfAll, samples, soundOf } from './samples';
import { impact, swish, warning } from './strikes';

const luck = () => 0.5;
const good = ({ notes }: Pick<Sound, 'notes'>) => {
  expect(notes.length).toBeGreaterThan(0);
  for (const n of notes) {
    expect(n.at).toBeGreaterThanOrEqual(0);
    expect(n.length).toBeGreaterThan(0);
    expect(n.level).toBeGreaterThan(0);
    expect(n.level).toBeLessThan(1.6);
    for (const hz of [n.hz, n.to, n.filter?.hz, n.filter?.to]) if (hz !== undefined) expect(hz > 15 && hz < 20_000, `${hz} Hz`).toBe(true);
    if (n.voice !== 'noise') expect(n.hz).toBeDefined();
  }
};
const energy = ({ notes }: Sound) => notes.reduce((sum, n) => sum + n.level * n.length, 0);
/** The middle of what is heard, in Hz. */
const colour = ({ notes }: Sound) => {
  const hz = (n: Sound['notes'][number]) => (n.hz ? Math.sqrt(n.hz * (n.to ?? n.hz)) : Math.sqrt(n.filter!.hz * (n.filter!.to ?? n.filter!.hz)));
  return Math.exp(notes.reduce((sum, n) => sum + Math.log(hz(n)) * n.level * n.length, 0) / energy({ notes }));
};

describe('notes', () => {
  it('are written by name', () => {
    expect(pitch('A4')).toBe(440);
    expect(pitch('Bb2')).toBeCloseTo(116.54, 1);
    expect(() => pitch('H2')).toThrow();
    expect(tune('A4:2 -:1 A3').map(({ at, beats }) => [at, beats])).toEqual([[0, 2], [3, 1]]);
  });
});

describe('what is heard', () => {
  /** Silent on purpose. Anything else has to make a sound. */
  const SILENT = ['screenUnlocked', 'phaseChanged'];

  it('has a sound for every event but those meant to be silent', () => {
    const w = makeWorld();
    const ids = { elf: w.elf().id, bone: w.put('blade').id, wood: w.put('dummy').id, boss: w.put('grusk').id };
    for (const event of Object.values(eventsOfAll(ids))) {
      const sound = soundOf(event, { luck, state: w.state });
      if (SILENT.includes(event.type)) expect(sound, event.type).toBeNull();
      else expect(sound?.notes.length, event.type).toBeGreaterThan(0);
    }
    expect(Object.keys(CUES).filter((type) => CUES[type as keyof typeof CUES] === null).sort()).toEqual([...SILENT].sort());
    expect(Object.values(SIGHTS)).not.toContain(null);
  });

  it('is made of notes that can be played', () => {
    for (const { name, sound } of samples()) {
      good(sound);
      expect(lengthOf(sound), name).toBeLessThan(sound.phrase ? 10 : 4);
    }
    for (const phrase of Object.values(PHRASES)) good(phrase);
  });

  it('tells the three weapons apart: thin and quick, low, long', () => {
    const [sword, twinhead, spear] = ['sword', 'twinhead', 'spear'].map((id) => swish(id, 0.3, luck));
    expect(lengthOf(sword)).toBeLessThan(lengthOf(spear) / 2);
    expect(colour(twinhead)).toBeLessThan(colour(spear) / 2);
    expect(colour(spear)).toBeLessThan(colour(sword) / 1.5);
  });

  it('makes a heavier blow heavier, and the right kind brighter', () => {
    const hit = (hold: number, fit: 'right' | 'plain' | 'wrong') => impact({ kind: 'crush', on: 'bone', fit, hold, luck });
    expect(energy(hit(10, 'plain'))).toBeGreaterThan(energy(hit(2, 'plain')) * 1.4);
    expect(energy(hit(2, 'wrong'))).toBeLessThan(energy(hit(2, 'plain')));
    expect(hit(10, 'right').notes.some((n) => n.voice === 'sine' && n.hz! > 4000)).toBe(true);
    expect(hit(10, 'plain').notes.some((n) => n.voice === 'sine' && n.hz! > 4000)).toBe(false);
  });

  it('warns of a larger attack lower and louder, for as long as it takes to come', () => {
    const [small, large] = ['knifer.cuts', 'grusk.chop'].map((id) => warning(sizeOf(attacks.get(id)), attacks.get(id).windup / 60, 1));
    expect(large.notes[0].hz!).toBeLessThan(small.notes[0].hz! / 2);
    expect(large.notes[0].level).toBeGreaterThan(small.notes[0].level);
    expect(lengthOf(small)).toBeCloseTo(attacks.get('knifer.cuts').windup / 60);
  });

  it('gives no warning of what the elf does', () => {
    expect(CUES.attackStarted!({ type: 'attackStarted', who: 1, def: 'elf', attack: 'sword.light1', weapon: 'sword', windup: 6, at: { x: 0, y: 0, z: 0 } }, { luck, state: null })).toBeNull();
  });
});

describe('the music', () => {
  it('can be played, every bar of every track', () => {
    for (const track of Object.values(TRACKS)) for (const step of [1, 2, 3]) for (let bar = 0; bar < 24; bar++) {
      const { notes, seconds } = track.write(bar, step, luck);
      good({ notes });
      expect(seconds).toBeGreaterThan(1);
    }
  });

  it('is slow on the road and fast for the boss, and faster and fuller in his second phase', () => {
    const { boss, 'cinder-road': road } = TRACKS;
    const [first, second] = [1, 2].map((step) => boss.write(8, step, luck));
    expect(first.seconds).toBeLessThan(road.write(8, 1, luck).seconds / 2);
    expect(second.seconds).toBeLessThan(first.seconds);
    expect(second.notes.length).toBeGreaterThan(first.notes.length);
  });

  it('has a track for every stage the game offers, and a quiet one for a stage whose own is not written', () => {
    for (const { music, unfinished } of stages.all) if (music !== 'none' && !unfinished) expect(TRACKS[music], music).toBeDefined();
    const { state } = makeWorld();
    expect(wantedMusic('stage', state, false).track).toBeNull();
    state.stage.id = 'lost';
    const { get } = stages;
    const lost = vi.spyOn(stages, 'get').mockImplementation((id) => (id === 'lost' ? { ...get('yard'), music: 'unwritten' } : get(id)));
    expect(wantedMusic('stage', state, false).track).toBe(TRACKS.quiet);
    lost.mockRestore();
  });

  it('follows where the game is', () => {
    const { state } = makeWorld({ stage: FIRST_STAGE });
    const last = stages.get(FIRST_STAGE).encounters.find((e) => e.boss)!;
    const now = (phase: Phase, fell = false) => wantedMusic(phase, state, fell).track?.id ?? null;
    expect(wantedMusic('title', null, false).track?.id).toBe('menu');
    expect(now('stage')).toBe('cinder-road');
    expect(now('fallen')).toBeNull();
    expect(wantedMusic('paused', state, false).level).toBeLessThan(0.5);
    state.stage.encounter = { id: last.id, wave: 0, step: 0, knit: 0, come: 0 };
    expect(now('stage')).toBe('boss');
    expect(now('stage', true)).toBeNull();
    state.stage.encounter = null;
    state.stage.cleared = [last.id];
    expect(now('stage')).toBeNull();
    expect(now('results')).toBe('menu');
  });
});
