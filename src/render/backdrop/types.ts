import type { RoadFrame } from '../types';

/** What is behind the fighters and what is in front of them. The camera's `x` is how far the road has scrolled. */
export interface Backdrop {
  id: string;
  behind(frame: RoadFrame): void;
  inFront?(frame: RoadFrame): void;
}
