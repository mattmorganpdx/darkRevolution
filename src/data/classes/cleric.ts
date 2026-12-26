import type { ClassDef } from '../types';

export const cleric: ClassDef = {
  id: 'cleric',
  name: 'Cleric',
  about: 'Keeps the light, and calls it down.',
  meter: { name: 'Faith', full: 100 },
  power: { id: 'dawnburst', name: 'Dawnburst', about: 'A ring of light. It heals the living and turns old bones to dust.' },
  knack: { id: 'shared-flask', about: 'Your Dewflask heals a friend beside you too.' },
};
