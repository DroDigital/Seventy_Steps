/**
 * An arm eased from one pose to another (2026-12-23). Two arms may be nearly half a turn apart when each is only somewhere else: one hanging, one raised with its elbow out. Turned the
 * shortest way as a whole, as any joint is, such an arm goes over by no path a shoulder has, and where the two are half a turn apart it does not know which way to go and jumps. So
 * the upper arm is swung the shortest way from where it points to where it will, and rolled about its own length besides; and a hand is bent at the wrist and turned with the
 * forearm, each by itself, so that between two wrists a man could have there is always one he could.
 */

import * as THREE from 'three';

const [DOWN, UP] = [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 1, 0)]; // (an arm hangs along -y from its joint)
const [p, r, axis] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [q, s, t] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];

/** How far a turn goes about y, radians, the near way round. */
const about = (o: THREE.Quaternion): number => 2 * Math.atan2(o.y * Math.sign(o.w || 1), Math.abs(o.w));

/** The upper arm `a` toward `b` by `k`: swung there the shortest way, and rolled as it goes. */
export function mixUpperArm(a: THREE.Quaternion, b: THREE.Quaternion, k: number): THREE.Quaternion {
  p.copy(DOWN).applyQuaternion(a);
  r.copy(DOWN).applyQuaternion(b);
  axis.crossVectors(p, r);
  const [sin, cos] = [axis.length(), p.dot(r)];
  if (sin < 1e-4) {
    if (cos < 0) return a.slerp(b, k); // (straight up and straight down: any way is as short)
    axis.copy(UP);
  } else axis.divideScalar(sin);
  const angle = Math.atan2(sin, cos);
  s.setFromAxisAngle(axis, angle).multiply(a); // where the swing alone would have it
  const roll = about(s.invert().multiply(b));
  return a.premultiply(q.setFromAxisAngle(axis, angle * k)).multiply(t.setFromAxisAngle(UP, roll * k));
}

/** The hand `a` toward `b` by `k`: the forearm's turn, then the wrist's bend. */
export function mixWrist(a: THREE.Quaternion, b: THREE.Quaternion, k: number): THREE.Quaternion {
  const [ta, tb] = [about(a), about(b)];
  s.setFromAxisAngle(UP, -ta).multiply(a); // the bends alone
  t.setFromAxisAngle(UP, -tb).multiply(b);
  s.slerp(t, k);
  return a.setFromAxisAngle(UP, ta + (tb - ta) * k).multiply(s);
}
