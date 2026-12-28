/**
 * A body with no trunk (docs/BOSS_MOTION.md; 2026-12-28), that leaned, dodged and was knocked about as a post is. There are two of them. One
 * hangs: what would be its hips is its chest as well (the Mi-Go's thorax, a floating sac), so that has all a chest is asked, and what the
 * hips are asked is left to the end of what hangs from it. The other stands beside its own trunk: the Colour's flames are all rooted at the
 * foot of the column they lap round, and would stand where they were as it bends; so each goes with whatever of the trunk is at its own
 * height. And in both what is asked goes along the bones in time, the first of them first and the last last. Pure numbers, no Three.js.
 */

import { COLUMN } from '../../../data/motion/airTuning';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { near, smooth } from './drift';
import { product, putBone, type Lay, type Stand } from './stand';

/** How a row of bones leans, passed on from each to the next, a little late. */
export interface Passing {
  is: Float32Array; // how far each of them is laid over by now, a rotation vector: in all, not against the one before it
  late: number; // seconds each comes after the one before it
  live: boolean; // it was drawn a moment ago
}
export const createPassing = (bones: number, late: number): Passing => ({ is: new Float32Array(bones * 3), late, live: false });

/**
 * Lays the row of `bones` over between how what bears them is (`from`) and how the last of them is to be (`to`), each a little after the one
 * before it: the end of it stands as it stood while the first of it goes over already, and is still on its way when that is back.
 */
export function passOn(s: Passing, lay: Lay, bones: readonly number[], from: Float32Array, to: Float32Array, dt: number): void {
  const n = bones.length;
  const by = s.live ? near(s.late, dt) : 1;
  s.live = true;
  for (let c = 0; c < 3; c++) {
    const more = (to[c] - from[c]) / n;
    let before = from[c];
    for (let i = 0; i < n; i++) {
      const k = i * 3 + c;
      s.is[k] += (before + more - s.is[k]) * by;
      lay.turn[bones[i] * 3 + c] += s.is[k] - before;
      before = s.is[k];
    }
  }
}

/** One bone that stands beside a trunk: between which two of its bones it is at rest, and how far on from the one to the other. */
interface Neighbour { bone: number; low: number; high: number; share: number }
export interface Beside { bones: readonly Neighbour[]; row: readonly number[]; q: Float32Array; p: Float32Array }

/** The bones of `which` and what of the trunk each is beside. `row`: the hips and the trunk, from the foot up. */
export function besideOf(model: CreatureModel, which: RegExp, row: readonly number[]): Beside | null {
  const high = row.map((b) => model.bones[b].at[1]);
  const bones = model.bones.flatMap(({ name, at }, bone): Neighbour[] => {
    if (!which.test(name) || row.includes(bone)) return [];
    let i = 0;
    while (i < row.length - 1 && high[i + 1] < at[1]) i++;
    const u = i < row.length - 1 ? Math.max(0, (at[1] - high[i]) / Math.max(1e-6, high[i + 1] - high[i])) : 0;
    return [{ bone, low: i, high: Math.min(row.length - 1, i + 1), share: smooth(0.5 + (u - 0.5) / COLUMN.near) }];
  });
  return bones.length ? { bones, row, q: new Float32Array(row.length * 4), p: new Float32Array(row.length * 3) } : null;
}

const [Q, A, B] = [new Float32Array(4), new Float32Array(3), new Float32Array(3)];

/** Where the point at `o` of `p` is once it goes with the `i`th of the row, into `out`. */
function carried({ q, p: by }: Beside, i: number, p: Float32Array, o: number, out: Float32Array): void {
  const [x, y, z] = [p[o], p[o + 1], p[o + 2]];
  const [qx, qy, qz, qw] = [q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]];
  const [cx, cy, cz] = [qy * z - qz * y, qz * x - qx * z, qx * y - qy * x];
  out[0] = by[i * 3] + x + 2 * (qw * cx + qy * cz - qz * cy);
  out[1] = by[i * 3 + 1] + y + 2 * (qw * cy + qz * cx - qx * cz);
  out[2] = by[i * 3 + 2] + z + 2 * (qw * cz + qx * cy - qy * cx);
}

/**
 * Brings what stands beside the trunk along with it: each of the trunk's bones has gone somewhere else than the hips alone would have
 * carried it (`clip`: where the clip had them all), and what is beside it goes there too. Its bones have to be in the order of the model's.
 */
export function layBeside(s: Beside, model: CreatureModel, pose: Pose, clip: Stand, stand: Stand): void {
  const { row, q, p } = s;
  const hips = row[0];
  const [h, hp] = [hips * 4, hips * 3];
  // the hips' own way from the clip: a turn, and a place
  product(Q, 0, stand.q[h], stand.q[h + 1], stand.q[h + 2], stand.q[h + 3], -clip.q[h], -clip.q[h + 1], -clip.q[h + 2], clip.q[h + 3]);
  const [hx, hy, hz, hw] = [Q[0], Q[1], Q[2], Q[3]];
  row.forEach((b, i) => {
    const [r, t] = [b * 4, b * 3];
    // where the hips alone would have carried it
    const [x, y, z] = [clip.p[t] - clip.p[hp], clip.p[t + 1] - clip.p[hp + 1], clip.p[t + 2] - clip.p[hp + 2]];
    const [cx, cy, cz] = [hy * z - hz * y, hz * x - hx * z, hx * y - hy * x];
    const [ax, ay, az] = [stand.p[hp] + x + 2 * (hw * cx + hy * cz - hz * cy), stand.p[hp + 1] + y + 2 * (hw * cy + hz * cx - hx * cz), stand.p[hp + 2] + z + 2 * (hw * cz + hx * cy - hy * cx)];
    product(Q, 0, hx, hy, hz, hw, clip.q[r], clip.q[r + 1], clip.q[r + 2], clip.q[r + 3]);
    // and from there to where it is
    product(q, i * 4, stand.q[r], stand.q[r + 1], stand.q[r + 2], stand.q[r + 3], -Q[0], -Q[1], -Q[2], Q[3]);
    const [qx, qy, qz, qw] = [q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]];
    const [dx, dy, dz] = [qy * az - qz * ay, qz * ax - qx * az, qx * ay - qy * ax];
    p[i * 3] = stand.p[t] - ax - 2 * (qw * dx + qy * dz - qz * dy);
    p[i * 3 + 1] = stand.p[t + 1] - ay - 2 * (qw * dy + qz * dx - qx * dz);
    p[i * 3 + 2] = stand.p[t + 2] - az - 2 * (qw * dz + qx * dy - qy * dx);
  });
  for (const { bone, low, high, share } of s.bones) {
    carried(s, low, stand.p, bone * 3, A);
    carried(s, high, stand.p, bone * 3, B);
    for (let c = 0; c < 3; c++) stand.p[bone * 3 + c] = A[c] + (B[c] - A[c]) * share;
    const [l, k, r] = [low * 4, high * 4, bone * 4];
    const sign = q[l] * q[k] + q[l + 1] * q[k + 1] + q[l + 2] * q[k + 2] + q[l + 3] * q[k + 3] < 0 ? -1 : 1;
    for (let c = 0; c < 4; c++) Q[c] = q[l + c] * (1 - share) + q[k + c] * sign * share;
    const n = 1 / (Math.hypot(Q[0], Q[1], Q[2], Q[3]) || 1);
    product(stand.q, r, Q[0] * n, Q[1] * n, Q[2] * n, Q[3] * n, stand.q[r], stand.q[r + 1], stand.q[r + 2], stand.q[r + 3]);
    putBone(model, pose, stand, bone);
  }
}
