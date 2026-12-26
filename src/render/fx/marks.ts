import type { Mark, RoadFrame } from '../types';

export function markOf(marks: RoadFrame['marks'], id: number): Mark {
  let mark = marks.get(id);
  if (!mark) marks.set(id, (mark = { flash: false, aside: 0, up: 0, tip: null }));
  return mark;
}
