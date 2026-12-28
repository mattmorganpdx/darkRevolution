// The sound of weapons: coming round, landing on each kind of thing, being held off.
import type { Matter } from '../data/blows';
import type { HarmKind } from '../data/types';
import type { Fit } from '../sim/types';
import { louder, type Note, type Sound } from './notes';

/** Between two, by `luck`: no two blows are quite the same. */
export const about = (luck: () => number, by = 0.06): number => 1 + (luck() * 2 - 1) * by;

/** Metal struck: partials that do not agree. */
export function ring(hz: number, length: number, level: number, at = 0, wet = 0.3): Note[] {
  return ([[1, 0.6, 0.7], [2.41, 0.8, 1], [3.9, 0.5, 0.65], [5.6, 0.3, 0.4], [7.3, 0.16, 0.25]] as const)
    .filter(([times]) => hz * times < 12_000)
    .map(([times, loud, long]) => ({ voice: 'sine', at, hz: hz * times, length: length * long, level: level * loud, wet }));
}

/** Dry bones against each other: short knocks, each of its own pitch. */
export function clatter(luck: () => number, count: number, over: number, level: number, { at = 0, low = 1, falling = true } = {}): Note[] {
  return Array.from({ length: count }, (_, i) => {
    const t = i / Math.max(1, count - 1);
    const hz = (620 + luck() * 1150) * low;
    const loud = level * (falling ? 1 - 0.65 * t : 0.35 + 0.65 * t) * (0.7 + luck() * 0.3);
    const when = at + over * t ** 1.3 + (count > 1 ? luck() * 0.02 : 0);
    return [
      { voice: 'triangle', at: when, hz, to: hz * 0.8, length: 0.05 + luck() * 0.03, level: loud, wet: 0.12 },
      { voice: 'noise', at: when, length: 0.02, level: loud * 0.7, filter: { type: 'bandpass', hz: hz * 2.6, q: 2.5 } },
    ] satisfies Note[];
  }).flat();
}

const thump = (hz: number, length: number, level: number, at = 0): Note[] => [
  { voice: 'sine', at, hz: hz * 2.4, to: hz * 0.6, length, level },
  // The same an octave up and rougher, for speakers that cannot play the first.
  { voice: 'triangle', at, hz: hz * 4.6, to: hz * 1.5, length: length * 0.6, level: level * 0.55 },
];

/** Each weapon through the air. Told apart by pitch and by length: thin and quick, low and heavy, long. */
const SWISHES: Record<string, (by: number) => Note[]> = {
  sword: (by) => [
    { voice: 'noise', at: 0, length: 0.13, level: 0.42, attack: 0.045, filter: { type: 'bandpass', hz: 2600 * by, to: 7200 * by, q: 2.6 } },
    { voice: 'sine', at: 0.01, length: 0.1, level: 0.03, attack: 0.03, hz: 2900 * by, to: 4300 * by },
  ],
  twinhead: (by) => [
    { voice: 'noise', at: 0, length: 0.36, level: 0.4, attack: 0.15, filter: { type: 'bandpass', hz: 210 * by, to: 520 * by, q: 1.5 } },
    { voice: 'triangle', at: 0, length: 0.34, level: 0.16, attack: 0.14, hz: 74 * by, to: 128 * by },
  ],
  spear: (by) => [
    { voice: 'noise', at: 0, length: 0.3, level: 0.3, attack: 0.05, filter: { type: 'bandpass', hz: 1900 * by, to: 780 * by, q: 3.4 } },
    { voice: 'sine', at: 0, length: 0.28, level: 0.045, attack: 0.04, hz: 1250 * by, to: 690 * by },
  ],
  // Thinner and shorter than any other.
  fangs: (by) => [
    { voice: 'noise', at: 0, length: 0.08, level: 0.36, attack: 0.02, filter: { type: 'bandpass', hz: 4200 * by, to: 9200 * by, q: 3.2 } },
    { voice: 'sine', at: 0, length: 0.06, level: 0.03, attack: 0.015, hz: 4100 * by, to: 5600 * by },
  ],
  // A long breath that opens and shuts.
  reaper: (by) => [
    { voice: 'noise', at: 0, length: 0.42, level: 0.4, attack: 0.16, filter: { type: 'bandpass', hz: 620 * by, to: 2300 * by, q: 1.9 } },
    { voice: 'sine', at: 0.04, length: 0.36, level: 0.05, attack: 0.16, hz: 392 * by, to: 587 * by },
  ],
  // The chain, link after link, and something heavy at the end of it.
  chainstar: (by) => [
    { voice: 'noise', at: 0, length: 0.3, level: 0.34, attack: 0.12, filter: { type: 'bandpass', hz: 300 * by, to: 760 * by, q: 1.7 } },
    ...[0, 0.045, 0.085, 0.12, 0.15].map((at, i): Note => ({ voice: 'triangle', at, length: 0.035, level: 0.07 + i * 0.012, hz: (1750 + (i % 2) * 520) * by, to: 1500 * by })),
  ],
};

