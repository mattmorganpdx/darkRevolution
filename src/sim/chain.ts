// The chain and what may end it (GDD §3.4, §11.1): quick hits build, a big blow ends. Which blows those are, the weapons in
// his hands say.
import { attacks } from '../data/attacks';
import { movesOf } from '../data/weapons';
import { attackOf } from './attack-clock';
import { beginAttack, isAlive } from './fighter';
import type { Fighter, SimState, World } from './types';

/** Begins a cut, or something that counts as one, as the next link of the chain. */
export function cutWith(world: World, f: Fighter, attack: string): void {
  const had = f.chain && f.chain.link < movesOf(f.hands!).chain.length ? f.chain : null;
  const link = had?.link ?? 0;
  beginAttack(world, f, attack, 'light', link);
  f.chain = { link: link + 1, left: world.difficulty.grace, asked: Math.max(link + 1, had?.asked ?? 1) };
}

/** The finisher that Big would be now, or null if there are no cuts to end. */
export function finisherOf({ chain, hands }: Pick<Fighter, 'chain' | 'hands'>): string | null {
  if (!chain || !hands) return null;
  // Somebody who presses Hit three times and then Big means the late one, though the third cut had no time to come out.
  const cuts = Math.max(chain.link, Math.min(chain.asked, chain.link + 1));
  const { lateFrom, late, early } = movesOf(hands);
  return cuts >= lateFrom ? late : early;
}

/** Whether a blow of the Hit hand has got as far as it could hit. From there on Big may cut it short. */
export function hasCut(f: Fighter): boolean {
  const now = attackOf(f);
  return !!now && f.action.kind === 'attack' && f.action.by === 'light' && now.at >= now.def.windup;
}

/** Whether a blow of the Big hand has landed, and Hit may bring the other back. */
export function hasLanded(f: Fighter): boolean {
  const now = attackOf(f);
  return !!now && f.action.kind === 'attack' && f.action.struck.length > 0 && now.at >= (now.def.returns ?? Infinity);
}

/** With nobody in front of him so near, and somebody behind. */
export function isBehindOnly({ fighters }: Pick<SimState, 'fighters'>, f: Fighter, within: number): boolean {
  const near = (way: 1 | -1) => fighters.some((e) => e.team !== f.team && isAlive(e) && (e.x - f.x) * way * f.facing > 0 && Math.abs(e.x - f.x) < within);
  return !near(1) && near(-1);
}

export const staminaFor = (attack: string): number => attacks.get(attack).stamina;
