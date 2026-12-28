import { isRecord, type Store } from './storage';
import type { BestResult, Journey, SaveData, SavedRun, Tally, Traveller } from './types';

export const SAVE_VERSION = 3;

export const newSave = (): SaveData => ({ names: [], cls: 'cleric', difficulty: 'squire', run: null, found: [], journey: null, best: {} });

const count = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const word = (v: unknown, otherwise: string) => (typeof v === 'string' ? v : otherwise);
const isBest = (v: unknown): v is BestResult => isRecord(v) && count(v.time) && count(v.falls) && count(v.combo) && count(v.sparks);

export const newTally = (): Tally => ({ falls: 0, combo: 0, hits: {} });

function readTally(raw: unknown): Tally {
  const tally = newTally();
  if (!isRecord(raw)) return tally;
  if (count(raw.falls)) tally.falls = raw.falls;
  if (count(raw.combo)) tally.combo = raw.combo;
  if (isRecord(raw.hits)) for (const [weapon, hits] of Object.entries(raw.hits)) if (count(hits)) tally.hits[weapon] = hits;
  return tally;
}

function readRun(raw: unknown): SavedRun | null {
  if (!isRecord(raw) || typeof raw.stage !== 'string' || typeof raw.beacon !== 'string' || typeof raw.difficulty !== 'string') return null;
  const players = list(raw.players).filter(isRecord).map((p) => ({ name: word(p.name, ''), cls: word(p.cls, newSave().cls) }));
  if (!players.length) return null;
  const tallies = list(raw.tallies);
  return {
    stage: raw.stage, beacon: raw.beacon, difficulty: raw.difficulty, players,
    sparks: count(raw.sparks) ? raw.sparks : 0,
    // It may be less than nothing: spent, of what the stage itself has given.
    brought: typeof raw.brought === 'number' && Number.isFinite(raw.brought) ? raw.brought : 0,
    steps: count(raw.steps) ? raw.steps : 0,
    tallies: players.map((_, player) => readTally(tallies[player])),
  };
}

const words = (v: unknown): string[] => list(v).filter((each) => typeof each === 'string');

function readTraveller(raw: Record<string, unknown>): Traveller {
  const gifts: Traveller['gifts'] = {};
  if (isRecord(raw.gifts)) for (const [weapon, held] of Object.entries(raw.gifts)) gifts[weapon] = words(held);
  const tempers: Traveller['tempers'] = {};
  if (isRecord(raw.tempers)) for (const [weapon, times] of Object.entries(raw.tempers)) if (count(times)) tempers[weapon] = times;
  const { hands } = raw;
  return { name: word(raw.name, ''), cls: word(raw.cls, newSave().cls), hands: isRecord(hands) ? { hit: word(hands.hit, ''), big: word(hands.big, '') } : null, tempers, gifts, given: words(raw.given), owed: words(raw.owed) };
}

function readJourney(raw: unknown): Journey | null {
  if (!isRecord(raw)) return null;
  const players = list(raw.players).filter(isRecord).map(readTraveller);
  if (!players.length) return null;
  const revolution = count(raw.revolution) ? Math.max(1, Math.floor(raw.revolution)) : 1;
  return { revolution, difficulty: word(raw.difficulty, newSave().difficulty), sparks: count(raw.sparks) ? raw.sparks : 0, finished: words(raw.finished), players, together: raw.together === true };
}

/** From whatever was stored. What is missing or makes no sense is as in a new one. Ids are not checked against the game's data. */
export function readSave(raw: unknown): SaveData {
  const save = newSave();
  if (!isRecord(raw)) return save;
  save.names = list(raw.names).filter((n) => typeof n === 'string');
  save.cls = word(raw.cls, save.cls);
  save.difficulty = word(raw.difficulty, save.difficulty);
  save.run = readRun(raw.run);
  save.found = words(raw.found);
  save.journey = readJourney(raw.journey);
  if (isRecord(raw.best)) for (const [key, best] of Object.entries(raw.best)) if (isBest(best)) save.best[key] = best;
  return save;
}

/** What turns the data of each older version into that of the next. */
const MIGRATIONS: Record<number, (old: Record<string, unknown>) => unknown> = {
  // 1 kept a Beacon and Sparks by themselves. Now they are part of a run, with who was on it.
  1: ({ beacon, sparks, ...rest }) => ({
    ...rest,
    run: isRecord(beacon) ? { ...beacon, sparks, difficulty: rest.difficulty, players: [{ name: list(rest.names)[0], cls: rest.cls }] } : null,
  }),
  // 2 knew of one stage. Whoever has finished it is owed what its boss leaves now.
  2: (old) => {
    const best = isRecord(old.best) ? Object.keys(old.best) : [];
    const finished = best.some((key) => key.startsWith('cinder-road:')) ? ['cinder-road'] : [];
    const run = isRecord(old.run) ? old.run : null;
    if (!finished.length && !run) return { ...old, journey: null };
    const names = run ? list(run.players).map((p) => (isRecord(p) ? p.name : '')) : list(old.names).slice(0, 1);
    return {
      ...old,
      journey: {
        revolution: 1, difficulty: old.difficulty, finished, together: names.length > 1,
        players: (names.length ? names : ['']).map((name) => ({ name, cls: old.cls, gifts: {}, given: [], owed: finished.length ? ['toll'] : [] })),
      },
    };
  },
};

export function loadSave(store: Store): SaveData {
  const kept = store.read('save');
  if (!kept) return newSave();
  let { version, data } = kept;
  for (; version < SAVE_VERSION; version++) {
    const migrate = MIGRATIONS[version];
    if (!migrate || !isRecord(data)) return newSave();
    data = migrate(data);
  }
  return version === SAVE_VERSION ? readSave(data) : newSave();
}

export const storeSave = (store: Store, save: SaveData): void => store.write('save', SAVE_VERSION, save);
