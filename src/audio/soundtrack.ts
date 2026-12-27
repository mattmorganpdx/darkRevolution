// Everything heard, for a context and a clock given from outside: the live one in the game, a rendered one in `pnpm audio-check`.
import type { Options, Phase } from '../core/types';
import { fighters } from '../data/fighters';
import { stages } from '../data/stages';
import { VIEW } from '../data/tuning';
import type { Point, SimState } from '../sim/types';
import { createWatch } from '../watch';
import { CUES, SIGHTS, type Hearing } from './cues';
import { createMixer, type Channel, type Playing } from './mixer';
import { wantedMusic, type Track } from './music';
import { louder, type Sound } from './notes';
import type { GameEvent } from './types';

/** Seconds the music is written ahead of the clock. */
const AHEAD = 0.5;
const FADES = { in: 0.6, out: 0.9 };
/** The same sound again within so many seconds is the same moment. */
const AT_ONCE = 0.05;
/** How loud the second, the third and so on of one moment are. After those, nothing. */
const CROWD = [1, 0.55, 0.35, 0.22];
/** With more notes than this sounding, whatever is least missed is left out. */
const MOST_NOTES = 150;
const MINOR = ['step', 'bone step', 'hoof', 'stir', 'pickup', 'swish'];

export interface Soundtrack {
  hear(event: GameEvent, state: SimState | null, t: number): void;
  /** Once a frame: what is only seen, and what the music should be. */
  look(state: SimState | null, phase: Phase, t: number): void;
  volumes(volume: Options['volume']): void;
}

export function createSoundtrack(ctx: BaseAudioContext, volume: Options['volume'], { luck = Math.random, open = false }: { luck?: () => number; open?: boolean } = {}): Soundtrack {
  const mixer = createMixer(ctx, volume, { open });
  let watch = createWatch();
  let watched: number | null = null;
  const moments = new Map<string, { t: number; count: number }>();
  const warnings = new Map<number, Playing>();
  let sounding: Array<{ end: number; count: number }> = [];

  let deck: { track: Track; bar: number; next: number; channel: Channel; playing: Playing[] } | null = null;
  let leaving: Array<{ channel: Channel; at: number }> = [];
  let level = 1;
  let step = 1;
  let bossFell = false;
  let bossPlays = false;

  const crowd = (family: string | undefined, t: number): number => {
    if (!family) return 1;
    const was = moments.get(family);
    const count = was && t - was.t < AT_ONCE ? was.count + 1 : 0;
    moments.set(family, { t: count ? was!.t : t, count });
    return CROWD[count] ?? 0;
  };

  const make = (sound: Sound | null, t: number, at: Point | null, state: SimState | null) => {
    if (!sound) return;
    sounding = sounding.filter((s) => s.end > t);
    const busy = sounding.reduce((sum, s) => sum + s.count, 0) > MOST_NOTES;
    if (busy && MINOR.includes(sound.family ?? '')) return;
    const loud = crowd(sound.family, t);
    if (!loud) return;
    const pan = at && state ? Math.max(-0.6, Math.min(0.6, ((at.x - state.stage.scroll) / VIEW.width - 0.5) * 1.3)) : 0;
    const playing = mixer.play(loud < 1 ? louder(sound.notes, loud) : sound.notes, t, sound.phrase ? mixer.phrases : mixer.effects, pan);
    sounding.push({ end: playing.end, count: sound.notes.length });
    if (sound.hush) mixer.hush(t, sound.hush);
    if (sound.family === 'warning' && sound.of !== undefined) warnings.set(sound.of, playing);
  };

  /** A blow that will not come is not warned of any longer. */
  const callOff = (who: number, t: number) => {
    const playing = warnings.get(who);
    warnings.delete(who);
    if (playing && playing.end > t) playing.stop(t, 0.06);
  };

  const fade = (params: Channel, from: number, to: number, t: number, seconds: number) => {
    for (const { gain } of [params.dry, params.wet]) {
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(from, t);
      gain.linearRampToValueAtTime(to, t + seconds);
    }
  };
  const conduct = (state: SimState | null, phase: Phase, t: number) => {
    leaving = leaving.filter(({ channel, at }) => {
      if (at > t) return true;
      channel.dry.disconnect();
      channel.wet.disconnect();
      return false;
    });
    const wanted = wantedMusic(phase, state, bossFell);
    const boss = bossPlays;
    bossPlays = !!state?.stage.encounter && phase === 'stage' && wanted.track !== null && !!stages.get(state.stage.id).encounters.find((e) => e.id === state.stage.encounter?.id)?.boss;
    if (wanted.track !== (deck?.track ?? null)) {
      if (deck) {
        fade(deck.channel, level, 0, t, FADES.out);
        for (const p of deck.playing) if (p.end > t + FADES.out) p.stop(t + FADES.out, 0.02);
        leaving.push({ channel: deck.channel, at: t + FADES.out + 0.1 });
      }
      deck = null;
      if (wanted.track) {
        const channel = mixer.channel(0);
        // Whatever has just been said is let finish: the boss's drums come in at once, the rest wait a little.
        const wait = bossPlays && !boss ? 0.15 : 0.6;
        fade(channel, 0, wanted.level, t, FADES.in);
        deck = { track: wanted.track, bar: 0, next: t + wait, channel, playing: [] };
      }
    } else if (deck && wanted.level !== level) fade(deck.channel, level, wanted.level, t, 0.25);
    level = wanted.level;
    if (!deck) return;
    deck.playing = deck.playing.filter((p) => p.end > t);
    // After a stall it goes on from here, and does not catch up.
    if (deck.next < t) deck.next = t + 0.05;
    while (deck.next < t + AHEAD) {
      const { notes, seconds } = deck.track.write(deck.bar++, step, luck);
      deck.playing.push(mixer.play(notes, deck.next, deck.channel));
      deck.next += seconds;
    }
  };

  const hearing = (state: SimState | null): Hearing => ({ luck, state });
  return {
    hear(event, state, t) {
      switch (event.type) {
        case 'encounterBegan':
        case 'returnedToBeacon':
          [bossFell, step] = [false, 1];
          break;
        case 'phaseChanged':
          // Another game, or none.
          if (!state || (event.to === 'stage' && event.from !== 'paused')) [bossFell, step] = [false, 1];
          break;
        case 'bossPhase':
          step = event.phase;
          break;
        case 'died':
          if (fighters.get(event.def).boss) bossFell = true;
          callOff(event.who, t);
          break;
        case 'staggered':
        case 'knockedDown':
          callOff(event.who, t);
          break;
        default:
      }
      const cue = CUES[event.type] as ((e: GameEvent, h: Hearing) => Sound | null) | null;
      make(cue?.(event, hearing(state)) ?? null, t, 'at' in event ? event.at : null, state);
    },
    look(state, phase, t) {
      if (state && phase === 'stage') {
        // Another game than the one before.
        if (watched !== null && state.step < watched) watch = createWatch();
        watched = state.step;
        for (const sight of watch.look(state)) {
          const cue = SIGHTS[sight.type] as (s: typeof sight, h: Hearing) => Sound | null;
          make(cue(sight, hearing(state)), t, sight.at, state);
        }
      }
      conduct(state, phase, t);
    },
    volumes: (next) => mixer.volumes(next),
  };
}

