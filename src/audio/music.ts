// The music, a bar at a time. The road's is slow and nearly empty, so that every blow has room. The boss's is not.
import { stages } from '../data/stages';
import type { Phase } from '../core/types';
import type { SimState } from '../sim/types';
import { pitch, tune, type Note } from './notes';

export interface Bar {
  notes: Note[];
  seconds: number;
}
export interface Track {
  id: string;
  /** `bar` counts from 0. `step` is how far the boss's fight has gone: 1, then 2. */
  write(bar: number, step: number, luck: () => number): Bar;
}

/** One bar of a line in which bars are parted by `|`. */
const barOf = (line: readonly string[], bar: number) => tune(line[bar % line.length].trim());
const bars = (text: string) => text.split('|');

const drone = (name: string, length: number, level: number): Note => ({ voice: 'horn', at: 0, length, level, hz: pitch(name), attack: length * 0.35, held: length * 0.35, filter: { type: 'lowpass', hz: 420 }, wet: 0.4 });
/** A string plucked, low on the neck. */
const pluck = (hz: number, at: number, level: number, length = 1.6): Note[] => [
  { voice: 'triangle', at, length, level, hz, wet: 0.35 },
  { voice: 'sawtooth', at, length: length * 0.4, level: level * 0.3, hz, filter: { type: 'lowpass', hz: hz * 7, to: hz * 1.5 }, wet: 0.3 },
];
const skin = (at: number, level: number, hz = 88): Note[] => [
  { voice: 'sine', at, length: 0.36, level, hz: hz * 1.5, to: hz * 0.55, wet: 0.2 },
  { voice: 'noise', at, length: 0.07, level: level * 0.45, filter: { type: 'bandpass', hz: hz * 7, q: 0.8 }, wet: 0.15 },
];

// ---- The Cinder Road. Dorian on D: sad, with one bright note in it.

const ROAD_BEAT = 1.02;
const ROAD_TUNE = bars('D3:2 F3:1 E3:1 | G3:3 F3:1 | E3:1.5 C3:0.5 D3:2 | -:4 | D3:2 F3:1 G3:1 | A3:3 C4:1 | B3:1.5 G3:0.5 A3:2 | -:4');
const ROAD_CHORDS = ['D3 A3 F3', 'D3 G3 B3', 'C3 G3 E3', 'D3 A3 E3', 'D3 A3 F3', 'F3 A3 C4', 'G3 D3 B3', 'A2 E3 A3'];

const cinderRoad: Track = {
  id: 'cinder-road',
  write(bar, _, luck) {
    const [long, at] = [ROAD_BEAT * 4, bar % 24];
    const notes: Note[] = [];
    if (bar % 2 === 0) notes.push(drone('D2', long * 2.1, 0.22), drone('A2', long * 2.1, 0.12));
    const chord = ROAD_CHORDS[bar % 8].split(' ').map(pitch);
    // A few notes of the chord, never all of them, and never quite the same.
    [0, 1, 2.5, 3].forEach((beat, i) => {
      if (i === 0 || luck() < 0.5) notes.push(...pluck(chord[i % chord.length], beat * ROAD_BEAT, 0.17 - 0.02 * i));
    });
    if (bar % 4 === 0) notes.push(...skin(0, 0.3, 62), ...skin(ROAD_BEAT * 0.5, 0.16, 62));
    // The tune comes and goes: a horn far off, then voices, then nobody.
    if (at >= 4 && at < 12) for (const n of barOf(ROAD_TUNE, at - 4)) notes.push({ voice: 'horn', at: n.at * ROAD_BEAT, length: n.beats * ROAD_BEAT + 0.3, level: 0.17, hz: n.hz, attack: 0.14, held: 0.4, wet: 0.7 });
    if (at >= 14 && at < 22 && bar % 2 === 0) for (const hz of chord) notes.push({ voice: 'choir', at: 0, length: long * 1.9, level: 0.055, hz, attack: 1.6, held: 2, wet: 0.8 });
    return { notes, seconds: long };
  },
};

// ---- Whoever stands at the end of a road. Phrygian: the half step over D is the toll that has to be paid.

const BOSS_TUNE = bars('D3:3 Eb3:1 | F3:1.5 Eb3:0.5 D3:2 | A3:3 G3:1 | F3:1 Eb3:1 D3:2 | D4:3 C4:1 | Bb3:1.5 A3:0.5 G3:2 | F3:1.5 G3:0.5 Eb3:2 | D3:4');
const BOSS_ROOTS = ['D2', 'D2', 'F2', 'Eb2', 'G2', 'G2', 'Eb2', 'D2'];
/** So loud is the whole of it: a fight has to be heard over it. */
const UNDER = 0.78;
/** By eighths: a great drum, a small one. */
const DRUMS = [['X..x..X.', 'X..x.xx.'], ['X.xxX.x.', 'X.xxXxxx']];

