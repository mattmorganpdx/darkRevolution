import { fighters } from '../../data/fighters';
import { idle } from '../fighter';
import { bringPart, takePart } from '../parts';
import type { ActionRule } from './types';

/** A giant has been brought down. The part that is there for it comes, and while it lies there it can be hurt. A system of the giant's own begins it, and says where (`../systems/skarn.ts`, `harrowroot.ts`). */
export const stoop: ActionRule<'stoop'> = {
  kind: 'stoop',
  open: () => true,
  free: () => false,
  step(world, f, { step, length }) {
    // One who was walking stands still.
    f.vx = 0;
    const { part, comes, goes } = fighters.get(f.def).stoops!;
    if (step === comes) bringPart(world, f, part);
    if (step === length - goes) takePart(f, part);
    if (step >= length) idle(f);
  },
};