export function swish(weapon: string | null, size: number, luck: () => number): Sound {
  const own = SWISHES[weapon ?? ''];
  if (own) return { notes: own(about(luck)), family: 'swish' };
  // An enemy's: the larger, the lower, the longer and the louder.
  const hz = 2300 * 0.13 ** size * about(luck);
  return {
    notes: [
      { voice: 'noise', at: 0, length: 0.14 + 0.24 * size, level: 0.2 + 0.2 * size, attack: 0.05 + 0.08 * size, filter: { type: 'bandpass', hz, to: hz * 2.1, q: 1.9 } },
      ...(size > 0.6 ? [{ voice: 'triangle', at: 0, length: 0.4, level: 0.2 * size, attack: 0.14, hz: 58, to: 110 } satisfies Note] : []),
    ],
    family: 'swish',
  };
}

/** A blow landing. `hold` is how long the game stands still for it, and is how heavy it sounds. */
export function impact({ kind, on, fit, hold, luck }: { kind: HarmKind; on: Matter; fit: Fit; hold: number; luck: () => number }): Sound {
  const weight = Math.min(1, hold / 13);
  const by = about(luck);
  const loud = fit === 'wrong' ? 0.6 : 1;
  const notes: Note[] = thump(62 - 18 * weight, 0.15 + 0.2 * weight, (0.5 + 0.4 * weight) * loud);

  switch (kind) {
    case 'cut':
      notes.push({ voice: 'noise', at: 0, length: 0.13 + 0.08 * weight, level: 0.62 * loud, filter: { type: 'bandpass', hz: 6200 * by, to: 1700 * by, q: 1.1 } });
      break;
    case 'crush':
      notes.push(
        { voice: 'noise', at: 0, length: 0.03, level: 0.65 * loud, filter: { type: 'highpass', hz: 1500 } },
        { voice: 'noise', at: 0, length: 0.2 + 0.16 * weight, level: 0.6 * loud, filter: { type: 'lowpass', hz: 1300 * by, to: 160 } },
      );
      break;
    case 'pierce':
      notes.push(
        { voice: 'noise', at: 0, length: 0.09, level: 0.5 * loud, filter: { type: 'bandpass', hz: 3100 * by, q: 4 } },
        { voice: 'triangle', at: 0, length: 0.08, level: 0.34 * loud, hz: 980 * by, to: 280 },
      );
      break;
    case 'fire':
      notes.push(
        { voice: 'noise', at: 0, length: 0.2 + 0.1 * weight, level: 0.5 * loud, attack: 0.015, filter: { type: 'bandpass', hz: 1500 * by, to: 480, q: 0.9 } },
        { voice: 'noise', at: 0.02, length: 0.12, level: 0.3 * loud, filter: { type: 'bandpass', hz: 3400 * by, q: 1.6 } },
      );
      break;
  }
  switch (on) {
    case 'bone':
      notes.push(...clatter(luck, 2 + Math.round(4 * weight), 0.06 + 0.16 * weight, 0.32 * loud));
      break;
    case 'iron':
      notes.push(
        ...ring(560 * by, 0.3 + 0.2 * weight, 0.2 * loud, 0, 0.35),
        { voice: 'noise', at: 0, length: 0.05, level: 0.34 * loud, filter: { type: 'bandpass', hz: 3000 * by, q: 1.6 } },
        { voice: 'triangle', at: 0.03, length: 0.08, level: 0.2 * loud, hz: 640 * by, to: 420 },
      );
      break;
    case 'wood':
      notes.push(
        { voice: 'triangle', at: 0, length: 0.1, level: 0.42 * loud, hz: 330 * by, to: 190 },
        { voice: 'noise', at: 0, length: 0.08, level: 0.4 * loud, filter: { type: 'bandpass', hz: 720 * by, q: 3 } },
      );
      break;
    case 'flesh':
      notes.push(
        { voice: 'noise', at: 0, length: 0.13, level: 0.5 * loud, filter: { type: 'lowpass', hz: 620 * by, to: 180 } },
        { voice: 'triangle', at: 0.005, length: 0.11, level: 0.3 * loud, hz: 190 * by, to: 85 },
      );
      break;
  }
  // The right kind of harm rings out over everything else.
  if (fit === 'right') notes.push(...ring(1180 * by, 0.34 + 0.3 * weight, 0.23 + 0.07 * weight, 0.004, 0.4), { voice: 'noise', at: 0, length: 0.05, level: 0.55, filter: { type: 'highpass', hz: 5200 } });
  // A blow is over almost before it is heard, so it has to be the loudest thing there is.
  return { notes: louder(notes, 1.3), family: 'impact' };
}

