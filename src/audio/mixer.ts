// Plays notes. Works on a live context and on an offline one, for `pnpm audio-check`.
import type { Options } from '../core/types';
import type { Note } from './notes';

/** How loud each is with every volume at full. Music lies well under the effects. */
export const MIX = { effects: 0.86, music: 0.25, phrases: 0.66, hall: 0.8 };
const HALL = 2.2;
/** Ramps that fall evenly to the ear cannot reach nothing. */
const SILENT = 0.0001;
/** Seconds for a volume to settle, so that it does not click. */
const SETTLE = 0.03;

export interface Playing {
  end: number;
  /** Lets it go within `fade` seconds from `t`. */
  stop(t: number, fade: number): void;
}
export interface Channel {
  dry: GainNode;
  wet: GainNode;
}
export interface Mixer {
  readonly ctx: BaseAudioContext;
  readonly effects: Channel;
  /** What nothing hushes: the phrases that go with the large words. They are as loud as the music volume says. */
  readonly phrases: Channel;
  /** A way into the music of its own, that starts silent if `from` is 0. */
  channel(from?: number): Channel;
  play(notes: readonly Note[], t: number, into: Channel, pan?: number): Playing;
  hush(t: number, seconds: number): void;
  volumes(volume: Options['volume'], t?: number): void;
}

function noise(ctx: BaseAudioContext, seconds: number, seed: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let s = seed;
  for (let i = 0; i < data.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    data[i] = s / 2 ** 31;
  }
  return buffer;
}

/** The echo of a stone valley. */
function hall(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(2, Math.ceil(HALL * ctx.sampleRate), ctx.sampleRate);
  for (const side of [0, 1]) {
    const data = buffer.getChannelData(side);
    data.set(noise(ctx, HALL, 99 + side).getChannelData(0));
    let dull = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length;
      dull += (data[i] - dull) * (0.55 * (1 - t) ** 2 + 0.05);
      data[i] = i < 0.015 * ctx.sampleRate ? 0 : dull * Math.exp(-5.5 * t) * (1 - t);
    }
  }
  return buffer;
}

/** Untouched up to 0.7, then bent so that nothing gets to 1. */
function ceiling(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const x = i / 1024 - 1;
    const over = Math.max(0, Math.abs(x) - 0.7);
    curve[i] = Math.sign(x) * (Math.min(Math.abs(x), 0.7) + 0.25 * Math.tanh(over / 0.25));
  }
  return curve;
}

