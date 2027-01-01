/**
 * What is stiff and held in a hand does not go through the floor (docs/BOSS_MOTION.md; 2027-01-01): a flute, a knife, a sword. A wound that
 * bowed the High Priest over his paw drove the flute in it a tenth of his height into the ground, and Keziah Mason fell with her knife in
 * the boards to the haft. The hand is where it is; so the thing turns in its grip, by the least there is, until what was lowest of it
 * lies on the floor. (A staff somebody leans on is leant.ts's.) Pure numbers, no Three.js, and nothing is allocated a frame.
 */

import { WIELDS } from '../../../data/motion/motionTuning';
import { endsOf, type Felt } from '../hangsOn';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { lifted } from './clear';
import { underneath } from './rig';
import { placeOn, product, solveBone, writeLocal, type Stand } from './stand';

interface Thing {
  bone: number; // its joint is where the hand has hold of it
  below: readonly number[];
  ends: readonly Felt[]; // the furthest points of its skin
  way: [x: number, z: number]; // the way over the ground it was turned up when it was last drawn, of length one (nought: it was not)
}

/** Keeps the things `held`, bones of `model`, out of the floor, in the pose about to be drawn, whose joints are in `stand`; `hips`: the bone they are out from. */
export function createWielded(model: CreatureModel, held: readonly number[], hips: number): (pose: Pose, stand: Stand) => void {
  const { bones, height } = model;
  const things = held.flatMap((bone): Thing[] => {
    if (held.includes(bones[bone].parent)) return [];
    const below = underneath(model, bone);
    return [{ bone, below, ends: [bone, ...below].flatMap((i) => endsOf(model, i)), way: [0, 0] }];
  });
  const eases = WIELDS.eases * height;
  const at = new Float32Array(3);
  const low = new Float32Array(3);
  const turn = new Float32Array(4);
  return (pose, stand) => {
    const { p, q } = stand;
    for (const { bone, below, ends, way } of things) {
      const [o, r] = [bone * 3, bone * 4];
      const [onX, onZ] = way;
      way[0] = way[1] = 0;
      for (let pass = 0; pass < WIELDS.passes; pass++) { // (its other end may be the lower one then)
        low[1] = Infinity;
        for (const end of ends) {
          placeOn(model, stand, end.bone, end.at, at, 0);
          if (at[1] < low[1]) low.set(at);
        }
        const up = lifted(-low[1], eases);
        if (up <= 1e-5 * height) break;
        const [x, y, z] = [low[0] - p[o], low[1] - p[o + 1], low[2] - p[o + 2]];
        const long = Math.hypot(x, y, z);
        if (long < 1e-4 * height) break;
        // what hangs straight down swings out from the body, for want of another way; and what is turned up already goes on the way it went
        const lean = WIELDS.out * long;
        const [ox, oz] = [p[o] - p[hips * 3], p[o + 2] - p[hips * 3 + 2]];
        const far = Math.hypot(ox, oz) || 1;
        const goesOn = pass ? 0 : WIELDS.goesOn * long;
        const [wx, wz] = [x + (ox / far) * lean + onX * goesOn, z + (oz / far) * lean + onZ * goesOn];
        const wide = Math.hypot(wx, wz) || 1;
        if (!pass) [way[0], way[1]] = [wx / wide, wz / wide];
        const by = Math.asin(Math.min(1, Math.max(-1, (y + up) / long))) - Math.asin(Math.min(1, Math.max(-1, y / long)));
        const s = Math.sin(by / 2);
        product(turn, 0, (-wz / wide) * s, 0, (wx / wide) * s, Math.cos(by / 2), q[r], q[r + 1], q[r + 2], q[r + 3]);
        for (let c = 0; c < 4; c++) q[r + c] = turn[c];
        writeLocal(model, pose, stand, bone);
        for (const b of below) solveBone(model, pose, stand, b);
      }
    }
  };
}
