import { isRecord, type Store } from './storage';
import type { Options } from './types';

export const OPTIONS_VERSION = 1;

export const defaultOptions = (): Options => ({ volume: { master: 0.8, effects: 1, music: 0.7 }, shake: 1, lessFlashing: false });

const share = (v: unknown, otherwise: number) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : otherwise);

/** From whatever was stored. What is missing or makes no sense is as at first. */
export function readOptions(raw: unknown): Options {
  const first = defaultOptions();
  if (!isRecord(raw)) return first;
  const volume = isRecord(raw.volume) ? raw.volume : {};
  return {
    volume: { master: share(volume.master, first.volume.master), effects: share(volume.effects, first.volume.effects), music: share(volume.music, first.volume.music) },
    shake: share(raw.shake, first.shake),
    lessFlashing: raw.lessFlashing === true,
  };
}

export function loadOptions(store: Store): Options {
  const kept = store.read('options');
  return readOptions(kept?.version === OPTIONS_VERSION ? kept.data : null);
}
export const storeOptions = (store: Store, options: Options): void => store.write('options', OPTIONS_VERSION, options);
