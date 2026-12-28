import type { MeterRule } from './types';

/** The Cleric's: hits landed, and more for each in a long combo. */
export const faith: MeterRule = { id: 'faith', landed: (_, __, ___, worth) => worth };
