/**
 * From one way of holding a body to another (render/personActs/): whatever the second would do is done, and then the joints are taken only so far on the way there. So an act eases in
 * from the stand that everybody has, and somebody gets up out of one thing into the next. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import { armsForget, ease, V } from './limbs';

const jointsOf = (f: Figure): THREE.Object3D[] => [f.torso, f.head, f.armR, f.armL, f.elbowR, f.elbowL, f.handR, f.handL, f.legR, f.legL, f.kneeR, f.kneeL, f.footR, f.footL, ...f.skirt];

/** What the joints say after `pose`, as far as `k` (0 to 1) on the way there from what they say now. */
export function toward(f: Figure, k: number, pose: () => void): void {
  if (k <= 0.0001) return;
  if (k >= 0.9999) return pose();
  const joints = jointsOf(f);
  const was = joints.map((j) => j.quaternion.clone());
  const [place, turn] = [f.body.position.clone(), f.body.quaternion.clone()];
  pose();
  f.body.position.lerpVectors(place, f.body.position.clone(), k);
  f.body.quaternion.copy(turn.slerp(f.body.quaternion, k));
  joints.forEach((j, i) => j.quaternion.copy(was[i].slerp(j.quaternion, k)));
  armsForget(f); // (what they remember is the one way of holding them or the other, and they are at neither)
}

/** Eases an act in from the stand that everybody has: `k` is how far they are at it (index.ts Moment.k). */
export const partWay = (f: Figure, k: number, pose: () => void): void => {
  toward(f, ease(k), pose);
};

/** Turns the posed body about the place it stands at, and sets it off by `x`, `z`: legs, arms and all come with it. */
export function turnedBy(f: Figure, yaw: number, x = 0, z = 0): void {
  const about = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw);
  f.body.position.applyQuaternion(about).add(V(x, 0, z));
  f.body.quaternion.premultiply(about);
}
