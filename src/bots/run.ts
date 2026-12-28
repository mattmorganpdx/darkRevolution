import { NO_INPUT } from '../core/types';
import { stages } from '../data/stages';
import { createSim, elfOf, isWon, returnToBeacon, step } from '../sim';
import { worldOf } from '../sim/create';
import { goAside } from '../sim/systems/sides';
import type { SimSetup, SimState } from '../sim/types';
import type { Gifts } from '../data/gifts';
import { finish, give, newJourney, offered, owedTo, takers, traveller } from '../journey';
import { bots } from '.';

export interface RunResult {
  /** `stuck` if it was still going after the most steps. */
  end: 'cleared' | 'fallen' | 'stuck';
  steps: number;
  /** Times everybody fell. */
  falls: number;
  /** Get-ups used. */
  getUps: number;
  /** How far along the road the screen got. */
  reached: number;
  /** Steps spent in each part of the stage, by its id, tries that failed too. */
  parts: Record<string, number>;
  /** The step at which the first enemy came. */
  met: number | null;
  state: SimState;
}

/** Plays a stage to its end. The same bot plays for everybody, or `learner+child` names one for each. Goes back to the last Beacon up to `tries` times. With `side`, only the fight of that side place, beginning in it. */
export function runStage(setup: SimSetup, bot: string, { most = 60 * 60 * 20, tries = 0, side }: { most?: number; tries?: number; side?: string } = {}): RunResult {
  const names = bot.split('+');
  const plays = setup.players.map((_, player) => bots.get(names[player % names.length]).play);
  const state = createSim(setup);
  const place = side === undefined ? undefined : stages.get(setup.stage).sides?.find((s) => s.id === side);
  if (side !== undefined && !place) throw new Error(`No side place "${side}" in ${setup.stage}`);
  if (place) goAside(worldOf(state, []), place);
  let falls = 0;
  let getUps = 0;
  let reached = 0;
  let met: number | null = null;
  const { parts } = stages.get(setup.stage);
  const spent: Record<string, number> = Object.fromEntries(parts.map((p) => [p.id, 0]));
  const result = (end: RunResult['end']): RunResult => ({ end, steps: state.step, falls, getUps, reached, parts: spent, met, state });
  while (state.step < most) {
    const events = step(state, state.players.map((_, player) => plays[player]?.(state, player, setup.seed) ?? NO_INPUT));
    if (met === null && events.some((e) => e.type === 'enemyEntered')) met = state.step;
    // One for both, when two are down.
    if (events.some((e) => e.type === 'gotUp')) getUps++;
    const x = Math.max(...state.players.map((_, player) => elfOf(state, player)?.x ?? 0));
    const part = parts.findLast((p) => p.from <= x);
    if (part) spent[part.id]++;
    reached = Math.max(reached, state.stage.scroll);
    if (state.outcome === 'cleared' || (place && isWon(state.stage, place))) return result('cleared');
    if (state.outcome === 'fallen') {
      falls++;
      if (falls > tries) return result('fallen');
      returnToBeacon(state);
    }
  }
  return result('stuck');
}

/** Which weapon a bot gives each gift to, by gift id. */
export type GiftRule = Partial<Record<string, string>>;

/**
 * Plays the stages one after another, as a journey does (`src/journey.ts`): every gift goes where `rule` says, or to the
 * first weapon that can take it. Stops at a stage it does not finish. With `all`, stages that are not made yet too.
 */
export function runRoad(setup: Omit<SimSetup, 'stage' | 'beacon'>, bot: string, { rule = {}, all = false, ...options }: { rule?: GiftRule; all?: boolean; most?: number; tries?: number } = {}): Array<{ stage: string; run: RunResult; gifts: Gifts }> {
  const journey = newJourney(setup.difficulty, setup.players.flatMap((p) => (p ? [traveller(p.name, p.cls, p.gifts)] : [])), setup.revolution);
  const present = journey.players.map((_, i) => i);
  return walk(offered(all).map((s) => s.id));

  function walk([stage, ...rest]: string[]): Array<{ stage: string; run: RunResult; gifts: Gifts }> {
    if (!stage) return [];
    const gifts = structuredClone(journey.players[0].gifts);
    const run = runStage({ ...setup, stage, players: setup.players.map((p, i) => p && { ...p, gifts: journey.players[i].gifts }) }, bot, options);
    if (run.end !== 'cleared') return [{ stage, run, gifts }];
    finish(journey, stages.get(stage), present);
    for (const who of journey.players) for (let gift = owedTo(who); gift; gift = owedTo(who)) {
      const can = takers(who, gift.id);
      give(who, can.find((weapon) => weapon === rule[gift!.id]) ?? can[0]);
    }
    return [{ stage, run, gifts }, ...walk(rest)];
  }
}
