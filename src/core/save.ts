import { isRecord, type Store } from './storage';
import type { BestResult, SaveData } from './types';

export const SAVE_VERSION = 1;

export const newSave = (): SaveData => ({ names: [], cls: 'cleric', difficulty: 'squire', beacon: null, sparks: 0, best: {} });

const count = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isBest = (v: unknown): v is BestResult => isRecord(v) && count(v.time) && count(v.falls) && count(v.combo) && count(v.sparks);

/** From whatever was stored. What is missing or makes no sense is as in a new one. Ids are not checked against the game's data. */
export function readSave(raw: unknown): SaveData {
  const save = newSave();
  if (!isRecord(raw)) return save;
  if (Array.isArray(raw.names)) save.names = raw.names.filter((n) => typeof n === 'string');
  if (typeof raw.cls === 'string') save.cls = raw.cls;
  if (typeof raw.difficulty === 'string') save.difficulty = raw.difficulty;
  if (isRecord(raw.beacon) && typeof raw.beacon.stage === 'string' && typeof raw.beacon.beacon === 'string') save.beacon = { stage: raw.beacon.stage, beacon: raw.beacon.beacon };
  if (count(raw.sparks)) save.sparks = raw.sparks;
  if (isRecord(raw.best)) for (const [key, best] of Object.entries(raw.best)) if (isBest(best)) save.best[key] = best;
  return save;
}

export const loadSave = (store: Store): SaveData => readSave(store.read('save', SAVE_VERSION));
export const storeSave = (store: Store, save: SaveData): void => store.write('save', SAVE_VERSION, save);
