import type { Phase } from '../../core/types';
import type { Screen } from '../types';
import { chooseClass } from './class';
import { difficulty } from './difficulty';
import { ending } from './ending';
import { fallen } from './fallen';
import { gift } from './gift';
import { name } from './name';
import { options } from './options';
import { paused } from './paused';
import { rack } from './rack';
import { results } from './results';
import { seats } from './seats';
import { stage } from './stage';
import { stageList } from './stages';
import { title } from './title';

/** A screen for every phase. */
export const createScreens = (): Record<Phase, Screen> => ({
  title: title(),
  stages: stageList(),
  options: options(),
  seats: seats(),
  name: name(),
  class: chooseClass(),
  difficulty: difficulty(),
  stage: stage(),
  rack: rack(),
  paused: paused(),
  fallen: fallen(),
  gift: gift(),
  ending: ending(),
  results: results(),
});
