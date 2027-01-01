/**
 * What has come off it and fallen lies where it fell (docs/BOSS_MOTION.md; 2027-01-01). A mitten that drops from a sleeve, the wax face that
 * slides from a head, a flute let go of by a paw: in the model each hangs from the limb that bore it, and its clip has it lie on the floor
 * beside that. What the life does with the limb it did with the thing as well, at the end of a long lever: Zkauba's mitten went a hand's
 * breadth up and down through the floor as he breathed over it. As far as a clip has such a thing off the joint it was made on, it goes as
 * the clip has it, whatever becomes of the limb; and no further into the ground than it is thick. One whose body slid on beneath it as that
 * died (deathFall.ts) lies where it was let go of, and does not go along. Pure numbers, no Three.js.
 */

import { FALLEN } from '../../../data/motion/motionTuning';
import { endsOf, type Felt } from '../hangsOn';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { lifted } from './clear';
import { smooth } from './drift';
import { underneath } from './rig';
import { placeOn, putBone, solveBone, type Stand } from './stand';

interface Thing {
  bone: number;
  below: readonly number[]; // what goes with it: the fingers of a mitten
  ends: readonly Felt[]; // and the furthest points of its skin
  gone: number; // how far it has left that for good, 0 to 1
  x: number; z: number; // how far the whole body was moved off its clip's place when this was let go of
}

export interface Fallen {
  /** By bone: how far it has come off what bore it, as `see` last found it, 0 to 1. */
  readonly off: Float32Array;
  /** Looks which of them have, in a pose as its clips have it, `dt` seconds on. */
  see(pose: Pose, dt: number): void;
  /** Lays each as its clip (`clip`) has it, in the pose about to be drawn, whose joints are in `stand`; `moved`: how far all of that is moved off its clip's place. */
  lay(pose: Pose, clip: Stand, stand: Stand, moved: readonly [x: number, z: number]): void;
}

/** What comes off `model`, by the names `which`. */
export function createFallen(model: CreatureModel, which: RegExp): Fallen {
  const { bones, height } = model;
  const things = bones.flatMap((b, bone): Thing[] => {
    if (!which.test(b.name)) return [];
    const below = underneath(model, bone);
    return [{ bone, below, ends: [bone, ...below].flatMap((i) => endsOf(model, i)), gone: 0, x: 0, z: 0 }];
  });
  const [from, over, eases] = [FALLEN.off[0] * height, (FALLEN.off[1] - FALLEN.off[0]) * height, FALLEN.eases * height];
  const at = new Float32Array(3);
  const offs = new Float32Array(bones.length);
  const see = (pose: Pose, dt: number): void => {
    for (const thing of things) {
      const { bone, below } = thing;
      const o = bone * 3;
      const far = smooth((Math.hypot(pose.pos[o], pose.pos[o + 1], pose.pos[o + 2]) - from) / over);
      thing.gone = Math.min(1, Math.max(0, thing.gone + (far > 0.5 ? dt : -dt) / FALLEN.goes)); // (let go of, it is so altogether, if it lies close by)
      const off = far + (1 - far) * smooth(thing.gone);
      offs[bone] = off;
      for (const b of below) offs[b] = off;
    }
  };
  const lay: Fallen['lay'] = (pose, clip, stand, [movedX, movedZ]) => {
    for (const thing of things) {
      const { bone, below, ends } = thing;
      const [o, r] = [bone * 3, bone * 4];
      const off = offs[bone];
      thing.x += (movedX - thing.x) * (1 - off);
      thing.z += (movedZ - thing.z) * (1 - off);
      if (off < 1e-3) continue;
      const { p, q } = stand;
      const same = q[r] * clip.q[r] + q[r + 1] * clip.q[r + 1] + q[r + 2] * clip.q[r + 2] + q[r + 3] * clip.q[r + 3] < 0 ? -off : off;
      let n = 0;
      for (let c = 0; c < 4; c++) n += (q[r + c] = q[r + c] * (1 - off) + clip.q[r + c] * same) ** 2;
      n = 1 / (Math.sqrt(n) || 1);
      for (let c = 0; c < 4; c++) q[r + c] *= n;
      p[o] += (clip.p[o] + thing.x - p[o]) * off;
      p[o + 1] += (clip.p[o + 1] - p[o + 1]) * off;
      p[o + 2] += (clip.p[o + 2] + thing.z - p[o + 2]) * off;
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
  return { off: offs, see, lay };
}
