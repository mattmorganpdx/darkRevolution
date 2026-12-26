import { fighters } from '../data/fighters';
import { PLAYERS, POISE, STAMINA } from '../data/tuning';
import type { Fighter } from './types';

/** What a fighter gets back, and what runs out, each step whatever they are doing. */
export function upkeep(f: Fighter): void {
  if (f.action.kind === 'dead' || f.action.kind === 'pile') return;
  if (f.rest > 0) f.rest--;
  else f.stamina = Math.min(PLAYERS.stamina, f.stamina + STAMINA.refill);
  const { poise, poiseReturns } = fighters.get(f.def);
  if (f.shaken > 0) f.shaken--;
  else f.poise = Math.min(poise, f.poise + (poiseReturns ? poise / poiseReturns : poise * POISE.refill));
  if (f.glow > 0) f.glow--;
  if (f.rolled > 0) f.rolled--;

  if (!f.chain || f.action.kind === 'attack') return;
  if ((f.action.kind !== 'idle' && f.action.kind !== 'move') || --f.chain.left <= 0) f.chain = null;
}

/** Spends stamina, and says whether there was any: the last of it is enough for anything, but takes longer to come back. */
export function spend(f: Fighter, cost: number): boolean {
  if (cost <= 0) return true;
  if (f.stamina <= 0) return false;
  f.stamina = Math.max(0, f.stamina - cost);
  f.rest = f.stamina > 0 ? STAMINA.rest : STAMINA.winded;
  return true;
}
