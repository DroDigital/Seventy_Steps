/**
 * What has come off it and fallen lies where it fell (docs/BOSS_MOTION.md; 2027-01-01). A mitten that drops from a sleeve, the wax face that
 * slides from a head, a flute let go of by a paw: in the model each hangs from the limb that bore it, and its clip has it lie on the floor
 * beside that. What the life does with the limb it did with the thing as well, at the end of a long lever: Zkauba's mitten went a hand's
 * breadth up and down through the floor as he breathed over it. As far as a clip has such a thing off the joint it was made on, it goes as
 * the clip has it, whatever becomes of the limb; and no further into the ground than it is thick. Pure numbers, no Three.js.
 */

import { FALLEN } from '../../../data/motion/motionTuning';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { lifted } from './clear';
import { smooth } from './drift';
import { endsOf } from './offFloor';
import { underneath } from './rig';
import { placeOn, putBone, solveBone, type Stand } from './stand';

interface Thing {
  bone: number;
  below: readonly number[]; // what goes with it: the fingers of a mitten
  ends: ReturnType<typeof endsOf>; // and the furthest points of its skin
}

/** The things `which` names in `model`, each laid as its clip (`clip`) has it, in the pose about to be drawn, whose joints are in `stand`. */
export function createFallen(model: CreatureModel, which: RegExp): (pose: Pose, clip: Stand, stand: Stand) => void {
  const { bones, height } = model;
  const things = bones.flatMap((b, bone): Thing[] => {
    if (!which.test(b.name)) return [];
    const below = underneath(model, bone);
    return [{ bone, below, ends: [bone, ...below].flatMap((i) => endsOf(model, i)) }];
  });
  const [from, over, eases] = [FALLEN.off[0] * height, (FALLEN.off[1] - FALLEN.off[0]) * height, FALLEN.eases * height];
  const at = new Float32Array(3);
  return (pose, clip, stand) => {
    for (const { bone, below, ends } of things) {
      const [o, r] = [bone * 3, bone * 4];
      const off = smooth((Math.hypot(pose.pos[o], pose.pos[o + 1], pose.pos[o + 2]) - from) / over);
      if (off < 1e-3) continue;
      const { p, q } = stand;
      const same = q[r] * clip.q[r] + q[r + 1] * clip.q[r + 1] + q[r + 2] * clip.q[r + 2] + q[r + 3] * clip.q[r + 3] < 0 ? -off : off;
      let n = 0;
      for (let c = 0; c < 4; c++) n += (q[r + c] = q[r + c] * (1 - off) + clip.q[r + c] * same) ** 2;
      n = 1 / (Math.sqrt(n) || 1);
      for (let c = 0; c < 4; c++) q[r + c] *= n;
      for (let c = 0; c < 3; c++) p[o + c] += (clip.p[o + c] - p[o + c]) * off;
      putBone(model, pose, stand, bone);
      for (const b of below) solveBone(model, pose, stand, b);
      let low = Infinity;
      for (const end of ends) {
        placeOn(model, stand, end.bone, end.at, at, 0);
        low = Math.min(low, at[1]);
      }
      const up = lifted(-low, eases) * off;
      if (up <= 0) continue;
      p[o + 1] += up;
      putBone(model, pose, stand, bone);
      for (const b of below) p[b * 3 + 1] += up;
    }
  };
}
