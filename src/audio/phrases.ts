// The short tunes that go with the large words. All of them come from the same three notes: up to the light, D A E, or
// down out of it.
import { pitch, tune, type Note, type Sound } from './notes';

const BEAT = 0.42;

const horns = (line: string, level: number, at = 0, beat = BEAT): Note[] =>
  tune(line).map((n) => ({ voice: 'horn', at: at + n.at * beat, length: n.beats * beat + 0.25, level, hz: n.hz, attack: 0.05, held: 0.3, wet: 0.5 }));
const voices = (names: string, at: number, length: number, level: number): Note[] =>
  names.split(' ').map((name) => ({ voice: 'choir', at, length, level, hz: pitch(name), attack: 0.35, held: length * 0.5, wet: 0.7 }));
const toll = (name: string, at: number, level: number): Note[] =>
  ([[0.5, 0.5, 2.6], [1, 1, 2.2], [1.19, 0.3, 1.4], [2, 0.45, 1.2], [2.52, 0.15, 0.6]] as const).map(([times, loud, length]) => ({ voice: 'sine', at, length, level: level * loud, hz: pitch(name) * times, wet: 0.5 }));
const drum = (at: number, level: number): Note[] => [
  { voice: 'sine', at, length: 0.55, level, hz: 105, to: 44, wet: 0.35 },
  { voice: 'noise', at, length: 0.09, level: level * 0.4, filter: { type: 'lowpass', hz: 900, to: 200 }, wet: 0.2 },
];
const phrase = (hush: number, ...parts: Note[][]): Sound => ({ notes: parts.flat(), phrase: true, hush });

export const PHRASES = {
  /** YOU FELL. Down by steps, and it stays there. */
  fell: phrase(5, horns('A3:1.5 F3:0.5 E3:2 D3:4', 0.24), horns('-:4 A2:4', 0.2), voices('D3 A3 D4', 1.7, 2.6, 0.09), drum(0, 0.5), drum(1.68, 0.55), toll('D3', 1.68, 0.2)),
  /** BEACON LIT. Up, and open. */
  beacon: phrase(4.5, horns('D3:1 A3:1 E4:4', 0.2, 0.25), toll('D4', 0.25, 0.22), toll('A4', 1.09, 0.16), voices('D3 A3 E4 F#4 A4', 1.0, 3, 0.085)),
  /** TYRANT FALLEN. The road's own tune, in the major at last. */
  tyrant: phrase(7, drum(0.9, 0.55), drum(1.32, 0.35), horns('D3:1.5 F#3:0.5 E3:1 A3:3 B3:1 A3:0.5 F#3:0.5 D4:4', 0.24, 1.3), horns('D2:3 A2:3 G2:2 D2:4', 0.2, 1.3), voices('D3 F#3 A3 D4 F#4', 4.6, 2.8, 0.09), drum(4.66, 0.55), toll('D4', 4.66, 0.16)),
  /** THE CROWN IS BROKEN. The King's own tune, which falls a step short every time; and then the step. */
  crown: phrase(8, drum(0, 0.6), horns('Bb2:2 A2:1 F2:1 Eb2:3', 0.22, 0.5), drum(1.6, 0.4), horns('D3:1 A3:1 D4:1 F#4:3 E4:1 F#4:1 A4:4', 0.21, 3.1), horns('D2:3 G2:3 A2:2 D2:4', 0.2, 3.1), voices('D3 A3 D4 F#4 A4', 5.8, 3.2, 0.09), drum(5.84, 0.55), toll('D3', 5.84, 0.2), toll('A3', 7, 0.1)),
  /** THE OAK SLEEPS. Nobody has been beaten: a tune that comes down, slower and slower, to where it is at home. */
  oak: phrase(8, horns('A3:1 F#3:1 E3:1 D3:3 B2:1 D3:1.5 A2:4', 0.2, 1.3), horns('D2:6 G2:2 D2:4', 0.16, 1.3), voices('D3 A3 D4 F#4', 4.2, 3.4, 0.08), toll('D4', 6, 0.12)),
  /** The last Beacon. As BEACON LIT, and it goes on up. */
  dawn: phrase(7, horns('D3:1 A3:1 E4:2 F#4:2 A4:5', 0.2, 0.25), horns('D2:4 G2:2 D2:5', 0.17, 0.25), toll('D4', 0.25, 0.22), toll('A4', 1.09, 0.16), voices('D3 A3 E4 F#4 A4', 1.6, 4.4, 0.085), toll('D5', 2.8, 0.1)),
  /** THE ROAD IS FREE. */
  free: phrase(5, horns('A3:0.5 B3:0.5 D4:1 E4:1 F#4:1 D4:4', 0.2), horns('D3:2 G2:2 D3:4', 0.18), toll('D4', 1.7, 0.18), toll('A4', 2.1, 0.1), voices('D3 A3 D4 F#4', 1.6, 3, 0.09)),
};
