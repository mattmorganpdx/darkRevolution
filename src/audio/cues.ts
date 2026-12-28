// What each thing that happens sounds like.
import { fighters } from '../data/fighters';
import { isCharge } from '../data/gifts';
import { attacks } from '../data/attacks';
import { KING, THRONE } from '../data/fighters/marrow-king';
import { patches } from '../data/patches';
import { matterOf, sizeOf } from '../data/blows';
import { COMBO } from '../data/tuning';
import type { SimState } from '../sim/types';
import type { Sight } from '../watch';
import { pitch, tune, type Note, type Sound } from './notes';
import { PHRASES } from './phrases';
import { about, blaze, clang, clatter, impact, ring, slam, swish, warning } from './strikes';
import type { GameEvent } from './types';

export interface Hearing {
  /** In [0, 1). */
  luck: () => number;
  /** As it is after the event. Null in the menus. */
  state: SimState | null;
}
type Cue<E extends { type: string }, K extends E['type']> = (event: Extract<E, { type: K }>, hearing: Hearing) => Sound | null;
type Cues<E extends { type: string }> = { [K in E['type']]: Cue<E, K> | null };

const one = (notes: Note[], more: Omit<Sound, 'notes'> = {}): Sound => ({ notes, ...more });
/** A tune of plain notes that die away. */
const chime = (line: string, beat: number, level: number, { long = 0.5, voice = 'triangle' as Note['voice'], wet = 0.4 } = {}): Note[] =>
  tune(line).flatMap(({ hz, at }) => [
    { voice, at: at * beat, hz, length: long, level, wet },
    { voice: 'sine', at: at * beat, hz: hz * 2, length: long * 0.6, level: level * 0.35, wet },
  ]);
const breath = (hz: number, to: number, length: number, level: number, at = 0): Note => ({ voice: 'noise', at, length, level, attack: length * 0.35, filter: { type: 'bandpass', hz, to, q: 1.2 } });
/** A great bell: a hum under it, and a third that is a little flat. */
export const bell = (hz: number, length: number, level: number, at = 0): Note[] =>
  ([[0.5, 0.5, 1], [1, 1, 0.85], [1.19, 0.32, 0.6], [1.5, 0.24, 0.5], [2, 0.5, 0.5], [2.52, 0.18, 0.3], [4.2, 0.08, 0.14]] as const).map(([times, loud, long]) => ({ voice: 'sine', at, hz: hz * times, length: length * long, level: level * loud, wet: 0.5 }));
export const choir = (names: readonly string[], at: number, length: number, level: number, attack = 0.25): Note[] =>
  names.map((name) => ({ voice: 'choir', at, length, level, hz: pitch(name), attack, held: length * 0.55, wet: 0.7 }));
const roar = (low: number, length: number, level: number): Note[] => [
  { voice: 'sawtooth', at: 0, length, level, attack: 0.12, held: length * 0.5, hz: low * 1.5, to: low, filter: { type: 'lowpass', hz: 500, to: 900 }, wet: 0.4 },
  { voice: 'sawtooth', at: 0, length, level: level * 0.8, attack: 0.16, held: length * 0.5, hz: low * 1.62, to: low * 1.07, filter: { type: 'bandpass', hz: 760, to: 420, q: 1.4 }, wet: 0.4 },
  { voice: 'noise', at: 0, length, level: level * 0.7, attack: 0.14, held: length * 0.6, filter: { type: 'bandpass', hz: 900, to: 340, q: 0.9 }, wet: 0.4 },
];
/** A voice out of an empty helm: a great horn, and somebody singing in a barrow. For a boss who rides, where another roars. */
const hollow = (low: number, length: number, level: number): Note[] => [
  { voice: 'horn', at: 0, length, level, attack: 0.08, held: length * 0.5, hz: low * 1.5, to: low * 1.42, wet: 0.6 },
  { voice: 'horn', at: 0.02, length, level: level * 0.7, attack: 0.1, held: length * 0.4, hz: low * 2.25, to: low * 2.1, wet: 0.6 },
  { voice: 'choir', at: 0, length: length * 1.1, level: level * 0.5, attack: 0.15, held: length * 0.4, hz: low * 3, to: low * 2.8, wet: 0.8 },
  breath(700, 260, length, level * 0.5),
];
const voiceOf = (def: string | undefined) => (def && fighters.get(def).rides ? hollow : roar);
/** Through a horse's nose. */
const snort = (at: number, level: number): Note[] => [
  { voice: 'noise', at, length: 0.16, level, attack: 0.02, filter: { type: 'bandpass', hz: 900, to: 500, q: 1.6 } },
  { voice: 'noise', at: at + 0.13, length: 0.26, level: level * 0.8, attack: 0.03, filter: { type: 'bandpass', hz: 700, to: 320, q: 1.4 } },
];
/** Skarn's voice is no beast's: stone dragged over stone a long way down, and under it something like a horn blown in a cave. `falls` sinks away at the end. */
const groan = (length: number, level: number, falls = 0.72): Note[] => [
  { voice: 'horn', at: 0, length, level: level * 0.9, attack: length * 0.3, held: length * 0.35, hz: 58, to: 58 * falls, wet: 0.7 },
  { voice: 'horn', at: length * 0.06, length: length * 0.9, level: level * 0.6, attack: length * 0.4, held: length * 0.25, hz: 87, to: 82 * falls, wet: 0.7 },
  { voice: 'choir', at: length * 0.1, length: length * 0.85, level: level * 0.5, attack: length * 0.35, held: length * 0.25, hz: 174, to: 131 * falls, wet: 0.8 },
  { voice: 'noise', at: 0, length, level: level * 0.8, attack: length * 0.25, held: length * 0.4, filter: { type: 'bandpass', hz: 240, to: 110, q: 1.8 }, wet: 0.5 },
  ...Array.from({ length: Math.round(length * 9) }, (_, i): Note => ({ voice: 'noise', at: (i / (length * 9)) * length * 0.9, length: 0.09, level: level * (0.22 + 0.2 * ((i * 7) % 3)), filter: { type: 'bandpass', hz: 420 + ((i * 5) % 7) * 90, q: 2.5 }, wet: 0.4 })),
];
/** Harrowroot has no voice. It is an oak in a great wind: wood that bends, a hollow that the wind goes over, and leaves. */
const oak = (luck: () => number, length: number, level: number): Note[] => [
  ...bends(luck, length * 0.8, level * 0.8, 0.62),
  { voice: 'choir', at: 0, length, level: level * 0.55, hz: 98, to: 82, attack: length * 0.25, held: length * 0.35, wet: 0.8 },
  { voice: 'triangle', at: 0, length, level: level * 0.4, hz: 147, to: 110, attack: length * 0.2, held: length * 0.3, wet: 0.6 },
  { voice: 'noise', at: 0, length: length * 1.1, level: level * 0.6, attack: length * 0.35, held: length * 0.2, filter: { type: 'bandpass', hz: 2400, to: 4200, q: 0.6 }, wet: 0.4 },
];
const defOf = (who: number | null, state: SimState | null) => state?.fighters.find((f) => f.id === who)?.def;
const isMountain = (who: number, state: SimState | null) => defOf(who, state) === 'skarn';
const isOak = (who: number, state: SimState | null) => defOf(who, state) === 'harrowroot';

