/**
 * A rope has no strength of its own (docs/BOSS_MOTION.md; 2027-01-01). The hawser the Horror at Martin's Beach has in its teeth was made lying
 * on the sand before it, and went with the head as a stick would: each time that reared or sank, six metres of wet rope stood up off the
 * ground on their end. So each length of it is let down till its end is on the ground, or hangs straight, whatever the life and the clip
 * do with what bears it; but for the blows in which it is thrown. What the ground then makes of it is lying.ts's and dragged.ts's. Pure
 * numbers, no Three.js; nothing is allocated a frame.
 */

import { LIMP } from '../../../data/motion/motionTuning';
import type { MotionLimp } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import type { Pose } from '../modelPose';
import { near } from './drift';
import { underneath } from './rig';
import { product, solveBone, turnOf, writeLocal, type Stand } from './stand';

export interface Limp {
  /** Lets it hang in `pose` (`stand`: its joints, true of it and left so), `amount` of it. `clip`: the blow or the act it is about. */
  lay(pose: Pose, stand: Stand, clip: ModelClip | null, dt: number, amount: number, fresh: boolean): void;
}

const T = new Float32Array(4);

export function createLimp(model: CreatureModel, { of, but }: MotionLimp, root: number): Limp {
  const { bones } = model;
  const links = bones.flatMap((b, i) => {
    const next = bones.findIndex((c, k) => k > i && c.parent === i);
    return of.test(b.name) && next >= 0 ? [{ bone: i, next, below: underneath(model, i), lies: Math.min(b.at[1], bones[next].at[1]) }] : [];
  });
  const rests = Math.min(...links.map((l) => l.lies)); // how high its middle is as it lies on the ground
  let hangs = 1;
  return {
    lay(pose, stand, clip, dt, amount, fresh) {
      const to = clip && but?.test(clip.name) ? 0 : 1;
      hangs = fresh ? to : hangs + (to - hangs) * near((to > hangs ? LIMP.falls : LIMP.flies) * root, dt);
      const much = hangs * amount;
      if (much < 1e-3) return;
      const { p, q } = stand;
      for (const { bone, next, below } of links) {
        const [a, b] = [bone * 3, next * 3];
        const [x, y, z] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
        const [flat, long] = [Math.hypot(x, z), Math.hypot(x, y, z)];
        if (flat < 1e-4 * long) continue; // (straight down, or straight up on its end: it goes over no way more than another)
        const least = -Math.min(1, Math.max(0, (p[a + 1] - rests) / long));
        const falls = Math.atan2(y, flat) - Math.asin(least);
        if (falls <= 1e-4) continue;
        turnOf(T, 0, (falls * much * z) / flat, 0, (-falls * much * x) / flat);
        const r = bone * 4;
        product(q, r, T[0], T[1], T[2], T[3], q[r], q[r + 1], q[r + 2], q[r + 3]);
        writeLocal(model, pose, stand, bone);
        for (const c of below) solveBone(model, pose, stand, c);
      }
    },
  };
}
