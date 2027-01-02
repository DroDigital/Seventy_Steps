/**
 * What the parts of the life laid over a clip ask of a body together (docs/BOSS_MOTION.md): how far the hips are moved, how the hips, the
 * chest and the head are each turned off what the clip has, and the arms. Each part adds its own to the one sum (a breath, a lean, a
 * look, a step's sway), and the sum is laid once, shared out along the bones between. A turn is a rotation vector about the body's own
 * axes (x its left, y up, z ahead), radians: +x leans ahead and looks down, +y turns to its left, +z leans to its right.
 */

import { GAZE } from '../../../data/motion/motionTuning';
import { passOn, type Passing } from './column';
import type { Rig } from './rig';
import type { Lay } from './stand';

export interface Posture {
  move: Float32Array; // the hips, metres
  hips: Float32Array; // how far each is turned off its clip, in all
  chest: Float32Array;
  head: Float32Array;
  shoulder: Float32Array; // each arm's shoulder, upper arm, forearm and hand, three each, over what it is carried by
  upper: Float32Array;
  fore: Float32Array;
  hand: Float32Array;
}

export const createPosture = (arms: number): Posture => {
  const v = (n = 1): Float32Array => new Float32Array(n * 3);
  return { move: v(), hips: v(), chest: v(), head: v(), shoulder: v(arms), upper: v(arms), fore: v(arms), hand: v(arms) };
};

export function clearPosture(p: Posture): void {
  for (const v of [p.move, p.hips, p.chest, p.head, p.shoulder, p.upper, p.fore, p.hand]) v.fill(0);
}

/** Adds a turn to one of a posture's parts (`k`: which arm). */
export function add(to: Float32Array, x: number, y: number, z: number, k = 0): void {
  to[k * 3] += x;
  to[k * 3 + 1] += y;
  to[k * 3 + 2] += z;
}

/** Shares the turn between what carries the bones and what the last of them is to have, evenly along them. */
function share(lay: Lay, bones: readonly number[], from: Float32Array, to: Float32Array): void {
  const n = bones.length;
  for (const b of bones) for (let c = 0; c < 3; c++) lay.turn[b * 3 + c] += (to[c] - from[c]) / n;
}

/** The whole posture shared out over the bones. `plumb`: what hangs from the head by its own weight, and so stays as it hung however it is bowed. `passing`: what of it is on its way along a body with no trunk (column.ts), after `dt` more seconds. */
export function layPosture(p: Posture, rig: Rig, lay: Lay, plumb: readonly number[], passing: Passing | null, dt: number): void {
  const { hips, trunk, crown, arms, hung } = rig;
  for (const b of plumb) {
    lay.turn[b * 3] -= GAZE.plumb * p.head[0];
    lay.turn[b * 3 + 2] -= GAZE.plumb * p.head[2];
  }
  const bears = hung ? p.chest : p.hips; // (one that hangs from its breast has what is asked of that where another has its hips)
  if (hips >= 0) for (let c = 0; c < 3; c++) lay.turn[hips * 3 + c] += bears[c];
  if (passing) passOn(passing, lay, hung ?? trunk, bears, hung ? p.hips : p.chest, dt);
  else if (trunk.length) share(lay, trunk, p.hips, p.chest);
  if (crown.length) share(lay, crown, trunk.length || hung ? p.chest : p.hips, p.head);
  arms.forEach((a, k) => {
    for (let c = 0; c < 3; c++) {
      if (a.shoulder >= 0) lay.turn[a.shoulder * 3 + c] += p.shoulder[k * 3 + c];
      lay.turn[a.upper * 3 + c] += p.upper[k * 3 + c];
      lay.turn[a.fore * 3 + c] += p.fore[k * 3 + c];
      lay.turn[a.hand * 3 + c] += p.hand[k * 3 + c];
    }
  });
}
