// The numbers the screens show, each read from the sim's state in one place. When a rule comes to keep one somewhere else,
// this is the only file to change. DEFAULT marks what the sim does not keep yet.
import type { Tally } from '../core/types';
import { classes } from '../data/classes';
import { difficulties } from '../data/difficulties';
import { fighters } from '../data/fighters';
import { PLAYERS } from '../data/tuning';
import { elfOf } from '../sim';
import type { Fighter, PlayerSlot, SimState } from '../sim/types';

const share = (part: number, whole: number) => (whole > 0 ? Math.max(0, Math.min(1, part / whole)) : 0);

type Combo = SimState['combo'];
/** DEFAULT: the combo is one for all until the elf's fight (#2) gives each slot its own. */
export const comboOf = (state: SimState, player: number): Combo => (state.players[player] as { combo?: Combo }).combo ?? state.combo;

export const healthOf = (elf: Fighter): number => share(elf.health, elf.maxHealth);
export const staminaOf = (elf: Fighter): number => share(elf.stamina, PLAYERS.stamina);
export const faithOf = (slot: PlayerSlot): number => share(slot.faith, classes.get(slot.cls).meter.full);
export const flasksOf = (slot: PlayerSlot): number => slot.flasks;

/** The weapon in hand first, then in the order Swap goes through them. */
export function weaponsOf(elf: Fighter): string[] {
  const all = fighters.get(elf.def).weapons;
  const at = Math.max(0, all.indexOf(elf.weapon ?? ''));
  return [...all.slice(at), ...all.slice(0, at)];
}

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
export function bossOf(state: SimState): BossReadout | null {
  const boss = state.fighters.find((f) => fighters.get(f.def).boss && f.action.kind !== 'dead');
  if (!boss) return null;
  const def = fighters.get(boss.def);
  return { id: boss.id, name: def.name, health: share(boss.health, boss.maxHealth), poise: share(boss.poise, def.poise) };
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

export interface Results {
  /** In steps. */
  time: number;
  sparks: number;
  falls: number;
  combo: number;
  players: Array<{ name: string; colour: number; falls: number; combo: number; /** Used most. */ weapon: string | null }>;
}

/** `before` is what was done before the Beacon the game went on from. */
export function resultsOf(state: SimState, before: { steps: number; tallies: readonly Tally[] }): Results {
  const players = state.players.flatMap((slot, player) => {
    if (!slot.joined) return [];
    const { falls, combo, hits } = addTallies(before.tallies[player], tallyOf(state, player));
    const [most] = Object.entries(hits).toSorted(([, a], [, b]) => b - a);
    return [{ name: slot.name, colour: slot.colour, falls, combo, weapon: most?.[0] ?? null }];
  });
  return {
    time: before.steps + state.step,
    sparks: state.sparks,
    falls: players.reduce((sum, p) => sum + p.falls, 0),
    combo: Math.max(0, ...players.map((p) => p.combo)),
    players,
  };
}

/** What the HUD shows of a player who is on the road. */
export function readPlayer(state: SimState, player: number) {
  const slot = state.players[player];
  const elf = slot.joined ? elfOf(state, player) : undefined;
  return elf ? { slot, elf, health: healthOf(elf), stamina: staminaOf(elf), faith: faithOf(slot), flasks: flasksOf(slot), weapons: weaponsOf(elf), combo: comboOf(state, player) } : null;
}
