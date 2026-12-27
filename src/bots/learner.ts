import { fighting, type Habits } from './fighting';
import type { BotEntry } from './types';

/** How a grown-up sees and moves on a first try. What they do with their buttons is what the four below differ in. */
const eyes: Habits = { rolls: true, misses: 0.25, baits: { tries: 0.65, late: 0.35, sloppy: 6 } };

export const learner: BotEntry = {
  id: 'learner',
  about: 'A grown-up on a first try, with every move there is. Does not see every fourth attack coming, and leads a rider into a stone two times in three',
  play: fighting({ ...eyes, big: 'ends', spear: true }),
};
export const noSpear: BotEntry = { id: 'no-spear', about: 'As the learner, but never lunges nor holds Hit', play: fighting({ ...eyes, big: 'ends' }) };
export const noBig: BotEntry = { id: 'no-big', about: 'As the learner, but never presses Big', play: fighting({ ...eyes, spear: true }) };
export const onlySword: BotEntry = { id: 'only-sword', about: 'As the learner, but with nothing but the sword', play: fighting(eyes) };

export const finisher: BotEntry = {
  id: 'finisher',
  about: 'As the learner, but sees everything: ends its cuts with the sweep or the slam, and rolls whenever a blow is about to land',
  play: fighting({ rolls: true, big: 'ends', spear: true }),
};
