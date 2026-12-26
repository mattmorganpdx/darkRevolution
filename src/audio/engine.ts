import type { Bus } from '../core/bus';
import type { Options } from '../core/types';
import { cues } from './cues';
import type { AudioEngine, AudioKit, Cue, GameEvent } from './types';

export function createAudio(bus: Bus<GameEvent>, options: () => Options): AudioEngine {
  let running: { kit: AudioKit; volumes: Record<keyof Options['volume'], GainNode> } | null = null;

  const applyOptions = () => {
    if (!running) return;
    const { volume } = options();
    for (const which of ['master', 'effects', 'music'] as const) running.volumes[which].gain.value = volume[which];
  };

  bus.onAny((event) => {
    if (running) (cues[event.type] as Cue<GameEvent['type']> | undefined)?.(running.kit, event);
  });

  return {
    applyOptions,
    start() {
      if (running) {
        if (running.kit.ctx.state === 'suspended') void running.kit.ctx.resume();
        return;
      }
      if (typeof AudioContext === 'undefined') return;
      const ctx = new AudioContext();
      const volumes = { master: ctx.createGain(), effects: ctx.createGain(), music: ctx.createGain() };
      volumes.effects.connect(volumes.master);
      volumes.music.connect(volumes.master);
      volumes.master.connect(ctx.destination);
      running = { kit: { ctx, effects: volumes.effects, music: volumes.music }, volumes };
      applyOptions();
    },
  };
}
