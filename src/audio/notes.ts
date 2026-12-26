// What every sound is written in: plain data, so that Node can check it. `mixer.ts` is what plays it.

export type Voice =
  | 'sine' | 'triangle' | 'square' | 'sawtooth'
  /** Hiss, to be shaped by a filter. */
  | 'noise'
  /** Brass, dull until it is loud. */
  | 'horn'
  /** Sung, between "oh" and "ah". */
  | 'choir';

export interface Note {
  voice: Voice;
  /** Seconds after the sound begins. */
  at: number;
  /** Seconds. */
  length: number;
  /** At its loudest, 0 to 1. */
  level: number;
  /** Pitch, and where it glides to. Not for noise. */
  hz?: number;
  to?: number;
  filter?: { type: 'lowpass' | 'highpass' | 'bandpass'; hz: number; to?: number; q?: number };
  /** Seconds to come up. Struck, it dies away from there; with `held`, it stays until it is let go, `held` seconds before its end. */
  attack?: number;
  held?: number;
  /** How much of it is heard from the hall, 0 to 1. */
  wet?: number;
}

export interface Sound {
  notes: Note[];
  /** One of the short tunes that go with the large words. It is music, and as loud as the music volume says. */
  phrase?: boolean;
  /** Pushes the music down for so many seconds, to make room. */
  hush?: number;
  /** Which it is, so that the same one many times at once is not many times as loud. */
  family?: string;
  /** Who makes it, for one that ends if they are stopped. */
  of?: number;
}

const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** `D4`, `Bb2`, `F#3`. */
export function pitch(name: string): number {
  const [, letter, bend, octave] = /^([A-G])([#b]?)(-?\d)$/.exec(name) ?? [];
  if (!letter) throw new Error(`No such note: ${name}`);
  const semitone = NAMES[letter] + (bend === '#' ? 1 : bend === 'b' ? -1 : 0) + 12 * (Number(octave) + 1);
  return 440 * 2 ** ((semitone - 69) / 12);
}

/** `D4:2 -:1 F4:1`, in beats. A dash is silence. */
export function tune(line: string): Array<{ hz: number; at: number; beats: number }> {
  let at = 0;
  return line.split(/[\s|]+/).filter(Boolean).flatMap((word) => {
    const [name, long] = word.split(':');
    const beats = Number(long ?? 1);
    const from = at;
    at += beats;
    return name === '-' ? [] : [{ hz: pitch(name), at: from, beats }];
  });
}

/** When the last of it is over. */
export const lengthOf = ({ notes }: Pick<Sound, 'notes'>): number => Math.max(0, ...notes.map((n) => n.at + n.length));
export const later = (notes: readonly Note[], by: number): Note[] => notes.map((n) => ({ ...n, at: n.at + by }));
export const louder = (notes: readonly Note[], by: number): Note[] => notes.map((n) => ({ ...n, level: n.level * by }));