const crash = (luck: () => number, large: number): Note[] => [
  { voice: 'noise', at: 0, length: 0.22 + 0.2 * large, level: 0.8, filter: { type: 'lowpass', hz: 2600, to: 260 }, wet: 0.15 },
  { voice: 'triangle', at: 0, length: 0.16, level: 0.5, hz: 240, to: 90 },
  ...Array.from({ length: Math.round(5 + 7 * large) }, (): Note[] => {
    const at = 0.02 + luck() * (0.2 + 0.25 * large);
    const hz = 260 + luck() * 420;
    return [{ voice: 'triangle', at, length: 0.07, level: 0.26, hz, to: hz * 0.7 }, { voice: 'noise', at, length: 0.04, level: 0.24, filter: { type: 'bandpass', hz: hz * 3, q: 3 } }];
  }).flat(),
];
/** A chain run out, or shaken: short links of iron, one after another. */
const rattle = (luck: () => number, count: number, over: number, level: number, at = 0): Note[] =>
  Array.from({ length: count }, (_, i) => ring(520 * about(luck, 0.22), 0.1, level * (0.7 + luck() * 0.3), at + (over * i) / count, 0.3)).flat();
/** One that gives: a crack, the note of it, and the links coming down. */
const snap = (luck: () => number): Note[] => [
  { voice: 'noise', at: 0, length: 0.05, level: 0.75, filter: { type: 'highpass', hz: 2600 } },
  { voice: 'triangle', at: 0, length: 0.5, level: 0.42, hz: 196, to: 82, wet: 0.4 },
  ...ring(392 * about(luck), 1.1, 0.24, 0.01, 0.5),
  ...rattle(luck, 7, 0.5, 0.09, 0.16),
];
const isIron = (def: string | undefined, part: string | null): boolean => !!def && matterOf(fighters.get(def), part) === 'iron';
const isPull = (attack: string): boolean => KING.pulls.some((p) => p.attacks.includes(attack));
/** Far off, two notes and then the higher of them for as long as it takes: somebody is coming along the road. */
const huntingHorn = (seconds: number, who: number): Sound => {
  const horn = (name: string, at: number, length: number, level: number): Note[] => [
    { voice: 'horn', at, length, level, hz: pitch(name), attack: Math.min(0.06, length * 0.3), held: length * 0.6, wet: 0.55 },
    { voice: 'horn', at, length, level: level * 0.45, hz: pitch(name) * 1.5, attack: Math.min(0.08, length * 0.3), held: length * 0.5, wet: 0.55 },
  ];
  return one([...horn('A2', 0, 0.2, 0.2), ...horn('D3', 0.2, 0.2, 0.2), ...horn('A3', 0.4, Math.max(0.3, seconds - 0.4), 0.21)], { family: 'warning', of: who });
};
const isBeast = (state: SimState | null, who: number): boolean => {
  const f = state?.fighters.find((each) => each.id === who);
  return !!f && matterOf(fighters.get(f.def)) === 'flesh';
};
/** Emberlings, by how large they are: 1 is the small one. The larger, the lower. */
const VOICES: Partial<Record<string, number>> = { emberling: 1, 'emberling-brute': 0.42 };
/** A thin hiss that climbs as the quills light up, for as long as they take. */
const kindling = (seconds: number, low: number): Note[] => [
  { voice: 'noise', at: 0, length: seconds, level: 0.13, attack: seconds * 0.8, filter: { type: 'bandpass', hz: 1500 * low, to: 5200 * low, q: 5 }, wet: 0.15 },
  { voice: 'triangle', at: 0, length: seconds, level: 0.06, attack: seconds * 0.8, hz: 210 * low, to: 460 * low, wet: 0.2 },
];
/** A shriek that breaks and falls. */
const squeal = (luck: () => number, low: number): Note[] => {
  const hz = 860 * low * about(luck, 0.1);
  return [
    { voice: 'sawtooth', at: 0, length: 0.14 / low ** 0.4, level: 0.17, attack: 0.02, hz, to: hz * 1.5, filter: { type: 'bandpass', hz: hz * 2, q: 1.5 }, wet: 0.3 },
    { voice: 'sawtooth', at: 0.12 / low ** 0.4, length: 0.36 / low ** 0.4, level: 0.17, attack: 0.02, hz: hz * 1.4, to: hz * 0.4, filter: { type: 'bandpass', hz: hz * 2, to: hz * 0.9, q: 1.5 }, wet: 0.3 },
    // And the fire in it goes out.
    { voice: 'noise', at: 0.2, length: 0.7, level: 0.16, attack: 0.05, filter: { type: 'bandpass', hz: 3400, to: 700, q: 0.8 }, wet: 0.25 },
  ];
};
/** Things of wood, by how large they are: a creak that goes up for as long as a blow takes, low and slow for a great one. */
const TIMBER: Partial<Record<string, number>> = { twigling: 0.2, briar: 0.5, stumpback: 1, harrowroot: 1 };
const creak = (seconds: number, size: number, level: number, at = 0): Note[] => {
  const low = 330 - 230 * size;
  const many = Math.max(4, Math.round(seconds * (22 - 11 * size)));
  return Array.from({ length: many }, (_, i): Note => {
    const t = i / many;
    const hz = low * (1 + 0.5 * t) * (i % 3 === 1 ? 1.12 : 1);
    return { voice: 'triangle', at: at + seconds * 0.95 * t ** 0.85, length: 0.05 + 0.03 * size, level: level * (0.5 + 0.5 * t), hz, to: hz * 1.25, filter: { type: 'bandpass', hz: hz * 3, q: 2 }, wet: 0.2 };
  });
};
/** Dry twigs, breaking one after another. */
const snaps = (luck: () => number, count: number, over: number, level: number, size: number, at = 0): Note[] =>
  Array.from({ length: count }, (_, i): Note[] => {
    const when = at + (over * i) / count + luck() * 0.02;
    const hz = (1500 - 1050 * size) * about(luck, 0.3);
    return [{ voice: 'noise', at: when, length: 0.03 + 0.05 * size, level, filter: { type: 'bandpass', hz: hz * 1.6, q: 2 } }, { voice: 'triangle', at: when, length: 0.05 + 0.06 * size, level: level * 0.7, hz, to: hz * 0.55 }];
  }).flat();
/** Teeth. */
const teeth = (luck: () => number): Sound => one([
  { voice: 'noise', at: 0, length: 0.07, level: 0.2, attack: 0.03, filter: { type: 'bandpass', hz: 900, to: 2400, q: 1.6 } },
  { voice: 'triangle', at: 0.05, length: 0.06, level: 0.34, hz: 520 * about(luck), to: 210 },
  { voice: 'noise', at: 0.05, length: 0.03, level: 0.4, filter: { type: 'bandpass', hz: 2700, q: 2 } },
], { family: 'swish' });
/** A long breath of fire. */
const breathing = (luck: () => number): Note[] => [
  ...blaze(0.9, luck),
  { voice: 'noise', at: 0, length: 0.75, level: 0.34, attack: 0.06, held: 0.3, filter: { type: 'bandpass', hz: 620, to: 1500, q: 0.7 }, wet: 0.25 },
  { voice: 'sawtooth', at: 0, length: 0.6, level: 0.14, attack: 0.05, held: 0.2, hz: 92, to: 64, filter: { type: 'lowpass', hz: 600 }, wet: 0.3 },
];
/** Old wood that bends: a stutter of dry knocks that slow and sink. `low` is its size, 1 for a great oak's. */
const bends = (luck: () => number, seconds: number, level: number, low = 1): Note[] => {
  const length = Math.max(4, Math.round(seconds * 17));
  return Array.from({ length }, (_, i): Note[] => {
    const t = i / length;
    const hz = (205 - 85 * t) * low * about(luck, 0.09);
    return [{ voice: 'triangle', at: seconds * t ** 1.25, length: 0.055, level: level * (0.55 + 0.45 * Math.sin(t * Math.PI)), hz, to: hz * 0.82, wet: 0.3 }, { voice: 'noise', at: seconds * t ** 1.25, length: 0.03, level: level * 0.5, filter: { type: 'bandpass', hz: hz * 5, q: 3 }, wet: 0.3 }];
  }).flat();
};
/** The pitch each weapon rings at. */
const STEEL: Record<string, number> = { sword: 1320, twinhead: 440, spear: 880, fangs: 1760, reaper: 587, chainstar: 349 };

