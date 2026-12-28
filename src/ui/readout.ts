// The numbers the screens show, each read from the sim's state in one place. When a rule comes to keep one somewhere else,
// this is the only file to change.
import type { Tally } from '../core/types';
import { classes } from '../data/classes';
import { difficulties } from '../data/difficulties';
import { fighters } from '../data/fighters';
import { PLAYERS } from '../data/tuning';
import { elfOf, isComing, spellOf, usesBoth } from '../sim';
import type { Fighter, PlayerSlot, SimState } from '../sim/types';

const share = (part: number, whole: number) => (whole > 0 ? Math.max(0, Math.min(1, part / whole)) : 0);

export const comboOf = (state: SimState, player: number): PlayerSlot['combo'] => state.players[player].combo;

export const healthOf = (elf: Fighter): number => share(elf.health, elf.maxHealth);
export const staminaOf = (elf: Fighter): number => share(elf.stamina, PLAYERS.stamina);
export const meterOf = (slot: PlayerSlot): number => share(slot.meter, classes.get(slot.cls).meter.full);
export const flasksOf = (slot: PlayerSlot): number => slot.flasks;

/** In the Hit hand and in the Big hand. */
export const weaponsOf = ({ hands }: Fighter): string[] => (hands ? [hands.hit, hands.big] : []);
/** The one he is striking with now, or draws back. */
export const strikingOf = ({ action, weapon }: Fighter): string | null => (action.kind === 'attack' || action.kind === 'aim' ? weapon : null);

/** Null where the difficulty has none. */
export function getUpsOf(state: SimState): { left: number; of: number } | null {
  const of = difficulties.get(state.difficulty).getUps;
  return of ? { left: Math.max(0, state.getUps), of } : null;
}

export interface BossReadout {
  id: number;
  name: string;
  health: number;
  poise: number;
}
/** What a bar shows of a boss made of parts: how much is left of those it names that can be hurt now, all together, while any of them is there. */
function partsLeft(boss: Fighter, ids: readonly string[] | undefined): number | null {
  const named = boss.parts.filter((p) => ids?.includes(p.id) && !p.warded);
  if (!named.some((p) => p.there)) return null;
  return share(named.reduce((sum, p) => sum + (p.there ? (p.health ?? 0) : 0), 0), named.reduce((sum, p) => sum + p.maxHealth, 0));
}

/** A boss still on its way out of a gate has no bar yet. */
export function bossOf(state: SimState): BossReadout | null {
  const boss = state.fighters.find((f) => fighters.get(f.def).boss && f.action.kind !== 'dead' && !isComing(f));
  if (!boss) return null;
  const def = fighters.get(boss.def);
  // His head is down: the thin bar is how long it will be.
  const { action } = boss;
  const bowed = action.kind === 'stoop' ? share(action.length - action.step, action.length) : null;
  return { id: boss.id, name: def.name, health: partsLeft(boss, def.bars?.health) ?? share(boss.health, boss.maxHealth), poise: bowed ?? partsLeft(boss, def.bars?.poise) ?? share(boss.poise, def.poise) };
}

/** Sparks lying where the players fell. */
export const sparksLost = (state: SimState): number => (difficulties.get(state.difficulty).dropsSparks ? (state.flame?.amount ?? 0) : 0);

export const tallyOf = (state: SimState, player: number): Tally => {
  const { falls, hits } = state.players[player].tally;
  return { falls, hits: { ...hits }, combo: comboOf(state, player).best };
};

export const addTallies = (a: Tally | undefined, b: Tally): Tally => {
  if (!a) return b;
  const hits = { ...a.hits };
  for (const [weapon, count] of Object.entries(b.hits)) hits[weapon] = (hits[weapon] ?? 0) + count;
  return { falls: a.falls + b.falls, combo: Math.max(a.combo, b.combo), hits };
};

/** Under which name the best of a stage is kept. Each Revolution has its own. */
export const bestKey = (stage: string, difficulty: string, revolution = 1): string => `${stage}:${difficulty}${revolution > 1 ? `:${revolution}` : ''}`;

export interface Results {
  /** In steps. */
  time: number;
  sparks: number;
  falls: number;
  combo: number;
  players: Array<{ name: string; colour: number; falls: number; combo: number; /** Used most. */ weapon: string | null }>;
}

/** `before` is what was done before the Beacon the game went on from, and `sparks` what they brought to the stage, less what they have spent in it. */
export function resultsOf(state: SimState, before: { steps: number; tallies: readonly Tally[]; sparks: number }): Results {
  const players = state.players.flatMap((slot, player) => {
    if (!slot.joined) return [];
    const { falls, combo, hits } = addTallies(before.tallies[player], tallyOf(state, player));
    const [most] = Object.entries(hits).toSorted(([, a], [, b]) => b - a);
    return [{ name: slot.name, colour: slot.colour, falls, combo, weapon: most?.[0] ?? null }];
  });
  return {
    time: before.steps + state.step,
    // What this stage has given, not what they came with.
    sparks: Math.max(0, state.sparks - before.sparks),
    falls: players.reduce((sum, p) => sum + p.falls, 0),
    combo: Math.max(0, ...players.map((p) => p.combo)),
    players,
  };
}

/** What the HUD shows of a player who is on the road. */
export function readPlayer(state: SimState, player: number) {
  const slot = state.players[player];
  const elf = slot.joined ? elfOf(state, player) : undefined;
  if (!elf) return null;
  return { slot, elf, health: healthOf(elf), stamina: staminaOf(elf), meter: meterOf(slot), spell: spellOf(state, player), flasks: flasksOf(slot), weapons: weaponsOf(elf), striking: strikingOf(elf), gifts: slot.gifts, combo: comboOf(state, player), both: usesBoth(state, player) };
}
