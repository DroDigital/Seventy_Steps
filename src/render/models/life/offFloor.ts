/**
 * What a mass holds out of itself and does not stand on (a hand of it, a hoof: docs/BOSS_MOTION.md; 2026-12-28) keeps off the floor. Its
 * maker hung such a shape on the middle of the bulk, so when the bulk is thrown back or sinks the shape was swept over the ground and
 * into it. It is borne up out of the bulk by as much as it would come too low, softly, the whole of it with its stalk. Pure numbers, no
 * Three.js.
 */

import { SOLE } from '../../../data/motion/soleTuning';
import { endsOf, type Felt } from '../hangsOn';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { carryBone, placeOn, type Stand } from './stand';

/** One shape: its bones, which hang from one place, and the furthest points of the skin of each. */
interface Shape { bones: readonly number[]; ends: readonly Felt[] }

/** Bears the shapes of `model` whose bones are called `names` up off the floor, on the pose about to be drawn, whose joints are in `stand`. */
export function createOffFloor(model: CreatureModel, names: RegExp): (pose: Pose, stand: Stand) => void {
  const { bones, height } = model;
  const by = new Map<string, number[]>();
  bones.forEach((b, i) => {
    if (!names.test(b.name)) return;
    const root = b.name.replace(/Root$/, '');
    by.set(root, [...(by.get(root) ?? []), i]);
  });
  const shapes = [...by.values()].map((of): Shape => ({ bones: of, ends: of.flatMap((bone) => endsOf(model, bone)) }));
  const [over, soft] = [SOLE.clear * height, SOLE.eases * height];
  const at = new Float32Array(3);
  return (pose, stand) => {
    for (const shape of shapes) {
      let low = Infinity;
      for (const end of shape.ends) {
        placeOn(model, stand, end.bone, end.at, at, 0);
        low = Math.min(low, at[1]);
      }
      const under = over - low;
      if (under <= -soft) continue;
      const up = under >= soft ? under : (under + soft) ** 2 / (4 * soft); // (nothing at first, and all of it by the time it would be on the floor)
      for (const bone of shape.bones) carryBone(model, pose, stand, bone, 0, up, 0);
    }
  };
}
