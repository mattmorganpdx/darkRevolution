import type { Phase } from '../../core/types';
import type { Screen } from '../types';
import { chooseClass } from './class';
import { difficulty } from './difficulty';
import { fallen } from './fallen';
import { name } from './name';
import { options } from './options';
import { paused } from './paused';
import { results } from './results';
import { seats } from './seats';
import { stage } from './stage';
import { title } from './title';

/** A screen for every phase. */
export const createScreens = (): Record<Phase, Screen> => ({
  title: title(),
  options: options(),
  seats: seats(),
  name: name(),
  class: chooseClass(),
  difficulty: difficulty(),
  stage: stage(),
  paused: paused(),
  fallen: fallen(),
  results: results(),
});