/** What is heard of a weapon being made ready, besides the warning: by attack, for so many seconds. */
const READIED: Record<string, (seconds: number) => Note[]> = {
  // Wood and string bent further and further.
  'bowman.loose': (seconds) => Array.from({ length: 9 }, (_, i): Note => ({ voice: 'triangle', at: seconds * (0.3 + 0.045 * i), length: 0.05, level: 0.1 + 0.012 * i, hz: 190 + 26 * i, to: 230 + 30 * i, filter: { type: 'bandpass', hz: 700 + 60 * i, q: 2 }, wet: 0.15 })),
  // The long haft comes down into the other hand.
  'pikeman.level': (seconds) => [
    { voice: 'triangle', at: seconds * 0.7, length: 0.12, level: 0.34, hz: 210, to: 120 },
    { voice: 'noise', at: seconds * 0.7, length: 0.06, level: 0.24, filter: { type: 'bandpass', hz: 900, q: 2 } },
    ...ring(860, 0.35, 0.07, seconds * 0.72),
  ],
  // All his leaves, shaken.
  'harrowroot.pods': (seconds) => [{ voice: 'noise', at: 0, length: seconds * 1.2, level: 0.26, attack: seconds * 0.4, held: seconds * 0.3, filter: { type: 'bandpass', hz: 3000, to: 4600, q: 0.7 }, wet: 0.3 }],
  // The bough comes down over the edge of the road, and hangs there.
  'harrowroot.branch-left': (seconds) => bends(() => 0.4, seconds + 0.7, 0.26, 1.1),
  'harrowroot.branch-right': (seconds) => bends(() => 0.6, seconds + 0.7, 0.26, 1.1),
  'harrowroot.stamp-left': (seconds) => bends(() => 0.4, seconds * 0.5, 0.26, 0.7),
  'harrowroot.stamp-right': (seconds) => bends(() => 0.6, seconds * 0.5, 0.26, 0.75),
};
const shatter = (luck: () => number): Note[] => [
  { voice: 'noise', at: 0, length: 0.12, level: 0.5, filter: { type: 'highpass', hz: 3200 }, wet: 0.2 },
  ...Array.from({ length: 9 }, (_, i) => ring(1500 + luck() * 1900, 0.2, 0.09, i * 0.03 + luck() * 0.05, 0.3)).flat(),
];

/** The moment of each spell. One that is not here, and a great one of light, sounds as a Dawnburst does. */
const SPELLS: Partial<Record<string, (luck: () => number) => Note[]>> = {
  mend: () => [...bell(pitch('A4'), 1.1, 0.2), ...chime('D5 F#5 A5', 0.07, 0.12)],
  // Stone set down on stone, and a low note that holds.
  stand: (luck) => [...slam(0.5, luck).notes, ...ring(330, 0.9, 0.18, 0.02, 0.4), { voice: 'horn', at: 0.03, length: 0.8, level: 0.2, hz: pitch('D3'), attack: 0.06, held: 0.4, wet: 0.4 }],
  bulwark: () => [
    { voice: 'horn', at: 0, length: 1.5, level: 0.24, hz: pitch('D3'), attack: 0.06, held: 0.8, wet: 0.6 }, { voice: 'horn', at: 0.05, length: 1.5, level: 0.2, hz: pitch('A3'), attack: 0.08, held: 0.8, wet: 0.6 },
    ...choir(['D3', 'A3', 'D4'], 0.05, 1.4, 0.09), ...bell(pitch('D3'), 1.8, 0.24),
  ],
  // The arrow itself is heard as it leaves.
  shot: () => chime('A5 D6', 0.05, 0.12, { long: 0.3 }),
  // Many strings at once, and up they go.
  volley: (luck) => [
    ...Array.from({ length: 7 }, (_, i): Note => ({ voice: 'triangle', at: i * 0.022, length: 0.16, level: 0.3, hz: (300 + i * 40) * about(luck), to: 150 })),
    breath(1400, 5200, 0.5, 0.36, 0.05), ...chime('A4 D5 A5', 0.06, 0.14),
  ],
  brand: (luck) => [...blaze(0.45, luck), ...ring(660, 0.7, 0.16, 0.05, 0.4)],
  pyre: (luck) => [...breathing(luck), ...bell(pitch('D3'), 1.6, 0.24), { voice: 'sine', at: 0, length: 0.5, level: 0.45, hz: 100, to: 40 }],
};
/** And what some of them lay on the road, as it begins to do its work. */
const GROUND: Partial<Record<string, (luck: () => number) => Note[]>> = {
  bulwark: (luck) => [...slam(0.9, luck).notes, ...Array.from({ length: 6 }, (_, i): Note => ({ voice: 'triangle', at: 0.03 + i * 0.04, length: 0.12, level: 0.3, hz: (150 + 22 * i) * about(luck), to: 80 }))],
  // They strike the road one after another for as long as they fall.
  volley: (luck) => Array.from({ length: 18 }, (_, i): Note[] => {
    const at = 0.06 + i * 0.09 + luck() * 0.03;
    return [{ voice: 'noise', at: Math.max(0, at - 0.06), length: 0.09, level: 0.16, filter: { type: 'bandpass', hz: 4600, to: 2000, q: 3 } }, { voice: 'triangle', at, length: 0.07, level: 0.3, hz: 260 * about(luck, 0.3), to: 120 }];
  }).flat(),
  cinders: (luck) => blaze(0.18, luck),
};

