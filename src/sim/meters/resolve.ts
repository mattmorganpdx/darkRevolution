import { RESOLVE } from '../../data/classes/warden';
import type { MeterRule } from './types';

/** The Warden's: hits landed with a weapon in the hand, and more for harm taken. */
export const resolve: MeterRule = {
  id: 'resolve',
  landed: (_, __, hit, worth) => (hit.weapon ? worth : 0),
  taken: (_, __, hit) => hit.harm * RESOLVE.harm,
};