const boss: Track = {
  id: 'boss',
  write(bar, step, luck) {
    const hard = step >= 2;
    const beat = 60 / (hard ? 154 : 132);
    // A whole tone up, and everything with it.
    const key = hard ? 2 ** (2 / 12) : 1;
    const half = beat / 2;
    const notes: Note[] = [];
    [...DRUMS[hard ? 1 : 0][bar % 2]].forEach((hit, i) => {
      if (hit !== '.') notes.push(...skin(i * half, hit === 'X' ? 0.62 : 0.32, hit === 'X' ? 66 : 128));
      else if (hard) notes.push({ voice: 'noise', at: i * half, length: 0.04, level: 0.1, filter: { type: 'highpass', hz: 5000 } });
    });
    const root = pitch(BOSS_ROOTS[bar % 8]) * key;
    // Low strings that never stop.
    [1, 1, 1.0595, 1, 1.5, 1, 1.0595, 1].forEach((times, i) =>
      notes.push({ voice: 'sawtooth', at: i * half, length: half * 0.9, level: i % 4 ? 0.15 : 0.21, hz: root * times, filter: { type: 'lowpass', hz: hard ? 1300 : 900, to: 300 }, wet: 0.12 }));
    const line = bar % 16;
    if (line >= 2 || hard) for (const n of barOf(BOSS_TUNE, bar)) {
      const horn = { voice: 'horn' as const, at: n.at * beat, length: n.beats * beat + 0.08, attack: 0.04, held: 0.12, wet: 0.35 };
      notes.push({ ...horn, level: 0.27, hz: n.hz * key });
      if (hard) notes.push({ ...horn, level: 0.16, hz: n.hz * key * 1.5 }, { ...horn, level: 0.12, hz: n.hz * key * 2 });
      else if (line >= 8) notes.push({ ...horn, level: 0.16, hz: (n.hz * key) / 2 });
    }
    if (hard ? bar % 2 === 0 : line >= 12 && bar % 2 === 0) for (const times of [2, 3, 4]) notes.push({ voice: 'choir', at: 0, length: beat * (hard ? 3 : 7.5), level: 0.1, hz: root * times, attack: 0.05, held: beat * 1.5, wet: 0.6 });
    if (bar % 8 === 7) for (let i = 0; i < 6; i++) notes.push(...skin(beat * 2 + i * (beat / 3), 0.24 + i * 0.05 + luck() * 0.03, 150 - i * 12));
    return { notes: notes.map((n) => ({ ...n, level: n.level * UNDER })), seconds: beat * 4 };
  },
};

// ---- The menus. Embers after a fire.

const MENU_CHORDS = ['D3 A3 E4', 'C3 G3 D4', 'Bb2 F3 C4', 'A2 E3 A3'];
const MENU_BELLS = ['A4', 'E5', 'D5', 'G4', 'F4', 'C5'];
const menu: Track = {
  id: 'menu',
  write(bar, _, luck) {
    const long = 5.6;
    const notes: Note[] = MENU_CHORDS[bar % 4].split(' ').map((name) => ({ voice: 'choir', at: 0, length: long * 1.25, level: 0.075, hz: pitch(name), attack: 2, held: 2.4, wet: 0.8 }));
    notes.push(drone('D2', long * 1.1, 0.12));
    for (const at of [0.8, 2.9]) if (luck() < 0.6) {
      const hz = pitch(MENU_BELLS[Math.floor(luck() * MENU_BELLS.length)]);
      notes.push({ voice: 'sine', at, length: 2.6, level: 0.09, hz, wet: 0.7 }, { voice: 'sine', at, length: 1.3, level: 0.035, hz: hz * 2.41, wet: 0.7 });
    }
    return { notes, seconds: long };
  },
};

// ---- A stage whose music is not written yet: wind, and a low string now and then.

const quiet: Track = {
  id: 'quiet',
  write(bar, _, luck) {
    const long = 5;
    const notes: Note[] = [
      { voice: 'noise', at: 0, length: long * 1.2, level: 0.05, attack: 2, held: 1.6, filter: { type: 'bandpass', hz: 320, to: 460, q: 1.4 }, wet: 0.5 },
      drone(bar % 2 ? 'C2' : 'D2', long * 1.2, 0.16),
    ];
    if (luck() < 0.5) notes.push(...pluck(pitch(bar % 2 ? 'G2' : 'A2'), 1.5, 0.12));
    return { notes, seconds: long };
  },
};

export const TRACKS: Readonly<Record<string, Track>> = { 'cinder-road': cinderRoad, boss, menu, quiet };

/** By the id a stage or an encounter gives. */
const trackOf = (id: string, otherwise: Track): Track | null => (id === 'none' ? null : (TRACKS[id] ?? otherwise));

export interface Wanted {
  track: Track | null;
  /** 1 is as it is, and less is under a pause. */
  level: number;
}

/** What ought to be playing. `bossFell` is whether the boss of this encounter has fallen. */
export function wantedMusic(phase: Phase, state: SimState | null, bossFell: boolean): Wanted {
  if (!state || phase === 'results' || phase === 'gift') return { track: TRACKS.menu, level: 1 };
  if (phase === 'fallen') return { track: null, level: 1 };
  const stage = stages.get(state.stage.id);
  const level = phase === 'stage' ? 1 : 0.35;
  const here = stage.encounters.find((e) => e.id === state.stage.encounter?.id);
  if (here?.boss && !bossFell) return { track: trackOf(here.music ?? 'boss', boss), level };
  // Quiet once the boss has fallen: the last word has been said.
  const over = stage.encounters.some((e) => e.boss && state.stage.cleared.includes(e.id));
  if (bossFell || over) return { track: null, level };
  return { track: trackOf(stage.music, quiet), level };
}
