import type { GiftDef } from '../types';

/** Varn's. The weapon's blows carry the elf forward, as if a horse were under him, and ride down whoever is small enough. */
export const charge: GiftDef = {
  id: 'charge',
  name: 'Charge',
  from: 'varn',
  line: 'Blows carry you in. Foes fall.',
  colour: '#8fd0ff',
  every: { carries: 40, times: { poiseHarm: 2, harm: 1.2 }, gives: { knocksDown: true, through: true } },
  // Nobody who lies there can be hit again: what is to be followed by more leaves them on their feet.
  links: { carries: 8, times: { poiseHarm: 1.8, harm: 1.15 } },
  on: {
    // Short steps: he is as good as standing on them already.
    fangs: { every: { carries: 28, times: { poiseHarm: 2, harm: 1.2 }, gives: { knocksDown: true, through: true } }, links: { carries: 7, times: { poiseHarm: 1.6 } } },
    // Each cut goes after whoever the last one pushed away. Only the fourth rides them down: nobody who lies there can be cut again.
    sword: { every: { carries: 12, times: { poiseHarm: 1.8, harm: 1.15 } }, heavy: { carries: 28, times: { harm: 1.15, poiseHarm: 2, knockback: 1.6, hold: 1.5 }, gives: { knocksDown: true, through: true } } },
    // The way in that it wants: a finisher reaches those who were out of reach of the cuts.
    twinhead: { every: { carries: 44, times: { harm: 1.15, poiseHarm: 1.5, knockback: 1.4 }, gives: { knocksDown: true } }, links: { carries: 8, times: { poiseHarm: 1.8, harm: 1.15 } } },
  },
};
