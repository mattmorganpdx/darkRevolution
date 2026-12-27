import { SKARN } from '../../data/fighters/skarn';
import { idle } from '../fighter';
import { bringPart, takePart } from '../parts';
import type { ActionRule } from './types';

const { comes, goes } = SKARN.stoop;
/** A foot has given way. The head comes down, and while it lies there it can be hurt. `../systems/skarn.ts` begins it, and says where. */
export const stoop: ActionRule<'stoop'> = {
  kind: 'stoop',
  open: () => true,
  free: () => false,
  step(world, f, { step, length }) {
    if (step === comes) bringPart(world, f, 'head');
    if (step === length - goes) takePart(f, 'head');
    if (step >= length) idle(f);
  },
};
