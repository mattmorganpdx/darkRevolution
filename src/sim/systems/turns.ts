import { TURNS } from '../../data/crowd';
import { fighters } from '../../data/fighters';
import { VIEW } from '../../data/tuning';
import { attackOf, doneAt } from '../attack-clock';
import { elfOf, paceOf } from '../fighter';
import type { Fighter, SimState } from '../types';
import type { System } from '.';
import { encounterNow } from './sides';

/** Down, getting up or gone: nobody begins an attack on them. */
export const isLeftAlone = (f: Fighter): boolean => ['down', 'rise', 'dead'].includes(f.action.kind);

const inSight = (state: SimState, f: Fighter): boolean => f.x >= state.stage.scroll + TURNS.inside && f.x <= state.stage.scroll + VIEW.width - TURNS.inside;

/** Winding up or striking: there is something of it still to be read, and to get out of the way of. */
export function threatens(f: Fighter): boolean {
  const now = attackOf(f);
  return f.action.kind === 'roar' || (!!now && now.at < doneAt(now.def));
}

/**
 * Hands out the right to attack: to so many at once for each player, the nearest that is rested first. `commands.ts`
 * lets no enemy attack without it. A turn lasts until its attack is over, or until it has waited too long to begin.
 *
 * A boss is no part of that count. It has a clock of its own, and from the moment it is due until its blow is over
 * nobody else begins, so that a player never has to read two attacks at once.
 */
export const turns: System = ({ state, stage, difficulty, rng }) => {
  const { attackers: most = Infinity, bold = 0 } = encounterNow({ state, stage }) ?? {};
  const attackers = Math.min(difficulty.attackers + (difficulty.mild ? 0 : bold), most);
  const minded = state.fighters.filter((f) => f.team === 'crown' && f.mind);
  const isBoss = (f: Fighter) => !!fighters.get(f.def).boss;
  const [bosses, enemies] = [minded.filter(isBoss), minded.filter((f) => !isBoss(f))];
  const targetOf = (f: Fighter) => state.fighters.find((t) => t.id === f.target);
  const rest = (f: Fighter) => {
    const steps = Math.round((fighters.get(f.def).waits?.rest ?? 0) * paceOf(f).rest * (isBoss(f) ? difficulty.bossRest : 1));
    const { lost } = f.turn;
    f.turn = { mine: false, left: steps + rng.int(steps / 2 + 1), ...(lost ? { lost } : {}) };
  };

  for (const f of minded) {
    if (!f.turn.mine) {
      f.turn.left = Math.max(0, f.turn.left - 1);
      continue;
    }
    if (f.action.kind === 'attack') {
      f.turn.left = 0;
      delete f.turn.lost;
      continue;
    }
    const target = targetOf(f);
    const over = f.turn.left <= 0 || --f.turn.left <= 0;
    if (over) f.turn.lost = (f.turn.lost ?? 0) + 1;
    if (over || !['idle', 'move'].includes(f.action.kind) || !inSight(state, f) || !target || isLeftAlone(target)) rest(f);
  }

  const isDue = (f: Fighter) => {
    const target = targetOf(f);
    return !f.turn.mine && f.turn.left === 0 && ['idle', 'move'].includes(f.action.kind) && inSight(state, f) && !!target && !isLeftAlone(target);
  };
  const due = bosses.filter(isDue);
  const heldBack = due.length > 0 || bosses.some((f) => threatens(f) || (f.turn.mine && f.action.kind !== 'attack'));
  if (heldBack) for (const f of enemies) if (f.turn.mine && f.action.kind !== 'attack') f.turn = { ...f.turn, mine: false, left: 0 };

  state.players.forEach((_, player) => {
    const elf = elfOf(state, player);
    const pace = state.pace[player];
    pace.gap = Math.max(0, pace.gap - 1);
    pace.quiet++;
    if (!elf) return;
    const after = enemies.filter((f) => f.target === elf.id);
    if (minded.some((f) => f.target === elf.id && f.action.kind === 'attack')) pace.quiet = 0;
    if (isLeftAlone(elf)) {
      pace.gap = TURNS.mercy;
      return;
    }
    if (pace.gap > 0) return;
    const boss = due.find((f) => f.target === elf.id);
    if (boss && !minded.some((f) => f !== boss && threatens(f))) {
      boss.turn = { mine: true, left: TURNS.patience };
      pace.gap = TURNS.gap;
    }
    if (heldBack || after.filter((f) => f.turn.mine).length >= attackers) return;
    const next = after
      .filter((f) => !f.turn.mine && (f.turn.left === 0 || pace.quiet > TURNS.quiet) && ['idle', 'move', 'guard'].includes(f.action.kind) && inSight(state, f))
      // The nearest, but one who could not get to him lets the others try first, or nobody would ever come.
      .sort((a, b) => (a.turn.lost ?? 0) - (b.turn.lost ?? 0) || Math.abs(a.x - elf.x) - Math.abs(b.x - elf.x))[0];
    if (!next) return;
    next.turn = { ...next.turn, mine: true, left: TURNS.patience };
    pace.gap = TURNS.gap;
  });
};
