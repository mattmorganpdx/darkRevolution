import { expect, it } from 'vitest';
import { attacks } from '../../data/attacks';
import { beginAttack } from '../../sim/fighter';
import { worldOf } from '../../sim/create';
import { makeWorld } from '../../sim/test-kit';
import { hiddenBlows, UNDER_THUMB } from './thumb';

it('points at an enemy under the thumb while he winds up, and at nobody else', () => {
  const w = makeWorld();
  const camera = { x: w.state.stage.scroll, shakeX: 0, shakeY: 0 };
  const [far, near] = [UNDER_THUMB + 40, UNDER_THUMB - 60].map((x) => w.put('blade', { x: camera.x + x, mind: null }));
  expect(hiddenBlows(w.state, camera)).toEqual([]);
  for (const f of [far, near]) beginAttack(worldOf(w.state, w.events), f, 'blade.overhead', 'own');
  w.run(4);
  expect(hiddenBlows(w.state, camera).map((f) => f.id)).toEqual([far.id]);
  w.run(attacks.get('blade.overhead').windup);
  expect(hiddenBlows(w.state, camera)).toEqual([]);
});
