/**
 * Bones of a posed creature turned after its clip and before its skin is drawn (2026-12-29, docs/AFFLICTIONS.md §5): a bone and all that hangs from it, about its joint, by the turn in
 * `turn`. What a grip bends its limbs and its hands with (modelGrip.ts, gripHand.ts). Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { CreatureModel } from './modelFormat';
import type { PoseScratch } from './modelPose';

const carried = new WeakMap<CreatureModel, Map<number, readonly number[]>>();
/** `bone` and all that hangs from it. */
export function below(model: CreatureModel, bone: number): readonly number[] {
  let known = carried.get(model);
  if (!known) carried.set(model, (known = new Map()));
  let all = known.get(bone);
  if (!all) {
    const on = new Set([bone]);
    model.bones.forEach((b, i) => void (on.has(b.parent) && on.add(i))); // (a bone always comes after the one it hangs from)
    known.set(bone, (all = [...on]));
  }
  return all;
}

export type Quat = [number, number, number, number];
/** The turn at `j` of `b`, and then the one at `i` of `a`. */
export const times = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number): Quat => [
  a[i + 3] * b[j] + a[i] * b[j + 3] + a[i + 1] * b[j + 2] - a[i + 2] * b[j + 1],
  a[i + 3] * b[j + 1] - a[i] * b[j + 2] + a[i + 1] * b[j + 3] + a[i + 2] * b[j],
  a[i + 3] * b[j + 2] + a[i] * b[j + 1] - a[i + 1] * b[j] + a[i + 2] * b[j + 3],
  a[i + 3] * b[j + 3] - a[i] * b[j] - a[i + 1] * b[j + 1] - a[i + 2] * b[j + 2],
];
/** The turn that undoes the one at `i` of `q`. */
export const back = (q: ArrayLike<number>, i: number): Quat => [-q[i], -q[i + 1], -q[i + 2], q[i + 3]];
/** A turn of `angle` about the way `axis`, a metre long. */
export function round(axis: V3, angle: number): Quat {
  const k = Math.sin(angle / 2);
  return [axis.x * k, axis.y * k, axis.z * k, Math.cos(angle / 2)];
}

/** The turn that `bend` and `turned` make: one for all, written over by whoever turns. */
export const turn: Quat = [0, 0, 0, 1];

/** `turn` set to a share of the turn `q`, which is never more than half round. */
export function part(q: Quat, share: number, most = Infinity): void {
  const k = q[3] < 0 ? -1 : 1;
  const sin = Math.hypot(q[0], q[1], q[2]);
  const angle = Math.min(2 * Math.atan2(sin, k * q[3]) * share, most);
  const n = sin < 1e-9 ? 0 : (k * Math.sin(angle / 2)) / sin;
  [turn[0], turn[1], turn[2], turn[3]] = [q[0] * n, q[1] * n, q[2] * n, Math.cos(angle / 2)];
}

/** `turn` set to a share of the least turn that carries the way `a` onto the way `b`; its angle. */
export function toward(ax: number, ay: number, az: number, bx: number, by: number, bz: number, share: number): number {
  const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  const sin = Math.hypot(x, y, z);
  if (sin < 1e-9) return 0;
  const angle = Math.atan2(sin, ax * bx + ay * by + az * bz) * share;
  const s = Math.sin(angle / 2) / sin;
  [turn[0], turn[1], turn[2], turn[3]] = [x * s, y * s, z * s, Math.cos(angle / 2)];
  return angle;
}

/** The point `out` turned by `turn` about (cx, cy, cz). */
export function turned(out: V3, cx: number, cy: number, cz: number): void {
  const [qx, qy, qz, qw] = turn;
  const [x, y, z] = [out.x - cx, out.y - cy, out.z - cz];
  const [tx, ty, tz] = [2 * (qy * z - qz * y), 2 * (qz * x - qx * z), 2 * (qx * y - qy * x)];
  out.x = cx + x + qw * tx + qy * tz - qz * ty;
  out.y = cy + y + qw * ty + qz * tx - qx * tz;
  out.z = cz + z + qw * tz + qx * ty - qy * tx;
}

const joint: V3 = { x: 0, y: 0, z: 0 };
/** `bone` and all that hangs from it turned by `turn` about its joint. */
export function bend(model: CreatureModel, s: PoseScratch, bone: number): void {
  const { wq, wp } = s;
  const [cx, cy, cz] = [wp[bone * 3], wp[bone * 3 + 1], wp[bone * 3 + 2]];
  const [rx, ry, rz, rw] = turn;
  for (const i of below(model, bone)) {
    const [q, p] = [i * 4, i * 3];
    const [x, y, z, w] = [wq[q], wq[q + 1], wq[q + 2], wq[q + 3]];
    wq[q] = rw * x + rx * w + ry * z - rz * y;
    wq[q + 1] = rw * y - rx * z + ry * w + rz * x;
    wq[q + 2] = rw * z + rx * y - ry * x + rz * w;
    wq[q + 3] = rw * w - rx * x - ry * y - rz * z;
    [joint.x, joint.y, joint.z] = [wp[p], wp[p + 1], wp[p + 2]];
    turned(joint, cx, cy, cz);
    [wp[p], wp[p + 1], wp[p + 2]] = [joint.x, joint.y, joint.z];
  }
}

/** The way `v` turned by the quaternion at `o` of `q`. */
export function along(q: ArrayLike<number>, o: number, v: readonly number[], out: V3): V3 {
  const [qx, qy, qz, qw] = [q[o], q[o + 1], q[o + 2], q[o + 3]];
  const [x, y, z] = [v[0], v[1], v[2]];
  const [tx, ty, tz] = [2 * (qy * z - qz * y), 2 * (qz * x - qx * z), 2 * (qx * y - qy * x)];
  out.x = x + qw * tx + qy * tz - qz * ty;
  out.y = y + qw * ty + qz * tx - qx * tz;
  out.z = z + qw * tz + qx * ty - qy * tx;
  return out;
}
