import { TURNS } from '../../data/crowd';
import { fighters } from '../../data/fighters';
import { VIEW } from '../../data/tuning';
import { elfOf } from '../fighter';
import type { Fighter, SimState } from '../types';
import type { System } from '.';

/** Down, getting up or gone: nobody begins an attack on them. */
export const isLeftAlone = (f: Fighter): boolean => ['down', 'rise', 'dead'].includes(f.action.kind);

const inSight = (state: SimState, f: Fighter): boolean => f.x >= state.stage.scroll + TURNS.inside && f.x <= state.stage.scroll + VIEW.width - TURNS.inside;

/**
 * Hands out the right to attack: to so many at once for each player, the nearest that is rested first. `commands.ts`
 * lets no enemy attack without it. A turn lasts until its attack is over, or until it has waited too long to begin.
 */
export const turns: System = ({ state, difficulty, rng }, events) => {
  const enemies = state.fighters.filter((f) => f.team === 'crown' && f.mind);
  const rest = (f: Fighter) => {
    const { rest: steps } = fighters.get(f.def).waits ?? { rest: 0 };
    f.turn = { mine: false, left: steps + rng.int(steps / 2 + 1) };
  };

  for (const f of enemies) {
    if (!f.turn.mine) {
      f.turn.left = Math.max(0, f.turn.left - 1);
      continue;
    }
    if (f.action.kind === 'attack') {
      f.turn.left = 0;
      continue;
    }
    const target = state.fighters.find((t) => t.id === f.target);
    const over = f.turn.left <= 0 || --f.turn.left <= 0;
    if (over || !['idle', 'move'].includes(f.action.kind) || !inSight(state, f) || !target || isLeftAlone(target)) rest(f);
  }

  state.players.forEach((_, player) => {
    const elf = elfOf(state, player);
    const pace = state.pace[player];
    pace.gap = Math.max(0, pace.gap - 1);
    pace.quiet++;
    if (!elf) return;
    if (events.some((e) => e.type === 'attackStarted' && enemies.some((f) => f.id === e.who && f.target === elf.id))) pace.quiet = 0;
    if (isLeftAlone(elf)) {
      pace.gap = TURNS.mercy;
      return;
    }
    const after = enemies.filter((f) => f.target === elf.id);
    if (pace.gap > 0 || after.filter((f) => f.turn.mine).length >= difficulty.attackers) return;
    const next = after
      .filter((f) => !f.turn.mine && (f.turn.left === 0 || pace.quiet > TURNS.quiet) && ['idle', 'move', 'guard'].includes(f.action.kind) && inSight(state, f))
      .sort((a, b) => Math.abs(a.x - elf.x) - Math.abs(b.x - elf.x))[0];
    if (!next) return;
    next.turn = { mine: true, left: TURNS.patience };
    pace.gap = TURNS.gap;
  });
};
