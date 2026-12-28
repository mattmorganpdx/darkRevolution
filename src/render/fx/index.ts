import type { Layer } from '../types';
import { createBits } from './bits';
import { createFlights } from './flights';
import { createLight } from './light';
import { createPulse } from './pulse';
import { createShake } from './shake';
import { createShapes } from './shapes';
import { createSpells } from './spells';
import { createCrown } from './crown';
import { createTilt } from './tilt';
import { createSprays } from './sprays';

/** Shake, sparks, bone, dust and light, over the fighters and under them. A new one of each for every game. */
export function createFx(): Layer[] {
  const pulse = createPulse();
  const bits = createBits(pulse);
  // The bits move before new ones are thrown.
  return [{ update: pulse.read, draw() {} }, createShake(pulse), bits, createSprays(pulse, bits), createLight(pulse), createSpells(pulse), createShapes(pulse), createFlights(pulse), createCrown(pulse), createTilt()];
}
