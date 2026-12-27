import { fighters } from '../../data/fighters';
import { at, idle } from '../fighter';
import { shout } from '../roar';
import { raiseAllPiles } from '../systems/piles';
import { slide } from './lasting';
import type { ActionRule } from './types';

/** A boss's next phase begins (`../systems/bosses.ts` sees when). It can be hurt meanwhile, but blows do not wear down its poise. */
export const roar: ActionRule<'roar'> = {
  kind: 'roar',
  open: () => true,
  free: () => false,
  step(world, f, { step, length }) {
    slide(f);
    if (step === fighters.get(f.def).roar!.at) {
      f.phase++;
      shout(world, f);
      if (fighters.get(f.def).roar!.raises !== false) raiseAllPiles(world);
      world.emit({ type: 'bossPhase', who: f.id, phase: f.phase, at: at(f) });
    }
    if (step >= length) idle(f);
  },
  struck(_, f) {
    f.poise = fighters.get(f.def).poise;
    return false;
  },
};