/** Everything that happens has a line, so that a new event cannot be forgotten. Null is for what is meant to be silent. */
export const CUES: Cues<GameEvent> = {
  // ---- The fight
  attackStarted({ who, def, attack, windup }, { luck, state }) {
    // Hooves under him, for a moment.
    if (isCharge(state?.fighters.find((f) => f.id === who)?.action)) return one([breath(380, 2400, 0.3, 0.34), ...[0, 0.07, 0.17].map((at): Note => ({ voice: 'triangle', at, length: 0.08, level: 0.34, hz: 170, to: 80 }))], { family: 'swap' });
    // Only what can be rolled away from is worth a warning.
    if (fighters.get(def).weapons.length) return null;
    if (fighters.get(def).mount) return huntingHorn(windup / 60, who);
    const horn = warning(sizeOf(attacks.get(attack)), windup / 60, who);
    horn.notes.push(...(READIED[attack]?.(windup / 60) ?? []));
    // A rein is heard to run before what it does is seen.
    if (isPull(attack)) return { ...horn, notes: [...horn.notes, ...rattle(luck, 9, windup / 60, 0.1)] };
    if (TIMBER[def]) return { ...horn, notes: [...horn.notes, ...creak(windup / 60, TIMBER[def], 0.2)] };
    const voice = VOICES[def];
    return voice ? { ...horn, notes: [...horn.notes, ...kindling(windup / 60, voice ** 0.4)] } : horn;
  },
  hit({ whom, part, kind, fit, hold }, { luck, state }) {
    const target = state?.fighters.find((f) => f.id === whom);
    const sound = impact({ kind, on: target ? matterOf(fighters.get(target.def), part) : 'bone', fit, hold, luck });
    if (target?.team !== 'elves') return sound;
    // The player's own hurt is never taken for a hit of theirs.
    sound.notes.push({ voice: 'square', at: 0.01, length: 0.2, level: 0.2, hz: 310, to: 120, filter: { type: 'lowpass', hz: 1500, to: 500 } });
    return { ...sound, family: 'hurt' };
  },
  guarded: (_, { luck }) => clang(luck),
  // Drier than a guard, and nothing gives: this is no use.
  turned: (_, { luck }) => one([...ring(1050 * about(luck), 0.3, 0.26, 0, 0.3), { voice: 'triangle', at: 0, length: 0.07, level: 0.3, hz: 420, to: 300 }], { family: 'clang' }),
  partBroken: ({ who, part }, { luck, state }) => (isIron(state?.fighters.find((f) => f.id === who)?.def, part) ? one(snap(luck), { family: 'stagger', hush: 0.8 }) : isMountain(who, state) ? one([...crash(luck, 0.8), ...groan(1.5, 0.5, 0.85)], { family: 'stagger', hush: 1.2 }) : isOak(who, state) ? one([...crash(luck, 1), ...oak(luck, 1.5, 0.5)], { family: 'stagger', hush: 1.4 }) : one([...slam(0.8, luck).notes, ...roar(72, 0.9, 0.3)], { family: 'stagger', hush: 0.6 })),
  // His hollow gapes, and the light in it sings.
  partCame: ({ who }, { luck, state }) => (isOak(who, state) ? one([...bends(luck, 0.3, 0.4, 0.9), breath(500, 1500, 0.8, 0.24), ...choir(['D4', 'A4', 'E5'], 0.05, 1.3, 0.1, 0.12), ...chime('D5 A5 E6', 0.07, 0.12)], { family: 'roar' }) : isMountain(who, state) ? one([...slam(1, luck).notes, ...crash(luck, 0.6)], { family: 'slam', hush: 0.6 }) : one([breath(180, 520, 0.7, 0.4), { voice: 'sine', at: 0.1, length: 0.7, level: 0.5, hz: 70, to: 38, attack: 0.2 }, { voice: 'triangle', at: 0.1, length: 0.6, level: 0.2, hz: 150, to: 80, attack: 0.2 }], { family: 'roar' })),
  burned: (_, { luck }) => one([{ voice: 'noise', at: 0, length: 0.12, level: 0.2, filter: { type: 'bandpass', hz: 2600 * about(luck, 0.2), to: 900, q: 1.4 } }], { family: 'burn' }),
  // Many small feet, and something that has got you by the coat.
  clung: (_, { luck }) => one([...snaps(luck, 5, 0.16, 0.3, 0.2), { voice: 'triangle', at: 0, length: 0.16, level: 0.3, hz: 300, to: 520 }], { family: 'cling' }),
  nipped: (_, { luck }) => one([...snaps(luck, 2, 0.05, 0.24, 0.1), { voice: 'square', at: 0.01, length: 0.09, level: 0.09, hz: 330, to: 190, filter: { type: 'lowpass', hz: 1400 } }], { family: 'nip' }),
  letGo: ({ shaken }, { luck }) => one([breath(500, 1700, 0.2, 0.26), ...snaps(luck, shaken ? 5 : 2, 0.14, shaken ? 0.34 : 0.18, 0.2, 0.03)], { family: 'cling' }),
  // ---- In the air and on the ground
  missileThrown: ({ missile }, { luck }) => (missile === 'gob' ? one(blaze(0.3, luck), { family: 'throw' }) : missile === 'shot' ? one([{ voice: 'triangle', at: 0, length: 0.2, level: 0.5, hz: 440 * about(luck), to: 165 }, ...ring(1320, 0.4, 0.1, 0, 0.4), { voice: 'noise', at: 0.01, length: 0.34, level: 0.42, attack: 0.02, filter: { type: 'bandpass', hz: 5200, to: 1400, q: 2.5 } }], { family: 'throw' }) : missile === 'pod' ? one([{ voice: 'triangle', at: 0, length: 0.08, level: 0.4, hz: 520 * about(luck), to: 210 }, { voice: 'noise', at: 0.02, length: 0.5, level: 0.24, attack: 0.1, filter: { type: 'bandpass', hz: 1700, to: 600, q: 1.4 }, wet: 0.2 }], { family: 'throw' }) : missile === 'thorn' ? one([{ voice: 'triangle', at: 0, length: 0.14, level: 0.34, hz: 170 * about(luck), to: 420 }, { voice: 'noise', at: 0.02, length: 0.22, level: 0.26, attack: 0.02, filter: { type: 'bandpass', hz: 2600, to: 1200, q: 3 } }], { family: 'throw' }) : one([{ voice: 'triangle', at: 0, length: 0.12, level: 0.3, hz: 330 * about(luck), to: 180 }, { voice: 'noise', at: 0.01, length: 0.24, level: 0.3, attack: 0.02, filter: { type: 'bandpass', hz: 4200, to: 1500, q: 3 } }], { family: 'throw' })),
  missileEnded({ how }, { luck }) {
    // The hit itself has been heard.
    if (how === 'hit') return null;
    if (how === 'struck') return clang(luck);
    // A husk that bursts, and small quick feet.
    if (how === 'opened') return one([...crash(luck, 0.2), ...Array.from({ length: 5 }, (_, i): Note => ({ voice: 'triangle', at: 0.2 + i * 0.07, length: 0.04, level: 0.2, hz: 900 * about(luck, 0.2), to: 700 }))], { family: 'wood' });
    return one([{ voice: 'noise', at: 0, length: 0.07, level: 0.4, filter: { type: 'bandpass', hz: how === 'rock' ? 2400 : 700, q: 2 } }, { voice: 'triangle', at: 0, length: 0.09, level: 0.3, hz: how === 'rock' ? 760 : 240, to: 170 }], { family: 'wood' });
  },
  // A husk, with something in it.
  missileLanded: (_, { luck }) => one([{ voice: 'triangle', at: 0, length: 0.16, level: 0.42, hz: 170 * about(luck), to: 74 }, { voice: 'noise', at: 0, length: 0.12, level: 0.3, filter: { type: 'lowpass', hz: 800, to: 200 } }, ...[0.12, 0.2].map((at): Note => ({ voice: 'triangle', at, length: 0.05, level: 0.16, hz: 420 * about(luck, 0.15), to: 300 }))], { family: 'landed' }),
  // The best sound in his fight: a crack like a bat's, and a note that climbs with every pod.
  missileSentBack({ whom }, { luck, state }) {
    const sent = state?.fighters.find((f) => f.id === whom)?.memory.sent ?? 1;
    const hz = pitch(['D5', 'F#5', 'A5'][Math.max(0, sent - 1) % 3]);
    return one([
      { voice: 'triangle', at: 0, length: 0.1, level: 0.7, hz: 620 * about(luck, 0.03), to: 240 }, { voice: 'noise', at: 0, length: 0.05, level: 0.6, filter: { type: 'bandpass', hz: 1900, q: 1.2 } },
      { voice: 'sine', at: 0, length: 0.2, level: 0.5, hz: 150, to: 60 },
      ...ring(hz, 0.7, 0.2, 0.015, 0.5), { voice: 'noise', at: 0.04, length: 0.42, level: 0.24, attack: 0.05, filter: { type: 'bandpass', hz: 700, to: 3200, q: 2.4 }, wet: 0.2 },
    ], { family: 'sent' });
  },
  // Roots come up round them, and draw tight.
  rooted: (_, { luck }) => one([{ voice: 'noise', at: 0, length: 0.3, level: 0.3, attack: 0.03, filter: { type: 'lowpass', hz: 900, to: 260 } }, ...bends(luck, 0.32, 0.24, 1.6)], { family: 'rooted' }),
  // Only what can be got out of the way of is worth a warning: it swells until it is live.
  patchLaid: ({ warns }) => (warns < 20 ? null : one([{ voice: 'horn', at: 0, length: warns / 60, level: 0.1, hz: 196, to: 233, attack: warns / 80, held: 0.05, wet: 0.35 }, breath(500, 1900, warns / 60, 0.16)], { family: 'smoulder' })),
  patchLit: ({ patch }, { luck }) => (GROUND[patch] ? one(GROUND[patch](luck), { family: 'spell' }) : patch === 'thorns' ? one([...snaps(luck, 8, 0.28, 0.3, 0.45), { voice: 'noise', at: 0, length: 0.3, level: 0.3, filter: { type: 'lowpass', hz: 700, to: 200 } }], { family: 'thorns' }) : ['tail', 'bough'].includes(patches.get(patch).look) ? one([breath(140, 520, 1.1, 0.5), { voice: 'noise', at: 0.1, length: 1.1, level: 0.4, attack: 0.3, held: 0.4, filter: { type: 'lowpass', hz: 700, to: 240 } }, { voice: 'sine', at: 0, length: 0.9, level: 0.4, hz: 66, to: 40, attack: 0.2 }], { family: 'swish' }) : patches.get(patch).kind === 'fire' ? one(blaze(Math.min(1, patches.get(patch).harm / 22), luck), { family: 'blaze' }) : slam(0.7, luck)),
  rammed: ({ broken }, { luck }) => one([...slam(broken ? 1 : 0.8, luck).notes, ...(broken ? crash(luck, 1) : [])], { family: 'slam' }),
  // Snort, hoof, and the horn is over.
  chargeSet: (_, { luck }) => one([...snort(0, 0.42), { voice: 'triangle', at: 0, length: 0.1, level: 0.5, hz: 240 * about(luck), to: 90 }, ...ring(880, 0.3, 0.14, 0, 0.4)], { family: 'set' }),
  // All that metal, and down it comes.
  thrown: (_, { luck }) => one([
    ...clatter(luck, 9, 0.4, 0.34, { low: 1.5 }), ...ring(520 * about(luck), 0.7, 0.2, 0.02, 0.4),
    { voice: 'triangle', at: 0.04, length: 0.55, level: 0.26, hz: 760, to: 170, wet: 0.35 }, ...hollow(92, 0.5, 0.2),
  ], { family: 'thrown' }),
  whistled: () => one([
    { voice: 'sine', at: 0, length: 0.2, level: 0.24, attack: 0.03, held: 0.08, hz: 1500, to: 2250, wet: 0.5 },
    { voice: 'sine', at: 0.24, length: 0.42, level: 0.26, attack: 0.03, held: 0.2, hz: 2350, to: 1750, wet: 0.6 },
    { voice: 'noise', at: 0, length: 0.62, level: 0.06, attack: 0.05, held: 0.4, filter: { type: 'bandpass', hz: 2100, q: 3 }, wet: 0.4 },
  ], { family: 'whistle' }),
  mounted: () => one([{ voice: 'noise', at: 0, length: 0.12, level: 0.4, filter: { type: 'lowpass', hz: 900, to: 240 } }, { voice: 'triangle', at: 0, length: 0.12, level: 0.3, hz: 170, to: 80 }, ...snort(0.12, 0.3)], { family: 'mounted' }),
  shookFree: () => one([breath(2600, 700, 0.8, 0.24), ...snort(0.1, 0.2), ...chime('D4 F#4 A4 D5 F#5', 0.11, 0.2, { long: 0.9 }), ...choir(['D3', 'A3', 'F#4'], 0.15, 1.8, 0.1)], { hush: 1.6 }),
  // Wood that bends and does not break, and the point grating on stone.
  caught: (_, { luck }) => one([
    ...ring(980 * about(luck), 0.4, 0.2, 0, 0.3),
    { voice: 'noise', at: 0, length: 0.16, level: 0.45, filter: { type: 'bandpass', hz: 2700, to: 900, q: 1.4 } },
    { voice: 'triangle', at: 0.02, length: 0.26, level: 0.42, hz: 150, to: 260 },
  ], { family: 'wood' }),
  staggered({ who }, { luck, state }) {
    const f = state?.fighters.find((each) => each.id === who);
    const boss = !!f && !!fighters.get(f.def).boss;
    const low = boss ? 0.5 : 1;
    const notes: Note[] = [
      { voice: 'noise', at: 0, length: 0.05, level: 0.45, filter: { type: 'bandpass', hz: 2400 * low, q: 1.4 } },
      { voice: 'triangle', at: 0.01, length: 0.24, level: 0.32, hz: 720 * low * about(luck), to: 240 * low, wet: 0.2 },
    ];
    return one(boss ? [...notes, ...voiceOf(f?.def)(70, 0.7, 0.3), ...ring(330, 0.9, 0.2)] : notes, { family: 'stagger', of: who });
  },
  // The fall is heard when they land.
  knockedDown: () => one([breath(700, 260, 0.3, 0.24)], { family: 'swish' }),
  died({ who, def, team, kind }, { luck }) {
    if (team === 'elves') return null;
    const { boss, leavesPile, ends, epitaph, bound } = fighters.get(def);
    // The crown comes off, strikes the floor, and rolls.
    if (ends) return one([...clatter(luck, 12, 0.6, 0.4, { at: 0.66, low: 0.7 }), ...[0.56, 0.82, 1, 1.12].flatMap((at, i) => ring(700 + i * 60, 0.7 - i * 0.1, 0.2 - i * 0.035, at, 0.5)), ...PHRASES.crown.notes], { phrase: true, hush: 8, of: who });
    // Nothing is won yet where nothing is said.
    // He is not felled: he goes to sleep.
    if (def === 'harrowroot') return one([...oak(luck, 2.4, 0.4), ...PHRASES.oak.notes], { phrase: true, hush: 8, of: who });
    if (boss && epitaph === null) return one([...groan(2.8, 0.55, 0.5), ...ring(210, 1.4, 0.14, 0.5)], { hush: 4, of: who });
    if (boss) return one([...voiceOf(def)(58, 1.6, 0.42), ...PHRASES.tyrant.notes], { phrase: true, hush: 7, of: who });
    // Bones, and then its chains pull it home.
    if (bound) return one([...clatter(luck, 9, 0.4, 0.42, { at: 0.03, low: 0.8 }), ...rattle(luck, 12, 0.8, 0.1, 0.5)], { family: 'bones', of: who });
    // It splits, and what is left of it comes down.
    if (TIMBER[def]) return one([...creak(0.25 + 0.7 * TIMBER[def], TIMBER[def], 0.3), ...snaps(luck, 6 + Math.round(8 * TIMBER[def]), 0.3 + 0.7 * TIMBER[def], 0.4, TIMBER[def], 0.04)], { family: 'timber', of: who });
    if (VOICES[def]) return one(squeal(luck, VOICES[def]), { of: who });
    if (!leavesPile) return one([...roar(110, 0.6, 0.25)], { of: who });
    const broken = kind === 'crush';
    return one([...clatter(luck, broken ? 13 : 9, broken ? 0.55 : 0.42, broken ? 0.5 : 0.4, { at: 0.03, low: broken ? 0.85 : 1 }), { voice: 'sine', at: 0, length: 0.4, level: 0.16, hz: 420, to: 140, wet: 0.5 }], { family: 'bones', of: who });
  },
  becamePile: (_, { luck }) => one(clatter(luck, 5, 0.22, 0.2, { at: 0.28, low: 0.8 }), { family: 'bones' }),
  roseAgain: (_, { luck }) => one([
    ...clatter(luck, 11, 0.5, 0.34, { falling: false }),
    { voice: 'choir', at: 0, length: 0.8, level: 0.22, hz: 147, to: 208, attack: 0.5, held: 0.15, wet: 0.7 },
  ], { family: 'bones' }),
  pileDestroyed: ({ dust }, { luck }) =>
    dust ? one([breath(3200, 900, 0.5, 0.22), ...chime('D6 A6 D7', 0.05, 0.08)], { family: 'dust' }) : one([...clatter(luck, 9, 0.3, 0.42), { voice: 'noise', at: 0, length: 0.1, level: 0.5, filter: { type: 'lowpass', hz: 1800, to: 300 } }], { family: 'bones' }),
  rolled: (_, { luck }) => one([breath(420 * about(luck), 900, 0.24, 0.24), { voice: 'noise', at: 0.13, length: 0.1, level: 0.14, filter: { type: 'lowpass', hz: 380 } }], { family: 'roll' }),
  swapped: ({ weapon }) => one(ring((STEEL[weapon] ?? 700) * 1.5, 0.16, 0.16, 0, 0.15), { family: 'swap' }),
  winded: () => one([breath(520, 300, 0.16, 0.3), breath(480, 260, 0.2, 0.3, 0.19)], { family: 'winded' }),
  finisher({ weapon }) {
    const hz = STEEL[weapon] ?? 700;
    return one([
      ...ring(hz, 0.4, 0.17, 0, 0.45), ...ring(hz * 1.5, 0.36, 0.14, 0.055, 0.45),
      { voice: 'noise', at: 0, length: 0.2, level: 0.34, attack: 0.09, filter: { type: 'bandpass', hz: hz * 1.2, to: hz * 4.4, q: 2 } },
    ], { family: 'swap' });
  },
  comboChanged({ count }) {
    const rank = COMBO.ranks.findIndex(({ from }) => from === count);
    return rank > 0 ? one(chime(['A4 D5', 'A4 D5 F5', 'D5 F5 A5 D6'][rank - 1] ?? 'D5 A5', 0.06, 0.2)) : null;
  },
  comboEnded: ({ count }) => (count < 5 ? null : one(chime(count < COMBO.ranks[2].from ? 'A4 F4 D4' : 'D5 A4 F4 D4', 0.07, 0.13, { long: 0.3 }))),
  powerCast: ({ power }, { luck }) => SPELLS[power] ? one(SPELLS[power](luck), { family: 'spell' }) : one([
    ...bell(pitch('D4'), 2.6, 0.34), ...bell(pitch('A4'), 2, 0.12, 0.09), ...choir(['D3', 'A3', 'D4', 'F#4', 'A4'], 0.02, 2.1, 0.13, 0.12),
    { voice: 'sine', at: 0, length: 0.5, level: 0.5, hz: 120, to: 42 }, { voice: 'noise', at: 0, length: 0.9, level: 0.35, attack: 0.08, filter: { type: 'bandpass', hz: 900, to: 5200, q: 0.8 }, wet: 0.4 },
  ], { hush: 1.6 }),
  flaskDrunk: () => one([
    ...[0, 0.13, 0.26].map((at, i): Note => ({ voice: 'sine', at, length: 0.09, level: 0.4, hz: 250 + i * 40, to: 520 + i * 60 })),
    ...chime('D5 F#5 A5 D6', 0.06, 0.13).map((n) => ({ ...n, at: n.at + 0.36 })),
  ]),
  // ---- The road
  pickedUp: ({ kind }) => one({ sparks: chime('A5 D6', 0.06, 0.2, { long: 0.25 }), flask: chime('F5 A5 C6', 0.07, 0.2), health: chime('D5 G5', 0.09, 0.24) }[kind], { family: 'pickup' }),
  thingHit: ({ thing, weapon, attack }, { luck }) => thing === 'chain' ? { ...clang(luck), family: 'wood' } : ({ ...impact({ kind: weapon === 'spear' ? 'pierce' : 'crush', on: 'wood', fit: 'plain', hold: Math.max(3, attacks.get(attack).hold), luck }), family: 'wood' }),
  // It parts, and what it held open breathes out for the last time.
  thingBroken: ({ thing }, { luck }) => thing === 'chain' ? one([...ring(520, 0.9, 0.34, 0, 0.5), ...rattle(luck, 7, 0.4, 0.1, 0.06), { voice: 'noise', at: 0, length: 0.06, level: 0.6, filter: { type: 'highpass', hz: 2600 } }, { voice: 'noise', at: 0.25, length: 1.3, level: 0.34, attack: 0.1, filter: { type: 'bandpass', hz: 900, to: 160, q: 0.8 }, wet: 0.4 }], { family: 'wood', hush: 0.8 }) : one(thing === 'glass' ? shatter(luck) : crash(luck, thing === 'cart' || thing === 'skiff' ? 1 : 0.3), { family: 'wood' }),
  sparksGained: (_, { luck }) => one(chime('D6 E6 A6', 0.045, 0.09 * about(luck), { long: 0.16 }).map((n) => ({ ...n, at: n.at + 0.45 })), { family: 'pickup' }),
  enemyEntered({ def, from }, { luck }) {
    // Out of the leaves.
    if (from === 'ground' && TIMBER[def]) return one([{ voice: 'noise', at: 0, length: 0.7, level: 0.24, attack: 0.2, filter: { type: 'lowpass', hz: 260, to: 900 }, wet: 0.2 }, ...snaps(luck, 6, 0.5, 0.24, TIMBER[def]!, 0.15)], { family: 'enter' });
    // Sand thrown off, and a hiss.
    if (from === 'ground' && VOICES[def]) return one([{ voice: 'noise', at: 0, length: 0.7, level: 0.26, attack: 0.15, filter: { type: 'lowpass', hz: 300, to: 1100 }, wet: 0.2 }, { voice: 'noise', at: 0.45, length: 0.4, level: 0.14, attack: 0.08, filter: { type: 'bandpass', hz: 3800, to: 2200, q: 2 }, wet: 0.2 }], { family: 'enter' });
    if (from === 'ground') return one([{ voice: 'noise', at: 0, length: 0.7, level: 0.24, attack: 0.2, filter: { type: 'lowpass', hz: 240, to: 520 }, wet: 0.2 }, ...clatter(luck, 6, 0.4, 0.2, { at: 0.2, low: 0.8, falling: false })], { family: 'enter' });
    // From far off, and the road shakes with it.
    if (from === 'above') return one([{ voice: 'sine', at: 0, length: 1.6, level: 0.5, hz: 44, to: 34, attack: 0.5, held: 0.5, wet: 0.4 }, { voice: 'noise', at: 0, length: 1.7, level: 0.4, attack: 0.6, held: 0.5, filter: { type: 'lowpass', hz: 460, to: 160 }, wet: 0.4 }, ...ring(260, 1, 0.07, 0.4, 0.6)], { family: 'enter' });
    // It pulls, and the wall lets go.
    if (from === 'bound') return one([...rattle(luck, 8, 0.7, 0.1), { voice: 'noise', at: 0.62, length: 0.4, level: 0.5, filter: { type: 'lowpass', hz: 1100, to: 180 }, wet: 0.25 }, { voice: 'triangle', at: 0.62, length: 0.25, level: 0.4, hz: 150, to: 60 }], { family: 'enter' });
    // The ground lets go of its roots, one by one, and then it stands up. It has to be heard by somebody who is looking the other way.
    if (from === 'hidden') return one([...creak(1.1, 1, 0.42), ...snaps(luck, 9, 0.9, 0.42, 0.9, 0.05), { voice: 'noise', at: 0, length: 1.2, level: 0.4, attack: 0.3, held: 0.4, filter: { type: 'lowpass', hz: 260, to: 620 }, wet: 0.25 }, { voice: 'horn', at: 0, length: 1.2, level: 0.14, attack: 0.5, held: 0.3, hz: 98, to: 131, wet: 0.4 }], { family: 'enter' });
    // Chains, and the weight of the bars.
    if (from === 'gate') {
      return one([
        ...Array.from({ length: 9 }, (_, i) => ring(300 * about(luck, 0.12), 0.09, 0.1, i * 0.1, 0.25)).flat(),
        { voice: 'noise', at: 0, length: 1, level: 0.22, attack: 0.1, held: 0.6, filter: { type: 'lowpass', hz: 320, to: 200 }, wet: 0.3 },
        { voice: 'triangle', at: 0.95, length: 0.2, level: 0.4, hz: 130, to: 52, wet: 0.4 },
      ], { family: 'enter' });
    }
    // Leaves come down, where nothing has moved for a hundred years.
    if (from === 'rooted') return one([{ voice: 'noise', at: 0.5, length: 1.6, level: 0.2, attack: 0.7, held: 0.3, filter: { type: 'bandpass', hz: 2600, to: 4200, q: 0.7 }, wet: 0.5 }, ...bends(luck, 1.6, 0.3, 0.7).map((n) => ({ ...n, at: n.at + 0.6 })), { voice: 'choir', at: 1.1, length: 1.4, level: 0.12, hz: pitch('D4'), to: pitch('E4'), attack: 0.8, held: 0.2, wet: 0.8 }], { family: 'enter' });
    // A great heart, and the chains stirring.
    if (from === 'seat') return one([
      { voice: 'sine', at: 0, length: 0.3, level: 0.5, hz: 62, to: 40, wet: 0.4 }, { voice: 'sine', at: 0.26, length: 0.34, level: 0.4, hz: 58, to: 36, wet: 0.4 },
      { voice: 'choir', at: 0.2, length: 1.6, level: 0.14, hz: pitch('D3'), to: pitch('Eb3'), attack: 0.8, held: 0.4, wet: 0.8 },
      ...rattle(luck, 8, 0.7, 0.08, THRONE.wakes / 60),
    ], { family: 'enter' });
    // From a wall it is heard on its way down, and from a side by its feet.
    return from === 'wall' ? one([breath(500, 1400, 0.45, 0.2)], { family: 'enter' }) : null;
  },
  encounterBegan: ({ boss }) => one([
    { voice: 'sine', at: 0, length: 0.7, level: 0.55, hz: 95, to: 42, wet: 0.4 }, { voice: 'triangle', at: 0, length: 0.4, level: 0.22, hz: 190, to: 80, wet: 0.4 },
    ...(boss ? [{ voice: 'horn', at: 0.25, length: 2, level: 0.4, hz: pitch('D2'), attack: 0.3, held: 0.9, wet: 0.6 }, { voice: 'horn', at: 0.25, length: 2, level: 0.3, hz: pitch('Eb3'), attack: 0.6, held: 0.9, wet: 0.6 }] satisfies Note[] : []),
  ]),
  encounterCleared: () => one(choir(['D3', 'A3', 'D4'], 0.1, 1.5, 0.12, 0.3)),
  // The end of the fight has said it.
  screenUnlocked: null,
  // Leaves, and then it is very quiet.
  wentAside: ({ back }) => one([breath(back ? 900 : 600, back ? 1800 : 240, 0.9, 0.24), ...(back ? [] : choir(['D3', 'Ab3'], 0.4, 2, 0.08, 0.7))], { hush: 1.5 }),
  standReached: () => one([...bell(pitch('A3'), 2.2, 0.22), ...choir(['A3', 'D4', 'E4'], 0.1, 2, 0.1)], { hush: 1.6 }),
  beaconLit: () => one([breath(300, 1500, 1.1, 0.3), { voice: 'noise', at: 0.1, length: 1.6, level: 0.16, attack: 0.3, filter: { type: 'lowpass', hz: 900, to: 300 }, wet: 0.3 }, ...PHRASES.beacon.notes], { phrase: true, hush: 4.5 }),
  roarStarted: ({ who, windup }, { luck, state }) => isOak(who, state) ? one([...bends(luck, windup / 60, 0.4, 0.55), breath(240, 900, windup / 60, 0.3)], { family: 'roar', hush: 2.6 }) : one([breath(300, 900, windup / 60, 0.34)], { family: 'roar' }),
  // At a new phase `bossPhase` is the louder of the two, and is all that is heard.
  roared({ who }, { luck, state }) {
    const f = state?.fighters.find((each) => each.id === who);
    if (f?.def === 'skarn') return f.phase > 1 ? null : one(groan(1.6, 0.55), { hush: 1.4, family: 'roar' });
    if (f?.def === 'harrowroot') return f.phase > 1 ? null : one(oak(luck, 1.6, 0.5), { hush: 1, family: 'roar' });
    return f && f.phase > 1 ? null : one(voiceOf(f?.def)(66, 1.3, 0.42), { hush: 0.9, family: 'roar' });
  },
  bossPhase: ({ who }, { luck, state }) => isOak(who, state) ? one([...oak(luck, 1.9, 0.6), ...slam(1, luck).notes, ...crash(luck, 1)], { hush: 1.4 }) : one(isMountain(who, state) ? [...groan(2, 0.6), ...ring(330, 1.2, 0.12, 0.2)] : [...voiceOf(state?.fighters.find((f) => f.id === who)?.def)(62, 1.7, 0.5), { voice: 'sine', at: 0, length: 1, level: 0.6, hz: 90, to: 34 }], { hush: 1.2 }),
  stageCleared: () => PHRASES.free,
  // ---- Falling
  playerFell: () => one([...bell(pitch('D3'), 1.8, 0.32), { voice: 'triangle', at: 0, length: 0.5, level: 0.36, hz: 220, to: 70, wet: 0.3 }], { hush: 1.2 }),
  gotUp: () => one([...chime('D4 A4 D5', 0.1, 0.24, { long: 0.7 }), ...choir(['D4', 'A4'], 0.1, 1, 0.1)]),
  raised: () => one([...chime('D4 F#4 A4 D5', 0.09, 0.24, { long: 0.8 }), ...choir(['D4', 'F#4', 'A4'], 0.1, 1.2, 0.1)]),
  sparksDropped: () => one(chime('A5 F5 D5 A4', 0.08, 0.13)),
  sparksReclaimed: () => one([...chime('D5 F5 A5 C6 D6', 0.07, 0.2, { long: 0.6 }), ...choir(['D4', 'A4'], 0.15, 1.1, 0.09)], { hush: 1 }),
  sparksLost: () => one(chime('F4 E4 D4', 0.16, 0.14, { long: 0.8 })),
  allFell: () => PHRASES.fell,
  returnedToBeacon: () => one(bell(pitch('A4'), 1.6, 0.16)),
  playerJoined: () => one(chime('D5 A5 D6', 0.09, 0.22)),
  playerLeft: () => one(chime('D6 A5 D5', 0.09, 0.16)),
  // ---- Menus
  menuMoved: () => one([{ voice: 'triangle', at: 0, length: 0.08, level: 0.3, hz: 520, to: 470 }, { voice: 'noise', at: 0, length: 0.02, level: 0.12, filter: { type: 'bandpass', hz: 2600, q: 2 } }], { family: 'menu' }),
  menuChosen: () => one([...ring(740, 0.35, 0.12), { voice: 'triangle', at: 0, length: 0.14, level: 0.3, hz: 294 }], { family: 'menu' }),
  menuBack: () => one([{ voice: 'triangle', at: 0, length: 0.12, level: 0.26, hz: 330, to: 220 }], { family: 'menu' }),
  // The music changes with it.
  phaseChanged: null,
  handChanged: ({ weapon }) => one(ring(STEEL[weapon] ?? 700, 0.5, 0.2, 0, 0.3), { family: 'swap' }),
  // Hammer on steel, three times, and it rings a little higher for each step.
  weaponTempered: ({ weapon, times }) => one([0, 0.16, 0.34].flatMap((at, i) => [...ring((STEEL[weapon] ?? 700) * (1 + 0.06 * times) * (i === 2 ? 1.5 : 1), i === 2 ? 1.2 : 0.3, 0.2, at, 0.4), { voice: 'noise', at, length: 0.04, level: 0.4, filter: { type: 'highpass', hz: 3000 } } satisfies Note]), { hush: 1 }),
  sparksWanted: () => one([{ voice: 'triangle', at: 0, length: 0.16, level: 0.28, hz: 196, to: 147 }], { family: 'menu' }),
  giftGiven: ({ weapon }) => one([...ring((STEEL[weapon] ?? 700) / 2, 1.4, 0.16, 0, 0.5), ...bell(pitch('D4'), 2, 0.2, 0.08), ...choir(['D4', 'F#4', 'A4'], 0.15, 1.5, 0.1)], { hush: 1.5 }),
  lastBeaconLit: () => PHRASES.dawn,
  wheelTurned: () => one([...bell(pitch('D3'), 3, 0.28), ...bell(pitch('A3'), 2.6, 0.18, 0.7), ...choir(['D3', 'A3', 'E4'], 0.5, 2.4, 0.1)], { hush: 2.5 }),
};

