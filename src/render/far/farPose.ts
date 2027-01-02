/**
 * A far body's joints as they stand now (2026-12-31; docs/HORIZON.md; data/farMotion.ts): each turned about its own place by what sways it, by the
 * way its head has come round and, of what walks, by its stride; a joint carries those that hang from it. Pure: numbers in, matrices out, column by
 * column, as the shader reads them (shaders/farBody.ts `uBones`).
 */

import type { FarMotion } from '../../data/farMotion';
import type { FarJoint } from './farFormat';

const RAD = Math.PI / 180;

/** Sixteen numbers to a joint, all at rest. */
export function restPose(joints: number): Float32Array {
  const m = new Float32Array(joints * 16);
  for (let i = 0; i < joints; i++) m[i * 16] = m[i * 16 + 5] = m[i * 16 + 10] = m[i * 16 + 15] = 1;
  return m;
}

/** The turn (x, then z, then y, radians) as a 3 × 3 matrix, by columns. */
function turned(x: number, y: number, z: number): number[] {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  // Ry · Rz · Rx
  return [cy * cz, sz, -sy * cz, sy * sx - cy * sz * cx, cz * cx, cy * sx + sy * sz * cx, sy * cx + cy * sz * sx, -cz * sx, cy * cx - sy * sz * sx];
}

/** Where its head is turned: degrees to its own left, and how far it has nodded toward whoever it looks at (0..1). */
export interface Look { yaw: number; nod: number }

/** Whether a joint is one of those a name stands for: the name itself, or the name and a number (`arm` is not `armour`'s). */
export const joined = (joint: string, name: string): boolean => joint.startsWith(name) && /^\d*$/.test(joint.slice(name.length));

/** Writes how the joints stand at `time` into `out`. */
export function farPose(joints: readonly FarJoint[], motion: FarMotion, time: number, look: Look, out: Float32Array): void {
  const { sways, gaze, walk } = motion;
  const seen = sways.map(() => 0); // how many of a sway's joints have been met
  const turns = (i: number): boolean => i >= 0 && !!gaze?.joints.includes(joints[i]!.name);
  for (let i = 0; i < joints.length; i++) {
    const j = joints[i]!;
    const a = [0, 0, 0];
    sways.forEach((s, k) => {
      if (!joined(j.name, s.joint)) return;
      const n = seen[k]!++;
      a[s.axis] += ((s.lean ?? 0) + s.degrees * Math.sin((time / s.every - n * s.lag + (s.phase ?? 0)) * 2 * Math.PI)) * RAD;
    });
    if (turns(i)) { // the turn is shared between those of one neck, and each head of two has all of it
      let share = 1;
      for (let q = j.parent; q >= 0; q = joints[q]!.parent) if (turns(q)) share++;
      for (let k = i + 1; k < joints.length; k++) {
        let q = k;
        while (q > i) q = joints[q]!.parent;
        if (q === i && turns(k)) share++;
      }
      a[1] += (look.yaw / share) * RAD;
      a[0] += ((gaze!.nod * look.nod) / share) * RAD;
    }
    walk?.legs.forEach(([hip, knee], k) => {
      const t = time / walk.every + k / walk.legs.length;
      const swing = Math.sin(t * 2 * Math.PI);
      const lift = Math.max(0, Math.cos(t * 2 * Math.PI)); // the foot is off the ground as the leg comes forward
      if (j.name === hip) a[2] += (swing * walk.stride + lift * walk.bend * 0.5) * RAD;
      if (j.name === knee) a[2] -= lift * walk.bend * RAD;
    });
    const r = turned(a[0]!, a[1]!, a[2]!);
    const [x, y, z] = j.at;
    // about its own place: T(at) · R · T(-at)
    const t = [x - (r[0]! * x + r[3]! * y + r[6]! * z), y - (r[1]! * x + r[4]! * y + r[7]! * z), z - (r[2]! * x + r[5]! * y + r[8]! * z)];
    const o = i * 16;
    if (j.parent < 0) {
      out.set([r[0]!, r[1]!, r[2]!, 0, r[3]!, r[4]!, r[5]!, 0, r[6]!, r[7]!, r[8]!, 0, t[0]!, t[1]!, t[2]!, 1], o);
      continue;
    }
    const p = j.parent * 16;
    for (let c = 0; c < 4; c++) {
      const v = c < 3 ? [r[c * 3]!, r[c * 3 + 1]!, r[c * 3 + 2]!, 0] : [t[0]!, t[1]!, t[2]!, 1];
      for (let q = 0; q < 4; q++) out[o + c * 4 + q] = out[p + q]! * v[0]! + out[p + 4 + q]! * v[1]! + out[p + 8 + q]! * v[2]! + out[p + 12 + q]! * v[3]!;
    }
  }
}

/** Where a place on joint `bone` has been carried to. */
export function carried(pose: Float32Array, bone: number, at: readonly [number, number, number]): [number, number, number] {
  const o = bone * 16;
  const [x, y, z] = at;
  return [0, 1, 2].map((k) => pose[o + k]! * x + pose[o + 4 + k]! * y + pose[o + 8 + k]! * z + pose[o + 12 + k]!) as [number, number, number];
}
