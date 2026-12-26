import type { Scene } from './types';

export const menus: Scene[] = (['title', 'name', 'class', 'difficulty'] as const).map((phase) => ({ id: phase, make: () => ({ phase }) }));
