import { classes } from '../../data/classes';
import { HEAT } from '../../data/classes/cinderhand';
import type { MeterRule } from './types';

/** The Cinderhand's: hits landed with a weapon. It cools once they stop, but a full one stays as it is. */
export const heat: MeterRule = {
  id: 'heat',
  landed: (_, __, hit, worth) => (hit.weapon ? worth * HEAT.hit : 0),
  step({ state }, player) {
    const { cls, meter, combo } = state.players[player];
    return combo.count > 0 || meter >= classes.get(cls).meter.full ? 0 : -HEAT.cools;
  },
};