/** `open` leaves the ceiling off, to measure how much it has to do. */
export function createMixer(ctx: BaseAudioContext, volume: Options['volume'], { open = false } = {}): Mixer {
  const gain = (value: number, to?: AudioNode) => {
    const node = ctx.createGain();
    node.gain.value = value;
    if (to) node.connect(to);
    return node;
  };
  const master = gain(1);
  const press = ctx.createDynamicsCompressor();
  for (const [param, value] of [[press.threshold, -12], [press.knee, 10], [press.ratio, 8], [press.attack, 0.005], [press.release, 0.16]] as const) param.value = value;
  // Browsers turn up what they have pressed down. This takes it off again.
  const trim = gain(0.49);
  master.connect(press).connect(trim);
  if (open) trim.connect(ctx.destination);
  else {
    const lid = ctx.createWaveShaper();
    lid.curve = ceiling();
    trim.connect(lid).connect(ctx.destination);
  }
  const echo = ctx.createConvolver();
  echo.buffer = hall(ctx);
  echo.connect(gain(MIX.hall, master));

  const pair = (dry: AudioNode, wet: AudioNode, value = 1): Channel => ({ dry: gain(value, dry), wet: gain(value, wet) });
  const effects = pair(master, echo);
  const phrases = pair(master, echo);
  const music = pair(master, echo);
  const hushed = pair(music.dry, music.wet);
  const both = ({ dry, wet }: Channel) => [dry.gain, wet.gain];

  const hiss = noise(ctx, 2, 7);
  const waves = new Map<string, PeriodicWave>();
  /** Harmonics by number, from 1. */
  const wave = (id: string, levels: (n: number) => number): PeriodicWave => {
    let made = waves.get(id);
    if (!made) {
      const parts = Float32Array.from({ length: 25 }, (_, n) => (n ? levels(n) : 0));
      waves.set(id, (made = ctx.createPeriodicWave(new Float32Array(25), parts)));
    }
    return made;
  };
  const bump = (hz: number, middle: number, wide: number) => Math.exp(-(((hz - middle) / wide) ** 2));

  const tone = (note: Note, t: number, end: number): OscillatorNode => {
    const osc = ctx.createOscillator();
    const hz = note.hz ?? 220;
    if (note.voice === 'horn') osc.setPeriodicWave(wave('horn', (n) => 1 / n ** 1.15));
    else if (note.voice === 'choir') osc.setPeriodicWave(wave(`choir${Math.round(hz)}`, (n) => (0.12 + bump(n * hz, 560, 220) + 0.55 * bump(n * hz, 980, 240) + 0.12 * bump(n * hz, 2600, 420)) / n ** 0.5));
    else osc.type = note.voice as OscillatorType;
    osc.frequency.setValueAtTime(hz, t);
    if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, end);
    return osc;
  };

  /** A filter leaves little of a hiss. This gives back what it takes, so that `level` means the same for all of them. */
  const restored = ({ voice, filter }: Note): number => {
    if (voice !== 'noise' || !filter || filter.type === 'highpass') return 1;
    const middle = Math.sqrt(filter.hz * (filter.to ?? filter.hz));
    const wide = filter.type === 'bandpass' ? (middle / (filter.q ?? 0.7)) * 1.5 : middle * 1.2;
    return Math.min(4.5, Math.max(1, Math.sqrt(9000 / wide)));
  };

  const start = (note: Note, t: number, out: AudioNode): AudioScheduledSourceNode[] => {
    const end = t + note.length;
    const level = note.level * restored(note);
    const env = gain(0, out);
    const attack = Math.min(note.attack ?? 0.002, note.length * 0.8);
    if (note.held === undefined) {
      env.gain.setValueAtTime(SILENT, t);
      env.gain.exponentialRampToValueAtTime(Math.max(SILENT, level), t + attack);
      env.gain.exponentialRampToValueAtTime(SILENT, end);
    } else {
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(level, t + attack);
      env.gain.setValueAtTime(level, Math.max(t + attack, end - note.held));
      env.gain.linearRampToValueAtTime(0, end);
    }
    let into: AudioNode = env;
    // Brass opens up as it is blown harder.
    const filter = note.filter ?? (note.voice === 'horn' ? { type: 'lowpass' as const, hz: (note.hz ?? 220) * 2, to: (note.hz ?? 220) * 6, q: 0.8 } : null);
    if (filter) {
      const pass = ctx.createBiquadFilter();
      pass.type = filter.type;
      pass.Q.value = filter.q ?? 0.7;
      pass.frequency.setValueAtTime(filter.hz, t);
      if (filter.to) pass.frequency.exponentialRampToValueAtTime(filter.to, note.filter ? end : t + Math.min(note.length, attack * 1.5 + 0.05));
      pass.connect(env);
      into = pass;
    }
    if (note.voice === 'noise') {
      const source = ctx.createBufferSource();
      source.buffer = hiss;
      source.loop = true;
      source.connect(into);
      // From another place each time, so that two are never the same.
      source.start(t, (t * 7.3) % 2);
      source.stop(end);
      return [source];
    }
    const sources = [tone(note, t, end)];
    if (note.voice === 'choir' || note.voice === 'horn') {
      const other = tone(note, t, end);
      sources[0].detune.value = -6;
      other.detune.value = 6;
      sources.push(other);
    }
    for (const source of sources) {
      // Two of them are as loud as one.
      source.connect(sources.length > 1 ? gain(0.5, into) : into);
      source.start(t);
      source.stop(end);
    }
    return sources;
  };

  const mixer: Mixer = {
    ctx,
    effects,
    phrases,
    channel: (from = 1) => pair(hushed.dry, hushed.wet, from),
    play(notes, t, into, pan = 0) {
      const side = pan ? ctx.createStereoPanner() : null;
      if (side) side.pan.value = pan;
      const out = gain(1);
      if (side) {
        out.connect(side);
        side.connect(into.dry);
      } else out.connect(into.dry);
      const sends = new Map<number, GainNode>();
      const sources = notes.flatMap((note) => {
        const wet = note.wet ?? 0;
        if (!wet) return start(note, t + note.at, out);
        let send = sends.get(wet);
        if (!send) {
          send = gain(1, out);
          const share = gain(wet, into.wet);
          send.connect(share);
          sends.set(wet, send);
        }
        return start(note, t + note.at, send);
      });
      let left = sources.length;
      for (const source of sources) {
        source.onended = () => {
          if (--left) return;
          out.disconnect();
          side?.disconnect();
          for (const send of sends.values()) send.disconnect();
        };
      }
      return {
        end: t + Math.max(0, ...notes.map((n) => n.at + n.length)),
        stop(at, fade) {
          for (const node of [out, ...sends.values()]) {
            node.gain.setValueAtTime(1, at);
            node.gain.linearRampToValueAtTime(0, at + fade);
          }
          for (const source of sources) source.stop(at + fade);
        },
      };
    },
    hush(t, seconds) {
      for (const param of both(hushed)) {
        param.cancelScheduledValues(t);
        param.setTargetAtTime(0.25, t, 0.05);
        param.setTargetAtTime(1, t + seconds, 0.4);
      }
    },
    volumes(next, t = ctx.currentTime) {
      const set = (channel: Channel, value: number) => {
        for (const param of both(channel)) param.setTargetAtTime(value, t, SETTLE);
      };
      master.gain.setTargetAtTime(next.master, t, SETTLE);
      set(effects, MIX.effects * next.effects);
      set(music, MIX.music * next.music);
      set(phrases, MIX.phrases * next.music);
    },
  };
  // At once, the first time.
  master.gain.value = volume.master;
  for (const [channel, value] of [[effects, MIX.effects * volume.effects], [music, MIX.music * volume.music], [phrases, MIX.phrases * volume.music]] as const) for (const param of both(channel)) param.value = value;
  return mixer;
}

