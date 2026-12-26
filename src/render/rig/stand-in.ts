// PLACEHOLDER: a Blade twice the size, for a boss who is named and has no figure yet (`src/data/fighters/stand-ins.ts`).
import { blade } from './blackbones';
import type { RigDef } from './types';

export const standIn: RigDef = { ...blade, id: 'stand-in', build: { ...blade.build, scale: 2 } };
