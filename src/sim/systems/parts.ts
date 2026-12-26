import { fighters } from '../../data/fighters';
import { fighterOf, isAlive } from '../fighter';
import { bringPart, takePart } from '../parts';
import type { System } from '.';

/** What `PartDef.brings` says: a broken part brings another for a while, and is whole again when that goes. */
export const parts: System = (world, events) => {
  for (const event of [...events]) {
    if (event.type !== 'partBroken') continue;
    const f = fighterOf(world.state, event.who);
    const brings = f && fighters.get(f.def).parts?.find((p) => p.id === event.part)?.brings;
    if (f && brings) bringPart(world, f, brings.part, brings.steps);
  }
  for (const f of world.state.fighters) {
    if (!f.parts.length || !isAlive(f)) continue;
    for (const part of f.parts) {
      if (part.left === null || --part.left > 0) continue;
      takePart(f, part.id);
      for (const def of fighters.get(f.def).parts!) if (def.brings?.part === part.id && !f.parts.find((p) => p.id === def.id)!.there) bringPart(world, f, def.id);
    }
  }
};