/** Fire taking hold: a breath of it, and a thump under that for a great one. */
export const blaze = (size: number, luck: () => number): Note[] => [
  { voice: 'noise', at: 0, length: 0.3 + 0.35 * size, level: 0.24 + 0.24 * size, attack: 0.03, filter: { type: 'bandpass', hz: 1300 * about(luck), to: 420, q: 0.8 }, wet: 0.2 },
  { voice: 'noise', at: 0.03, length: 0.2, level: 0.14 + 0.1 * size, filter: { type: 'highpass', hz: 3600 } },
  ...(size > 0.5 ? thump(52, 0.4, 0.45 * size) : []),
];

/** Held off: steel on steel, and nothing under it. */
export const clang = (luck: () => number): Sound => ({
  notes: [...ring(640 * about(luck), 0.55, 0.3, 0, 0.45), { voice: 'noise', at: 0, length: 0.04, level: 0.5, filter: { type: 'highpass', hz: 3800 } }],
  family: 'clang',
});

/** The horn of a wind-up. It swells until the blow falls: the larger the attack, the lower and louder. */
export function warning(size: number, seconds: number, who: number): Sound {
  const hz = 392 * (82 / 392) ** Math.max(0, (size - 0.35) / 0.65);
  const level = 0.08 + 0.1 * size;
  const long = Math.max(0.2, seconds);
  const swell = { at: 0, length: long, attack: long * 0.75, held: Math.min(0.06, long * 0.2), wet: 0.35 };
  const notes: Note[] = [
    // The start of it is heard at once.
    { voice: 'horn', at: 0, length: 0.16, level: level * 0.8, hz, attack: 0.012, wet: 0.35 },
    { voice: 'horn', ...swell, level, hz, to: hz * 1.06 },
  ];
  if (size > 0.7) notes.push({ voice: 'horn', ...swell, level: level * 0.7, hz: hz * 1.414, to: hz * 1.5 }, { voice: 'sine', ...swell, level: 0.1 * size, hz: hz / 2 });
  return { notes, family: 'warning', of: who };
}

/** The road itself struck. */
export const slam = (size: number, luck: () => number): Sound => ({
  notes: [
    ...thump(44, 0.3 + 0.35 * size, 0.35 + 0.5 * size),
    { voice: 'noise', at: 0, length: 0.25 + 0.4 * size, level: 0.2 + 0.25 * size, filter: { type: 'lowpass', hz: 700, to: 90 }, wet: 0.25 },
    ...Array.from({ length: Math.round(3 + 5 * size) }, (): Note => ({ voice: 'noise', at: 0.06 + luck() * 0.35, length: 0.03, level: 0.12, filter: { type: 'bandpass', hz: 900 + luck() * 1800, q: 4 } })),
  ],
  family: 'slam',
});
