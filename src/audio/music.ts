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

// ---- The Barrow Moor. Three slow beats and wind. Aeolian on D: nothing bright in it, and room after every phrase.

const MOOR_BEAT = 1.12;
const MOOR_TUNE = bars('A4:2 G4:1 | F4:1.5 E4:0.5 D4:1 | E4:3 | -:3 | D4:1 F4:1 A4:1 | C5:2 A4:1 | G4:1.5 F4:0.5 E4:1 | D4:3');
const MOOR_CHORDS = ['D3 A3 F4', 'Bb2 F3 D4', 'C3 G3 E4', 'A2 E3 C4', 'D3 A3 F4', 'F2 C3 A3', 'G2 D3 Bb3', 'D3 A3 D4'];

const barrowMoor: Track = {
  id: 'barrow-moor',
  write(bar, _, luck) {
    const [long, at] = [MOOR_BEAT * 3, bar % 28];
    const notes: Note[] = [];
    if (bar % 2 === 0) {
      notes.push(drone(bar % 8 < 6 ? 'D2' : 'C2', long * 2.1, 0.2));
      // The wind goes over the grass, and never twice alike.
      const hz = 260 + luck() * 200;
      notes.push({ voice: 'noise', at: luck(), length: long * 1.7, level: 0.05, attack: long * 0.8, held: long * 0.3, filter: { type: 'bandpass', hz, to: hz * 1.6, q: 1.6 }, wet: 0.6 });
    }
    const chord = MOOR_CHORDS[bar % 8].split(' ').map(pitch);
    // Up the strings, one to a beat, and some left out.
    chord.forEach((hz, i) => {
      if (i === 0 || luck() < 0.6) notes.push(...pluck(hz, i * MOOR_BEAT + (i ? luck() * 0.04 : 0), 0.15 - 0.025 * i, 2.2));
    });
    // Something under the ground, twice and then not again for a while.
    if (bar % 4 === 0) notes.push(...skin(0, 0.24, 50), ...skin(MOOR_BEAT * 0.42, 0.13, 50));
    // A pipe, hollow, then low voices, then only the wind.
    if (at >= 4 && at < 12) for (const n of barOf(MOOR_TUNE, at - 4)) {
      const pipe = { at: n.at * MOOR_BEAT, length: n.beats * MOOR_BEAT + 0.35, attack: 0.12, held: 0.35, wet: 0.75 };
      notes.push({ voice: 'triangle', ...pipe, level: 0.1, hz: n.hz * 0.99, to: n.hz }, { voice: 'noise', ...pipe, level: 0.02, filter: { type: 'bandpass', hz: n.hz * 2, q: 6 } });
    }
    if (at >= 15 && at < 23) for (const n of barOf(MOOR_TUNE, at - 15)) notes.push({ voice: 'choir', at: n.at * MOOR_BEAT, length: n.beats * MOOR_BEAT + 0.5, level: 0.07, hz: n.hz / 2, attack: 0.4, held: 0.5, wet: 0.8 });
    if (at === 13 || at === 26) for (const [times, level] of [[1, 0.1], [2.41, 0.04]]) notes.push({ voice: 'sine', at: MOOR_BEAT, length: 3.4, level, hz: pitch('D4') * times, wet: 0.8 });
    return { notes, seconds: long };
  },
};

// ---- The Thornwood. Locrian on D, in five slow beats: nothing in it comes home. Wood knocks on wood, never where the beat is,
// something small answers from the other side, and a low reed goes round and round.

const WOOD_BEAT = 0.98;
const WOOD_TUNE = bars('D4:2 Eb4:1 C4:2 | Ab3:3 Bb3:2 | F4:1.5 Eb4:0.5 D4:1 C4:2 | -:5 | G4:2 F4:1 Eb4:2 | D4:1 Eb4:1 Ab3:3 | C4:2 Bb3:1 Ab3:2 | D4:4 -:1');
const WOOD_CHORDS = ['D3 F3 Ab3', 'Bb2 D3 Ab3', 'F2 C3 Ab3', 'D3 Ab3 C4', 'G2 D3 Bb3', 'Ab2 Eb3 C4', 'Bb2 F3 Ab3', 'D3 F3 C4'];

