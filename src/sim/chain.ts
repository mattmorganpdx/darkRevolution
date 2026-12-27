// The chain and what may end it (GDD §3.4): cuts build, a big blow ends.
import { attacks } from '../data/attacks';
import { MOVES } from '../data/weapons';
import { attackOf } from './attack-clock';
import { beginAttack } from './fighter';
import type { Fighter, World } from './types';

/** Begins a cut, or something that counts as one, as the next link of the chain. */
export function cutWith(world: World, f: Fighter, attack: string): void {
  const had = f.chain && f.chain.link < MOVES.chain.length ? f.chain : null;
  const link = had?.link ?? 0;
  beginAttack(world, f, attack, 'light', link);
  f.chain = { link: link + 1, left: world.difficulty.grace, asked: Math.max(link + 1, had?.asked ?? 1) };
}

/** The finisher that Big would be now, or null if there are no cuts to end. */
export function finisherOf({ chain }: Pick<Fighter, 'chain'>): string | null {
  if (!chain) return null;
  // Somebody who presses Hit three times and then Big means the slam, though the third cut had no time to come out.
  const cuts = Math.max(chain.link, Math.min(chain.asked, chain.link + 1));
  return cuts >= MOVES.slamsFrom ? MOVES.slam : MOVES.sweep;
}

/** Whether a cut, a lunge or a thrust has got as far as it could hit. From there on Big may cut it short. */
export function hasCut(f: Fighter): boolean {
  const now = attackOf(f);
  return !!now && f.action.kind === 'attack' && f.action.by === 'light' && now.at >= now.def.windup;
}

/** Whether a blow of the Twinhead has landed, and Hit may bring the sword back. */
export function hasLanded(f: Fighter): boolean {
  const now = attackOf(f);
  return !!now && f.action.kind === 'attack' && f.action.struck.length > 0 && now.at >= (now.def.returns ?? Infinity);
}

export const staminaFor = (attack: string): number => attacks.get(attack).stamina;
