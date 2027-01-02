/**
 * What lies in a hand goes with that hand (docs/BOSS_MOTION.md). A book, a flute, a sign that is worn at the breast and held out on a palm:
 * in the model such a thing hangs from the breast or from the ground, and its clips key it into the hand. Of what the life does to the
 * hand they know nothing, and the thing would stay behind in the air. So whatever is at it in its clip carries it, just as the clip has
 * it lie there; and where the clip lets go of it, it is let go of. Pure numbers, no Three.js.
 */

import { HELD } from '../../../data/motion/motionTuning';
import type { MotionHold } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelPart } from '../modelFormat';
import type { Pose } from '../modelPose';
import { smooth } from './drift';
import { underneath, type Rig } from './rig';
import { placeOn, product, solveBone, turnedBy, writeLocal, type Stand } from './stand';

type Point = readonly [number, number, number];

interface Thing {
  bone: number;
  near: number; // how far off a palm it still lies in it, metres...
  lets: number; // ...and over how much further it is let go of
  below: readonly number[]; // what hangs from it in its turn
  volumes: readonly ModelPart['capsules'][number][]; // (one that has none is where its joint is)
  by: readonly { bone: number; at: Point }[]; // what may have hold of it, and with what of itself: the middle of a palm, or its joint
  holder: number; // which of them has it now, or more of it than the others (-1: none)
}

export type Held = readonly Thing[];

export function heldOf(model: CreatureModel, rig: Rig, holds: readonly MotionHold[]): Held {
  const named = (name: string): number => model.bones.findIndex((b) => b.name === name);
  const gripOf = (bone: number): Point => {
    const digits = model.bones.filter((b) => b.parent === bone);
    if (!rig.arms.some((a) => a.hand === bone) || !digits.length) return model.bones[bone].at;
    return [0, 1, 2].map((c) => digits.reduce((sum, d) => sum + d.at[c], 0) / digits.length) as unknown as Point;
  };
  return holds.map(({ thing, by, near = HELD.near }) => {
    const bone = named(thing);
    const volumes = model.parts.flatMap((p) => p.capsules).filter((c) => c[0] === bone);
    return { bone, near: near * model.height, lets: HELD.lets * model.height, below: underneath(model, bone), volumes, by: by.map(named).map((b) => ({ bone: b, at: gripOf(b) })), holder: -1 };
  });
}

/** The bone that has hold of `bone` now, if that is a thing that is held or part of one (-1): a blow on it is a blow on that. */
export function holderOf(held: Held, bone: number): number {
  return held.find((t) => t.bone === bone || t.below.includes(bone))?.holder ?? -1;
}

const [P, A, B, V, Q, T] = [new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(4), new Float32Array(4)];

/** How far `P` is from the thing's own flesh in `stand`, metres. */
function off(model: CreatureModel, stand: Stand, { bone, volumes }: Thing): number {
  if (!volumes.length) return Math.hypot(P[0] - stand.p[bone * 3], P[1] - stand.p[bone * 3 + 1], P[2] - stand.p[bone * 3 + 2]);
  let least = Infinity;
  for (const [, ax, ay, az, bx, by, bz, r] of volumes) {
    placeOn(model, stand, bone, [ax, ay, az], A, 0);
    placeOn(model, stand, bone, [bx, by, bz], B, 0);
    const [dx, dy, dz] = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    const t = Math.min(1, Math.max(0, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy + (P[2] - A[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
    least = Math.min(least, Math.hypot(P[0] - A[0] - dx * t, P[1] - A[1] - dy * t, P[2] - A[2] - dz * t) - r);
  }
  return least;
}

/** Every thing put back where what holds it has it: `was` is the body as its clips have it, `stand` as it is posed now, and is left true. */
export function layHeld(held: Held, model: CreatureModel, pose: Pose, was: Stand, stand: Stand): void {
  for (const thing of held) {
    const { bone, below, by } = thing;
    const [o, r] = [bone * 3, bone * 4];
    let all = 0;
    const much = by.map((h) => {
      placeOn(model, was, h.bone, h.at, P, 0);
      const has = 1 - smooth((off(model, was, thing) - thing.near) / thing.lets);
      all += has;
      return has;
    });
    const most = Math.max(...much);
    thing.holder = most < 0.5 ? -1 : by[much.indexOf(most)].bone;
    if (all < 1e-3) continue;
    const share = 1 / Math.max(1, all);
    const rest = 1 - all * share; // (what none of them has of it, what bears it keeps)
    const { p, q } = stand;
    const [x, y, z] = [p[o] * rest, p[o + 1] * rest, p[o + 2] * rest];
    P.set([x, y, z]);
    Q.set([q[r] * rest, q[r + 1] * rest, q[r + 2] * rest, q[r + 3] * rest]);
    by.forEach((h, i) => {
      const w = much[i] * share;
      if (w < 1e-4) return;
      const [a, c] = [h.bone * 4, h.bone * 3];
      // what its holder has done since its clip, done to it
      product(T, 0, q[a], q[a + 1], q[a + 2], q[a + 3], -was.q[a], -was.q[a + 1], -was.q[a + 2], was.q[a + 3]);
      turnedBy(T, 0, [was.p[o] - was.p[c], was.p[o + 1] - was.p[c + 1], was.p[o + 2] - was.p[c + 2]], V);
      for (let k = 0; k < 3; k++) P[k] += w * (p[c + k] + V[k]);
      product(T, 0, T[0], T[1], T[2], T[3], was.q[r], was.q[r + 1], was.q[r + 2], was.q[r + 3]);
      const way = T[0] * Q[0] + T[1] * Q[1] + T[2] * Q[2] + T[3] * Q[3] < 0 ? -w : w;
      for (let k = 0; k < 4; k++) Q[k] += way * T[k];
    });
    const n = 1 / (Math.hypot(Q[0], Q[1], Q[2], Q[3]) || 1);
    for (let k = 0; k < 4; k++) q[r + k] = Q[k] * n;
    for (let k = 0; k < 3; k++) p[o + k] = P[k];
    writeLocal(model, pose, stand, bone);
    const up = model.bones[bone].parent;
    const from = up < 0 ? [0, 0, 0] : model.bones[up].at;
    if (up < 0) V.set(P);
    else turnedBy([-q[up * 4], -q[up * 4 + 1], -q[up * 4 + 2], q[up * 4 + 3]], 0, [P[0] - p[up * 3], P[1] - p[up * 3 + 1], P[2] - p[up * 3 + 2]], V);
    for (let k = 0; k < 3; k++) pose.pos[o + k] = V[k] - (model.bones[bone].at[k] - from[k]);
    for (const b of below) solveBone(model, pose, stand, b);
  }
}