const thornwood: Track = {
  id: 'thornwood',
  write(bar, _, luck) {
    const [long, at] = [WOOD_BEAT * 5, bar % 26];
    const notes: Note[] = [];
    if (bar % 2 === 0) {
      notes.push(drone('D2', long * 2.1, 0.19));
      // Leaves, when there is no wind.
      const hz = 1500 + luck() * 900;
      notes.push({ voice: 'noise', at: luck() * 2, length: long * 1.1, level: 0.03, attack: long * 0.5, held: long * 0.2, filter: { type: 'bandpass', hz, to: hz * 0.6, q: 0.9 }, wet: 0.6 });
    }
    const chord = WOOD_CHORDS[bar % 8].split(' ').map(pitch);
    [0, 2, 3.5].forEach((beat, i) => {
      if (i === 0 || luck() < 0.5) notes.push(...pluck(chord[i], beat * WOOD_BEAT, 0.15 - 0.02 * i, 2));
    });
    // A knock, and its answer from further off.
    if (luck() < 0.6) {
      const [when, hz] = [WOOD_BEAT * (1 + Math.floor(luck() * 3) + 0.33), 240 + luck() * 160];
      for (const [i, wet] of [0.2, 0.9].entries()) for (const more of [0, 0.17]) notes.push({ voice: 'triangle', at: when + i * 1.1 + more, length: 0.09, level: i ? 0.06 : 0.12, hz: hz * (i ? 1.5 : 1), to: hz * 0.8, wet });
    }
    if (bar % 4 === 3) notes.push(...skin(0, 0.24, 48), ...skin(WOOD_BEAT * 2.5, 0.15, 48));
    if (at >= 4 && at < 12) for (const n of barOf(WOOD_TUNE, at - 4)) notes.push(
      { voice: 'horn', at: n.at * WOOD_BEAT, length: n.beats * WOOD_BEAT + 0.3, level: 0.11, hz: n.hz, attack: 0.12, held: 0.35, filter: { type: 'lowpass', hz: 1100 }, wet: 0.65 },
      { voice: 'triangle', at: n.at * WOOD_BEAT, length: n.beats * WOOD_BEAT + 0.3, level: 0.06, hz: n.hz / 2, attack: 0.16, held: 0.35, wet: 0.65 });
    if (at >= 15 && at < 23 && bar % 2 === 0) for (const hz of chord) notes.push({ voice: 'choir', at: 0, length: long * 1.8, level: 0.05, hz, attack: 2, held: 2, wet: 0.85 });
    return { notes, seconds: long };
  },
};

// ---- Inside the Mountain. No drum: the heart is that, and it is heard for itself (`heartbeat` in `cues.ts`). Two low voices a
// half step apart that never settle, a slow tune far down, and now and then a chain that shifts in the wall.

const DEEP_BEAT = 1.3;
const DEEP_TUNE = bars('D3:3 C3:1 | Eb3:4 | D3:2 A2:2 | -:4 | F3:3 Eb3:1 | C3:4 | Eb3:1.5 D3:0.5 A2:2 | -:4');
const DEEP_CHORDS = ['D3 A3', 'Eb3 Bb3', 'D3 F3 A3', 'C3 G3', 'F3 C4', 'C3 G3 Eb4', 'Eb3 Bb3', 'D3 A3 D4'];

const insideTheMountain: Track = {
  id: 'inside-the-mountain',
  write(bar, _, luck) {
    const [long, at] = [DEEP_BEAT * 4, bar % 20];
    const notes: Note[] = [];
    if (bar % 2 === 0) notes.push(drone('D2', long * 2.1, 0.2), { ...drone('Eb2', long * 1.4, 0.07), at: long * 0.6 });
    const chord = DEEP_CHORDS[bar % 8].split(' ').map(pitch);
    if (at >= 4 && bar % 2 === 0) for (const hz of chord) notes.push({ voice: 'choir', at: 0, length: long * 1.8, level: 0.05, hz, attack: 2, held: 2.2, wet: 0.85 });
    if (at >= 8 && at < 16) for (const n of barOf(DEEP_TUNE, at - 8)) notes.push({ voice: 'horn', at: n.at * DEEP_BEAT, length: n.beats * DEEP_BEAT + 0.4, level: 0.17, hz: n.hz, attack: 0.25, held: 0.5, wet: 0.75 });
    if (luck() < 0.55) notes.push(...pluck(chord[0], DEEP_BEAT * (luck() < 0.5 ? 1 : 2.5), 0.13, 2.2));
    if (luck() < 0.4) {
      const from = luck() * long * 0.6;
      for (let i = 0; i < 4; i++) notes.push({ voice: 'sine', at: from + i * 0.11, length: 0.35, level: 0.022, hz: 1180 + luck() * 300, wet: 0.8 });
    }
    // Something very large lets out its breath.
    if (bar % 4 === 2) notes.push({ voice: 'noise', at: 0.4, length: long * 0.9, level: 0.05, attack: 2, held: 1, filter: { type: 'bandpass', hz: 210, to: 420, q: 1.1 }, wet: 0.6 });
    return { notes, seconds: long };
  },
};