/** The same for what is only seen (`src/watch.ts`). */
export const SIGHTS: Cues<Sight> = {
  swing({ who, attack, weapon, size }, { luck, state }) {
    if (attack.id === 'emberling.bite') return teeth(luck);
    if (!weapon && attack.kind === 'fire') return one(breathing(luck), { family: 'blaze' });
    const sound = swish(weapon, size, luck);
    // A chain is heard link by link as it runs out.
    const f = state?.fighters.find((each) => each.id === who);
    return f && fighters.get(f.def).bound ? { ...sound, notes: [...sound.notes, ...rattle(luck, 6, 0.16, 0.1)] } : sound;
  },
  slam: ({ size }, { luck }) => (size < 0.4 ? null : slam(size, luck)),
  footfall({ who, team, heavy }, { luck, state }) {
    if (heavy) return one([{ voice: 'sine', at: 0, length: 0.22, level: 0.4, hz: 80, to: 36 }, { voice: 'noise', at: 0, length: 0.12, level: 0.2, filter: { type: 'lowpass', hz: 420, to: 120 } }], { family: 'giant' });
    const by = about(luck, 0.18);
    // Twigs on dead leaves.
    const timber = TIMBER[defOf(who, state) ?? ''];
    if (timber) return one([...snaps(luck, 1, 0.01, 0.08 + 0.2 * timber, timber), ...(timber > 0.9 ? [{ voice: 'sine', at: 0, length: 0.16, level: 0.3, hz: 78, to: 40 } satisfies Note] : [])], { family: 'step' });
    // Claws in the sand.
    if (team === 'crown' && isBeast(state, who)) return one([{ voice: 'noise', at: 0, length: 0.05, level: 0.1, filter: { type: 'bandpass', hz: 1500 * by, q: 1.6 } }, { voice: 'triangle', at: 0, length: 0.03, level: 0.06, hz: 300 * by, to: 200 }], { family: 'step' });
    // Boots, or bare bone.
    return team === 'elves'
      ? one([{ voice: 'noise', at: 0, length: 0.06, level: 0.12, filter: { type: 'bandpass', hz: 480 * by, q: 1.2 } }, { voice: 'noise', at: 0.015, length: 0.04, level: 0.05, filter: { type: 'highpass', hz: 3000 } }], { family: 'step' })
      : one([{ voice: 'triangle', at: 0, length: 0.04, level: 0.09, hz: 900 * by, to: 700 }], { family: 'bone step' });
  },
  // Earth that lets go of a root as thick as a man: a crack, a tearing, and clods coming down.
  ripped: ({ size }, { luck }) => one([...slam(0.5 + 0.5 * size, luck).notes, ...crash(luck, size), { voice: 'noise', at: 0, length: 0.4 + 0.4 * size, level: 0.5, attack: 0.04, filter: { type: 'bandpass', hz: 420, to: 1300, q: 0.8 }, wet: 0.2 }], { family: 'ripped' }),
  hoof: ({ hard }, { luck }) => one([
    { voice: 'triangle', at: 0, length: 0.09, level: hard ? 0.5 : 0.24, hz: (hard ? 150 : 210) * about(luck, 0.12), to: 70 },
    { voice: 'noise', at: 0, length: 0.05, level: hard ? 0.34 : 0.14, filter: { type: 'lowpass', hz: hard ? 900 : 1300, to: 200 } },
  ], { family: 'hoof' }),
  // He breathes in, and out: a wind that smells of fire. The nearer, the louder.
  breath: ({ near }) => one([breath(180, 420, 1.5, 0.12 + 0.2 * near), breath(520, 150, 1.9, 0.16 + 0.26 * near, 1.5), { voice: 'choir', at: 1.5, length: 1.7, level: 0.04 + 0.05 * near, hz: 98, to: 82, attack: 0.6, held: 0.5, wet: 0.9 }], { family: 'breath' }),
  heart: ({ near }) => one([[0, 1], [0.27, 0.7]].flatMap(([at, by]): Note[] => [{ voice: 'sine', at, length: 0.26, level: (0.12 + 0.6 * near) * by, hz: 74, to: 40, wet: 0.3 }, { voice: 'triangle', at, length: 0.14, level: (0.05 + 0.24 * near) * by, hz: 170, to: 90, wet: 0.3 }, { voice: 'noise', at, length: 0.09, level: (0.05 + 0.16 * near) * by, filter: { type: 'lowpass', hz: 700, to: 200 }, wet: 0.3 }]), { family: 'heart' }),
  landed: ({ who, heavy, team }, { luck, state }) => (isMountain(who, state) ? one([...slam(1, luck).notes, ...crash(luck, 0.7)], { family: 'landed', hush: 0.6 }) : one([
    { voice: 'sine', at: 0, length: 0.2, level: heavy ? 0.7 : 0.4, hz: 110, to: 45 },
    { voice: 'noise', at: 0, length: 0.14, level: 0.32, filter: { type: 'lowpass', hz: 700, to: 160 } },
    ...(team === 'crown' && !heavy && !isBeast(state, who) ? clatter(luck, 4, 0.12, 0.22) : []),
  ], { family: 'landed' })),
  // Two calls, the second higher and longer. Nobody on this road has a horn.
  // Three small bells, as somebody might hum to themselves.
  lured: () => one(chime('E6 B5 D6', 0.16, 0.05, { long: 0.9 }), { family: 'pickup' }),
  farHorn: () => one([
    ...([[0, 1.1, 'D3', 0.16], [1.0, 2.6, 'A3', 0.2]] as const).flatMap(([at, length, name, level]): Note[] => [
      { voice: 'horn', at, length, level, hz: pitch(name) * 0.985, to: pitch(name), attack: 0.3, held: length * 0.4, filter: { type: 'lowpass', hz: 900 }, wet: 0.9 },
      { voice: 'horn', at: at + 0.02, length, level: level * 0.4, hz: pitch(name) / 2, attack: 0.4, held: length * 0.4, filter: { type: 'lowpass', hz: 500 }, wet: 0.9 },
    ]),
  ], { hush: 4 }),
  // Two thumps, far down, with enough above them for a small speaker.
  heartbeat: () => one([[0, 1], [0.2, 0.6]].flatMap(([at, by]): Note[] => [
    { voice: 'sine', at, length: 0.3, level: 0.34 * by, hz: 74, to: 38, attack: 0.012, wet: 0.35 },
    { voice: 'triangle', at, length: 0.16, level: 0.13 * by, hz: 190, to: 84, attack: 0.012, wet: 0.35 },
    { voice: 'noise', at, length: 0.07, level: 0.07 * by, filter: { type: 'lowpass', hz: 620, to: 200 }, wet: 0.3 },
  ]), { family: 'heartbeat' }),
  // Felt more than heard. The knock over it is for speakers that cannot play the rest.
  tremor: ({ size }) => one([{ voice: 'sine', at: 0, length: 1.3, level: 0.5 * size, hz: 62, to: 28, attack: 0.03, wet: 0.6 }, { voice: 'triangle', at: 0, length: 0.5, level: 0.22 * size, hz: 128, to: 66, wet: 0.6 }, { voice: 'noise', at: 0.05, length: 1.2, level: 0.13 * size, attack: 0.1, filter: { type: 'lowpass', hz: 340, to: 90 }, wet: 0.5 }], { family: 'tremor' }),
  stirred: ({ near }, { luck }) => one(clatter(luck, 2 + Math.round(3 * near), 0.1, 0.12 + 0.16 * near), { family: 'stir' }),
};
