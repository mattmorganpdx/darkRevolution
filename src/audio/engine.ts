import type { Bus } from '../core/bus';
import type { Options } from '../core/types';
import type { SimState } from '../sim/types';
import { createSoundtrack, type Soundtrack } from './soundtrack';
import type { AudioEngine, GameEvent } from './types';

/** `state` is of the game on the road, if there is one. */
export function createAudio(bus: Bus<GameEvent>, options: () => Options, state: () => SimState | null): AudioEngine {
  let live: { ctx: AudioContext; track: Soundtrack } | null = null;
  let hidden = false;
  const awake = () => live && !hidden && live.ctx.state === 'running';

  bus.onAny((event) => {
    if (awake()) live!.track.hear(event, state(), live!.ctx.currentTime);
  });

  return {
    applyOptions: () => live?.track.volumes(options().volume),
    start() {
      if (!live) {
        if (typeof AudioContext === 'undefined') return;
        const ctx = new AudioContext({ latencyHint: 'interactive' });
        live = { ctx, track: createSoundtrack(ctx, options().volume) };
      }
      if (!hidden && live.ctx.state !== 'running') void live.ctx.resume();
    },
    look(now, phase) {
      if (awake()) live!.track.look(now, phase, live!.ctx.currentTime);
    },
    hide(is) {
      hidden = is;
      if (live) void (hidden ? live.ctx.suspend() : live.ctx.resume());
    },
  };
}