// ---- The Scorched Shore. Phrygian on E, over the sea: long waves, a drum like something walking, and one thin reed.

const SCORCHED_BEAT = 0.94;
const SCORCHED_TUNE = bars('E4:2.5 F4:0.5 E4:1 | D4:2 C4:1 B3:1 | C4:1.5 D4:0.5 B3:2 | -:4 | G4:2 F4:1 E4:1 | F4:1.5 D4:0.5 E4:2 | C4:1 B3:1 A3:2 | B3:3 -:1');
const SCORCHED_ROOTS = ['E2', 'E2', 'F2', 'E2', 'A2', 'D2', 'F2', 'E2'];

const scorchedShore: Track = {
  id: 'scorched-shore',
  write(bar, _, luck) {
    const [long, at] = [SCORCHED_BEAT * 4, bar % 28];
    // A wave comes in over two bars and draws back over the next two.
    const out = bar % 4 >= 2;
    const notes: Note[] = [];
    if (bar % 2 === 0) notes.push(
      { voice: 'noise', at: 0, length: long * 2, level: out ? 0.035 : 0.075, attack: long * (out ? 0.3 : 1.1), held: long * 0.3, filter: { type: 'bandpass', hz: out ? 900 : 380, to: out ? 420 : 1100, q: 0.7 }, wet: 0.5 },
      drone(SCORCHED_ROOTS[bar % 8], long * 2.1, 0.2));
    // Two slow steps, and a long time nothing.
    if (bar % 2 === 1) notes.push(...skin(0, 0.34, 50), ...skin(SCORCHED_BEAT * 1.5, 0.22, 46));
    const root = pitch(SCORCHED_ROOTS[bar % 8]);
    [1, 1.5, 2, 1.5].forEach((times, i) => {
      if (i === 0 || luck() < 0.35) notes.push(...pluck(root * 2 * times, i * SCORCHED_BEAT, 0.13 - 0.015 * i));
    });
    // Iron somewhere, moved by the wind.
    if (luck() < 0.18) notes.push({ voice: 'sine', at: luck() * 2, length: 1.8, level: 0.03, hz: 1319, wet: 0.8 }, { voice: 'sine', at: luck() * 2, length: 1.4, level: 0.02, hz: 1319 * 2.41, wet: 0.8 });
    if (at >= 4 && at < 12) for (const n of barOf(SCORCHED_TUNE, at - 4)) notes.push(
      { voice: 'horn', at: n.at * SCORCHED_BEAT, length: n.beats * SCORCHED_BEAT + 0.2, level: 0.12, hz: n.hz, attack: 0.1, held: 0.3, wet: 0.7 },
      { voice: 'sine', at: n.at * SCORCHED_BEAT, length: n.beats * SCORCHED_BEAT + 0.2, level: 0.05, hz: n.hz * 2, attack: 0.16, held: 0.3, wet: 0.7 });
    if (at >= 16 && at < 24 && bar % 2 === 0) for (const times of [2, 3, 4]) notes.push({ voice: 'choir', at: 0, length: long * 1.9, level: 0.05, hz: root * times, attack: 1.8, held: 2, wet: 0.8 });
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

// ---- The Marrow King. A heart, chains, and a march for somebody who has been dead for a long time. On his seat it is slow;
// on the floor it walks; when the heart burns, the heart is what drives it.

const KING_TUNE = bars('D3:2 Bb2:1 A2:1 | Eb3:3 D3:1 | F3:1.5 Eb3:0.5 Bb2:2 | A2:4 | D3:1 F3:1 Ab3:2 | G3:1.5 F3:0.5 Eb3:2 | F3:1 Eb3:1 C3:1 Bb2:1 | A2:4');
const KING_ROOTS = ['D2', 'Eb2', 'Bb1', 'A1', 'D2', 'Eb2', 'C2', 'A1'];

const marrowKing: Track = {
  id: 'marrow-king',
  write(bar, step, luck) {
    const beat = 60 / ([84, 126, 156][Math.min(3, step) - 1]);
    const half = beat / 2;
    const notes: Note[] = [];
    // The heart: two beats close together, and a gap.
    const beats = step === 1 ? [0, 2] : step === 2 ? [0, 1, 2, 3] : [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
    for (const at of beats) {
      notes.push(...skin(at * beat, 0.5, 58));
      if (step < 3) notes.push(...skin(at * beat + Math.min(0.24, half), 0.3, 52));
    }
    // Chains, drawn over a wheel.
    for (const at of step === 1 ? [1, 3] : [0.5, 1.5, 2.5, 3.5]) {
      const hz = 1500 + luck() * 500;
      notes.push({ voice: 'triangle', at: at * beat, length: 0.09, level: 0.09, hz, to: hz * 0.8, wet: 0.4 }, { voice: 'noise', at: at * beat, length: 0.05, level: 0.09, filter: { type: 'bandpass', hz: 4200, q: 3 }, wet: 0.3 });
    }
    const root = pitch(KING_ROOTS[bar % 8]);
    if (step === 1) notes.push({ voice: 'horn', at: 0, length: beat * 4.2, level: 0.22, hz: root * 2, attack: beat, held: beat, filter: { type: 'lowpass', hz: 500 }, wet: 0.4 });
    else [1, 1, 1.5, 1, 1.0595, 1, 1.5, 1.4142].forEach((times, i) =>
      notes.push({ voice: 'sawtooth', at: i * half, length: half * 0.85, level: i % 4 ? 0.14 : 0.2, hz: root * times, filter: { type: 'lowpass', hz: step > 2 ? 1300 : 850, to: 280 }, wet: 0.12 }));
    // Voices that hold two notes a half step apart: what the dead have instead of a chord.
    if (bar % 2 === 0) for (const times of step > 2 ? [4, 4.238, 6] : [4, 4.238]) notes.push({ voice: 'choir', at: 0, length: beat * 7.4, level: 0.07, hz: root * times, attack: beat, held: beat * 3, wet: 0.7 });
    if (step > 1 || bar % 16 >= 4) for (const n of barOf(KING_TUNE, bar)) {
      const horn = { voice: 'horn' as const, at: n.at * beat, length: n.beats * beat + 0.08, attack: 0.05, held: 0.14, wet: 0.4 };
      notes.push({ ...horn, level: step === 1 ? 0.18 : 0.26, hz: n.hz });
      if (step > 1) notes.push({ ...horn, level: 0.15, hz: n.hz * (step > 2 ? 2 : 0.5) });
    }
    if (step > 1 && bar % 8 === 7) for (let i = 0; i < 6; i++) notes.push(...skin(beat * 2 + i * (beat / 3), 0.22 + i * 0.05, 140 - i * 14));
    return { notes: notes.map((n) => ({ ...n, level: n.level * 0.8 })), seconds: beat * 4 };
  },
};

// ---- The shore, afterwards. The tune of the Cinder Road with every note of it turned to the light.

const SHORE_TUNE = bars('D3:2 F#3:1 E3:1 | A3:3 F#3:1 | E3:1.5 D3:0.5 A3:2 | -:4 | B3:2 A3:1 F#3:1 | D4:3 A3:1 | G3:1.5 F#3:0.5 E3:2 | D3:4');
const SHORE_CHORDS = ['D3 A3 F#3', 'D3 A3 E4', 'G2 D3 B3', 'A2 E3 A3', 'G2 D3 B3', 'D3 A3 F#4', 'A2 E3 C#4', 'D3 A3 D4'];
const shore: Track = {
  id: 'shore',
  write(bar) {
    const beat = 0.86;
    const long = beat * 4;
    const chord = SHORE_CHORDS[bar % 8].split(' ').map(pitch);
    const notes: Note[] = [
      // The sea.
      { voice: 'noise', at: 0, length: long * 1.1, level: 0.06, attack: long * 0.45, filter: { type: 'bandpass', hz: 380, to: 900, q: 0.8 }, wet: 0.5 },
      ...chord.flatMap((hz, i) => pluck(hz, i * beat, 0.15)),
      ...pluck(chord[1] * 2, 3 * beat, 0.08),
      ...(bar % 2 === 0 ? chord.map((hz): Note => ({ voice: 'choir', at: 0, length: long * 1.9, level: 0.06, hz, attack: 1.4, held: 2, wet: 0.8 })) : []),
      ...barOf(SHORE_TUNE, bar).map((n): Note => ({ voice: 'horn', at: n.at * beat, length: n.beats * beat + 0.3, level: 0.16, hz: n.hz, attack: 0.14, held: 0.4, wet: 0.7 })),
    ];
    return { notes, seconds: long };
  },
};

// ---- Varn. A gallop: three beats and a rest that never comes, a hunting horn over it, and in the second half a drum for each hoof.

const RIDER_TUNE = bars('D3:2 A3:1 D4:3 | C4:1.5 A3:1.5 G3:3 | F3:2 G3:1 A3:3 | E3:3 C3:3 | D3:2 A3:1 F4:3 | E4:1.5 D4:1.5 C4:3 | Bb3:2 A3:1 G3:2 E3:1 | D3:6');
const RIDER_ROOTS = ['D2', 'C2', 'F2', 'C2', 'D2', 'A2', 'Bb2', 'D2'];
const HOOVES = ['X.xX.x', 'X.xXxx'];

const rider: Track = {
  id: 'rider',
  write(bar, step, luck) {
    const hard = step >= 2;
    // By sixths of a bar.
    const beat = 60 / (hard ? 392 : 340);
    const long = beat * 12;
    const key = hard ? 2 ** (2 / 12) : 1;
    const notes: Note[] = [];
    // Two rounds of the gallop to a bar of the tune.
    for (let i = 0; i < 12; i++) {
      const hit = HOOVES[i < 6 ? 0 : 1][i % 6];
      if (hit !== '.') notes.push(...skin(i * beat, hit === 'X' ? 0.52 : 0.24, hit === 'X' ? 70 : 140));
      else if (hard) notes.push({ voice: 'noise', at: i * beat, length: 0.03, level: 0.08, filter: { type: 'highpass', hz: 5200 } });
    }
    const root = pitch(RIDER_ROOTS[bar % 8]) * key;
    [1, 1.5, 2, 1, 1.5, 2].forEach((times, i) => notes.push(...pluck(root * times, i * 2 * beat, i % 3 ? 0.13 : 0.18, 0.5)));
    notes.push({ voice: 'sawtooth', at: 0, length: long * 0.98, level: 0.1, hz: root, attack: 0.05, held: long * 0.6, filter: { type: 'lowpass', hz: hard ? 900 : 620, to: 300 }, wet: 0.2 });
    const line = bar % 16;
    if (line >= 1 || hard) for (const n of barOf(RIDER_TUNE, bar)) {
      const horn = { voice: 'horn' as const, at: n.at * 2 * beat, length: n.beats * 2 * beat + 0.1, attack: 0.03, held: 0.12, wet: 0.45 };
      notes.push({ ...horn, level: 0.23, hz: n.hz * key });
      if (hard || line >= 8) notes.push({ ...horn, level: 0.12, hz: n.hz * key * (hard ? 1.5 : 0.5) });
    }
    if (bar % 2 === 0 && (hard || line >= 8)) for (const times of [2, 3, 4]) notes.push({ voice: 'choir', at: 0, length: long * 1.7, level: 0.08, hz: root * times, attack: 0.3, held: long * 0.8, wet: 0.7 });
    if (bar % 8 === 7) for (let i = 0; i < 6; i++) notes.push(...skin(beat * (6 + i), 0.2 + i * 0.05 + luck() * 0.03, 150 - i * 12));
    return { notes: notes.map((n) => ({ ...n, level: n.level * UNDER })), seconds: long };
  },
};

// ---- Skarn. In threes, and as slow as he walks: a great drum for each foot, and between them the whole beach rings.

const MOUNTAIN_TUNE = bars('D3:2 Ab3:1 | G3:3 | F3:2 Eb3:1 | D3:3 | D3:2 Bb3:1 | A3:2 Ab3:1 | G3:1 F3:1 Eb3:1 | D3:3');
const MOUNTAIN_ROOTS = ['D2', 'D2', 'Bb1', 'D2', 'G2', 'F2', 'Eb2', 'D2'];

const mountain: Track = {
  id: 'skarn',
  write(bar, step, luck) {
    const hard = step >= 2;
    const beat = 60 / (hard ? 112 : 88);
    const notes: Note[] = [];
    const root = pitch(MOUNTAIN_ROOTS[bar % 8]);
    // One foot, and the other.
    notes.push(...skin(0, 0.8, 50), { voice: 'noise', at: 0, length: 0.5, level: 0.2, filter: { type: 'lowpass', hz: 420, to: 110 }, wet: 0.4 });
    if (bar % 2) notes.push(...skin(beat * 1.5, 0.45, 60));
    for (const [at, level] of hard ? [[1, 0.3], [1.5, 0.22], [2, 0.36], [2.5, 0.28]] : [[2, 0.24]]) notes.push(...skin(at * beat, level, 132));
    // Chains, dragged.
    if (bar % 2 === 0) for (const at of [1, 1.33, 1.66]) notes.push({ voice: 'triangle', at: at * beat, length: 0.07, level: 0.05, hz: 900 + luck() * 500, wet: 0.5 }, { voice: 'noise', at: at * beat, length: 0.05, level: 0.06, filter: { type: 'bandpass', hz: 3400, q: 3 }, wet: 0.4 });
    for (let i = 0; i < 6; i++) notes.push({ voice: 'sawtooth', at: (i * beat) / 2, length: beat * 0.46, level: i % 3 ? 0.12 : 0.18, hz: root * (hard && i % 3 === 2 ? 1.0595 : 1), filter: { type: 'lowpass', hz: hard ? 1000 : 640, to: 240 }, wet: 0.15 });
    const line = bar % 16;
    if (line >= 4 || hard) for (const n of barOf(MOUNTAIN_TUNE, bar)) {
      const horn = { voice: 'horn' as const, at: n.at * beat, length: n.beats * beat + 0.15, attack: 0.09, held: 0.2, wet: 0.5 };
      notes.push({ ...horn, level: 0.25, hz: n.hz }, { ...horn, level: 0.18, hz: n.hz / 2 });
      if (hard) notes.push({ ...horn, level: 0.12, hz: n.hz * 1.5 });
    }
    if (bar % 2 === 0 && (hard || line >= 8)) for (const times of [2, 2.83, 4]) notes.push({ voice: 'choir', at: 0, length: beat * 5.4, level: 0.08, hz: root * times, attack: beat, held: beat * 2, wet: 0.8 });
    return { notes: notes.map((n) => ({ ...n, level: n.level * UNDER })), seconds: beat * 3 };
  },
};

// ---- Harrowroot. In sixes. While he stands: wood knocked on wood, a pipe with the wind in it, and roots that move below.
// Once he walks, the drum is his feet, and the tune has got up with him.

const OAK_TUNE = bars('D4:3 F4:2 E4:1 | D4:2 A3:1 C4:3 | D4:3 G4:2 F4:1 | E4:6 | F4:3 A4:2 G4:1 | F4:2 E4:1 D4:3 | C4:2 A3:1 E4:3 | D4:6');
const OAK_ROOTS = ['D2', 'D2', 'G2', 'A2', 'F2', 'Bb2', 'A2', 'D2'];
/** By sixths: a high block and a low one. */
const KNOCKS = ['X.xx.x', 'X.x.xx'];

const oldOak: Track = {
  id: 'harrowroot',
  write(bar, step, luck) {
    const walks = step >= 2;
    const beat = 60 / (walks ? 252 : 210);
    const long = beat * 6;
    const notes: Note[] = [];
    const root = pitch(OAK_ROOTS[bar % 8]);
    [...KNOCKS[bar % 2]].forEach((hit, i) => {
      if (hit === '.') return;
      const hz = (hit === 'X' ? 330 : 520) * (0.98 + luck() * 0.04);
      notes.push({ voice: 'triangle', at: i * beat, length: 0.07, level: hit === 'X' ? 0.24 : 0.14, hz, to: hz * 0.8, wet: 0.35 }, { voice: 'noise', at: i * beat, length: 0.025, level: 0.12, filter: { type: 'bandpass', hz: hz * 4, q: 3 }, wet: 0.3 });
    });
    // One foot, and the other.
    if (walks) notes.push(...skin(0, 0.74, 52), ...skin(beat * 3, 0.56, 58), { voice: 'noise', at: 0, length: 0.4, level: 0.16, filter: { type: 'lowpass', hz: 420, to: 110 }, wet: 0.4 });
    else if (bar % 2 === 0) notes.push(...skin(0, 0.5, 54), ...skin(beat * 2, 0.24, 54));
    // Below, never still.
    (walks ? [1, 1, 1.5, 1, 1.5, 1.335] : [1, 1.5, 1, 1.335]).forEach((times, i, { length }) => notes.push({ voice: 'sawtooth', at: (i * long) / length, length: (long / length) * 0.9, level: i ? 0.12 : 0.17, hz: root * times, filter: { type: 'lowpass', hz: walks ? 900 : 560, to: 240 }, wet: 0.15 }));
    const line = bar % 16;
    if (line >= 2 || walks) for (const n of barOf(OAK_TUNE, bar)) {
      const pipe = { at: n.at * beat, length: n.beats * beat + 0.2, attack: 0.06, held: 0.18, wet: 0.55 };
      notes.push({ voice: 'triangle', ...pipe, level: 0.15, hz: n.hz * 0.99, to: n.hz }, { voice: 'noise', ...pipe, level: 0.03, filter: { type: 'bandpass', hz: n.hz * 2, q: 6 } });
      if (walks) notes.push({ voice: 'horn', ...pipe, level: 0.21, hz: n.hz / 2 }, { voice: 'horn', ...pipe, level: 0.1, hz: n.hz * 0.75 });
    }
    if (bar % 2 === 0 && (walks || line >= 8)) for (const times of [2, 3, 4.5]) notes.push({ voice: 'choir', at: 0, length: long * 1.8, level: 0.07, hz: root * times, attack: long * 0.4, held: long * 0.7, wet: 0.8 });
    if (bar % 8 === 7) for (let i = 0; i < 6; i++) notes.push(...skin(i * beat, 0.14 + i * 0.05, 150 - i * 12));
    return { notes: notes.map((n) => ({ ...n, level: n.level * UNDER })), seconds: long };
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

export const TRACKS: Readonly<Record<string, Track>> = { 'cinder-road': cinderRoad, 'barrow-moor': barrowMoor, thornwood, 'scorched-shore': scorchedShore, 'inside-the-mountain': insideTheMountain, boss, rider, skarn: mountain, 'marrow-king': marrowKing, harrowroot: oldOak, shore, menu, quiet };

/** By the id a stage or an encounter gives. */
const trackOf = (id: string, otherwise: Track): Track | null => (id === 'none' ? null : (TRACKS[id] ?? otherwise));

export interface Wanted {
  track: Track | null;
  /** 1 is as it is, and less is under a pause. */
  level: number;
}

/** What ought to be playing. `bossFell` is whether the boss of this encounter has fallen. */
export function wantedMusic(phase: Phase, state: SimState | null, bossFell: boolean): Wanted {
  if (phase === 'ending') return { track: TRACKS.shore, level: 1 };
  if (!state || phase === 'results' || phase === 'gift') return { track: TRACKS.menu, level: 1 };
  if (phase === 'fallen') return { track: null, level: 1 };
  const stage = stages.get(state.stage.id);
  const level = phase === 'stage' ? 1 : 0.35;
  const here = stage.encounters.find((e) => e.id === state.stage.encounter?.id);
  if (here?.boss && !bossFell) return { track: trackOf(here.music ?? here.boss, boss), level };
  // Quiet once the boss has fallen: the last word has been said.
  const over = stage.encounters.some((e) => e.boss && state.stage.cleared.includes(e.id));
  if (bossFell || over) return { track: null, level };
  return { track: trackOf(stage.music, quiet), level };
}
