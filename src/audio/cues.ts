import type { AudioKit, CueTable } from './types';

/** A tone that dies away. */
export function beep({ ctx, effects }: AudioKit, { from, to = from, length, level, type = 'square' }: { from: number; to?: number; length: number; level: number; type?: OscillatorType }): void {
  const now = ctx.currentTime;
  const tone = ctx.createOscillator();
  const gain = ctx.createGain();
  tone.type = type;
  tone.frequency.setValueAtTime(from, now);
  tone.frequency.exponentialRampToValueAtTime(to, now + length);
  gain.gain.setValueAtTime(level, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + length);
  tone.connect(gain).connect(effects);
  tone.start(now);
  tone.stop(now + length);
}

// PLACEHOLDER: one beep. Hits and sound (M1) makes the rest.
export const cues: CueTable = {
  hit: (kit, { fit }) => beep(kit, { from: fit === 'right' ? 330 : 220, to: 70, length: 0.12, level: 0.25 }),
};
