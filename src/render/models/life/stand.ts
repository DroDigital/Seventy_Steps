/**
 * A posed body's joints in its own space (docs/BOSS_MOTION.md): where each bone is and how it is turned with the body at its own feet,
 * unturned and at its own size, so that what is laid over a clip can be said in plain directions (x its left, y up, z ahead) whatever
 * its bones are doing. And the laying itself, in one pass from the root down: a turn about the body's own axes (`turn`) or about the
 * bone's (`bend`), each a rotation vector in radians, a bone's children carried with it as a clip's are. Pure numbers on typed arrays:
 * no Three.js, and nothing is allocated a frame.
 */

import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';

export interface Stand {
  q: Float32Array; // each bone's turn (x, y, z, w)
  p: Float32Array; // and its joint, metres
}

export const createStand = (bones: number): Stand => {
  const q = new Float32Array(bones * 4);
  for (let i = 3; i < q.length; i += 4) q[i] = 1;
  return { q, p: new Float32Array(bones * 3) };
};

/** What is to be laid on each bone this frame. */
export interface Lay {
  turn: Float32Array; // three to a bone, about the body's axes
  bend: Float32Array; // three to a bone, about its own
  shapes: Shapes | null; // and how its morphs are drawn on (null: nothing of it does that)
  sizes: { by: Float32Array; any: boolean }; // and each bone's own size against what it has: three to a bone, 1 for as it is
}
/** What is asked of a body's morphs beyond its clip: of what is left of each, and then of what there is, how much stays (1: all of it). */
export interface Shapes { left: Float32Array; stays: Float32Array; any: boolean }
export const createLay = (bones: number, morphs = 0): Lay => ({
  turn: new Float32Array(bones * 3), bend: new Float32Array(bones * 3),
  shapes: morphs ? { left: new Float32Array(morphs).fill(1), stays: new Float32Array(morphs).fill(1), any: false } : null,
  sizes: { by: new Float32Array(bones * 3).fill(1), any: false },
});
export function clearLay(lay: Lay): void {
  lay.turn.fill(0);
  lay.bend.fill(0);
  if (lay.sizes.any) lay.sizes.by.fill(1);
  lay.sizes.any = false;
  if (!lay.shapes?.any) return;
  lay.shapes.left.fill(1);
  lay.shapes.stays.fill(1);
  lay.shapes.any = false;
}
/** The morphs of `pose` as they are asked to be: between nought and whole, whatever is asked at once (or where the clip itself has them further); and the sizes of its bones. */
export function layShapes({ morph, scl }: Pose, { shapes, sizes }: Lay): void {
  if (sizes.any) for (let i = 0; i < scl.length; i++) scl[i] *= sizes.by[i];
  if (!shapes?.any) return;
  const { left, stays } = shapes;
  for (let k = 0; k < left.length; k++) {
    if (left[k] < 1) morph[k] += Math.max(0, 1 - morph[k]) * (1 - left[k]);
    if (stays[k] < 1) morph[k] *= stays[k];
  }
}

/** `a` and `b`, one turn after the other (`b` first), into `out` at `o`. */
export function product(out: Float32Array, o: number, ax: number, ay: number, az: number, aw: number, bx: number, by: number, bz: number, bw: number): void {
  out[o] = aw * bx + ax * bw + ay * bz - az * by;
  out[o + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[o + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** The turn a rotation vector says (its length the angle, radians), into `out` at `o`. */
export function turnOf(out: Float32Array, o: number, x: number, y: number, z: number): void {
  const angle = Math.hypot(x, y, z);
  if (angle < 1e-6) {
    out[o] = x / 2; out[o + 1] = y / 2; out[o + 2] = z / 2; out[o + 3] = 1;
    return;
  }
  const s = Math.sin(angle / 2) / angle;
  out[o] = x * s; out[o + 1] = y * s; out[o + 2] = z * s; out[o + 3] = Math.cos(angle / 2);
}

/** The rotation vector (radians, the short way round) of the turn at `o` of `q`, into `out` at `at`. */
export function vectorOf(q: ArrayLike<number>, o: number, out: Float32Array, at: number): void {
  const sign = q[o + 3] < 0 ? -1 : 1;
  const [x, y, z, w] = [q[o] * sign, q[o + 1] * sign, q[o + 2] * sign, q[o + 3] * sign];
  const sin = Math.hypot(x, y, z);
  const k = sin < 1e-7 ? 2 : (2 * Math.atan2(sin, w)) / sin;
  out[at] = x * k; out[at + 1] = y * k; out[at + 2] = z * k;
}

const T = new Float32Array(4);

/** Bone `i` of `stand` from its parent's place there and its own pose. */
export function solveBone(model: CreatureModel, pose: Pose, stand: Stand, i: number): void {
  const { q, p } = stand;
  const b = model.bones[i];
  const [r, t, up] = [i * 4, i * 3, b.parent];
  if (up < 0) {
    for (let c = 0; c < 4; c++) q[r + c] = pose.rot[r + c];
    for (let c = 0; c < 3; c++) p[t + c] = b.at[c] + pose.pos[t + c];
    return;
  }
  const from = model.bones[up].at;
  const u = up * 4;
  const [px, py, pz, pw] = [q[u], q[u + 1], q[u + 2], q[u + 3]];
  const [ox, oy, oz] = [b.at[0] - from[0] + pose.pos[t], b.at[1] - from[1] + pose.pos[t + 1], b.at[2] - from[2] + pose.pos[t + 2]];
  const [cx, cy, cz] = [py * oz - pz * oy, pz * ox - px * oz, px * oy - py * ox];
  p[t] = p[up * 3] + ox + 2 * (pw * cx + py * cz - pz * cy);
  p[t + 1] = p[up * 3 + 1] + oy + 2 * (pw * cy + pz * cx - px * cz);
  p[t + 2] = p[up * 3 + 2] + oz + 2 * (pw * cz + px * cy - py * cx);
  product(q, r, px, py, pz, pw, pose.rot[r], pose.rot[r + 1], pose.rot[r + 2], pose.rot[r + 3]);
}

/** Every joint of `pose`, into `out`. */
export function solveStand(model: CreatureModel, pose: Pose, out: Stand): void {
  for (let i = 0; i < model.bones.length; i++) solveBone(model, pose, out, i);
}

/** Turns bone `i` of `stand` by `turn` (the body's axes) and `bend` (its own), and writes what that asks of its pose. */
export function layOn(model: CreatureModel, pose: Pose, stand: Stand, i: number, lay: Lay): void {
  const { q } = stand;
  const [r, v] = [i * 4, i * 3];
  const { turn, bend } = lay;
  const [turned, bent] = [turn[v] !== 0 || turn[v + 1] !== 0 || turn[v + 2] !== 0, bend[v] !== 0 || bend[v + 1] !== 0 || bend[v + 2] !== 0];
  if (!turned && !bent) return;
  if (turned) {
    turnOf(T, 0, turn[v], turn[v + 1], turn[v + 2]);
    product(q, r, T[0], T[1], T[2], T[3], q[r], q[r + 1], q[r + 2], q[r + 3]);
  }
  if (bent) {
    turnOf(T, 0, bend[v], bend[v + 1], bend[v + 2]);
    product(q, r, q[r], q[r + 1], q[r + 2], q[r + 3], T[0], T[1], T[2], T[3]);
  }
  writeLocal(model, pose, stand, i);
}

/** Bone `i`'s own turn from its parent's, as `stand` has them now, into its pose. */
export function writeLocal(model: CreatureModel, pose: Pose, stand: Stand, i: number): void {
  const { q } = stand;
  const [r, up] = [i * 4, model.bones[i].parent];
  if (up < 0) product(pose.rot, r, 0, 0, 0, 1, q[r], q[r + 1], q[r + 2], q[r + 3]);
  else product(pose.rot, r, -q[up * 4], -q[up * 4 + 1], -q[up * 4 + 2], q[up * 4 + 3], q[r], q[r + 1], q[r + 2], q[r + 3]);
  const n = 1 / (Math.hypot(pose.rot[r], pose.rot[r + 1], pose.rot[r + 2], pose.rot[r + 3]) || 1);
  for (let c = 0; c < 4; c++) pose.rot[r + c] *= n;
}

/** Bone `i`'s own place and turn from its parent's, as `stand` has them now, into its pose. */
export function putBone(model: CreatureModel, pose: Pose, stand: Stand, i: number): void {
  writeLocal(model, pose, stand, i);
  const { q, p } = stand;
  const { at, parent } = model.bones[i];
  if (parent < 0) {
    for (let c = 0; c < 3; c++) pose.pos[i * 3 + c] = p[i * 3 + c] - at[c];
    return;
  }
  const from = model.bones[parent].at;
  const [x, y, z] = [p[i * 3] - p[parent * 3], p[i * 3 + 1] - p[parent * 3 + 1], p[i * 3 + 2] - p[parent * 3 + 2]];
  const [qx, qy, qz, qw] = [-q[parent * 4], -q[parent * 4 + 1], -q[parent * 4 + 2], q[parent * 4 + 3]];
  const [cx, cy, cz] = [qy * z - qz * y, qz * x - qx * z, qx * y - qy * x];
  pose.pos[i * 3] = x + 2 * (qw * cx + qy * cz - qz * cy) - at[0] + from[0];
  pose.pos[i * 3 + 1] = y + 2 * (qw * cy + qz * cx - qx * cz) - at[1] + from[1];
  pose.pos[i * 3 + 2] = z + 2 * (qw * cz + qx * cy - qy * cx) - at[2] + from[2];
}

/** Moves bone `b` of `pose` by (x, y, z), metres about the body's axes. */
export function carryBone(model: CreatureModel, pose: Pose, stand: Stand, b: number, x: number, y: number, z: number): void {
  const up = model.bones[b].parent * 4;
  let [ax, ay, az] = [x, y, z];
  if (up >= 0) { // (its offset is said in its parent's own)
    const { q } = stand;
    const [qx, qy, qz, qw] = [-q[up], -q[up + 1], -q[up + 2], q[up + 3]];
    const [cx, cy, cz] = [qy * z - qz * y, qz * x - qx * z, qx * y - qy * x];
    [ax, ay, az] = [x + 2 * (qw * cx + qy * cz - qz * cy), y + 2 * (qw * cy + qz * cx - qx * cz), z + 2 * (qw * cz + qx * cy - qy * cx)];
  }
  pose.pos[b * 3] += ax;
  pose.pos[b * 3 + 1] += ay;
  pose.pos[b * 3 + 2] += az;
}

/** Where the point `at` that rides bone `i` at rest is now, into `out` at `o`. */
export function placeOn(model: CreatureModel, stand: Stand, i: number, at: readonly [number, number, number], out: Float32Array, o: number): void {
  const { q, p } = stand;
  const rest = model.bones[i].at;
  const [x, y, z] = [at[0] - rest[0], at[1] - rest[1], at[2] - rest[2]];
  const r = i * 4;
  const [cx, cy, cz] = [q[r + 1] * z - q[r + 2] * y, q[r + 2] * x - q[r] * z, q[r] * y - q[r + 1] * x];
  out[o] = p[i * 3] + x + 2 * (q[r + 3] * cx + q[r + 1] * cz - q[r + 2] * cy);
  out[o + 1] = p[i * 3 + 1] + y + 2 * (q[r + 3] * cy + q[r + 2] * cx - q[r] * cz);
  out[o + 2] = p[i * 3 + 2] + z + 2 * (q[r + 3] * cz + q[r] * cy - q[r + 1] * cx);
}

/** The vector `v` turned by the turn at `o` of `q`, into `out`. */
export function turnedBy(q: ArrayLike<number>, o: number, [x, y, z]: readonly [number, number, number], out: Float32Array): void {
  const [cx, cy, cz] = [q[o + 1] * z - q[o + 2] * y, q[o + 2] * x - q[o] * z, q[o] * y - q[o + 1] * x];
  out[0] = x + 2 * (q[o + 3] * cx + q[o + 1] * cz - q[o + 2] * cy);
  out[1] = y + 2 * (q[o + 3] * cy + q[o + 2] * cx - q[o] * cz);
  out[2] = z + 2 * (q[o + 3] * cz + q[o] * cy - q[o + 1] * cx);
}

/** The direction `v` turned as bone `i` is, into `out`. */
export function faceOf(stand: Stand, i: number, x: number, y: number, z: number, out: Float32Array): void {
  const { q } = stand;
  const r = i * 4;
  const [cx, cy, cz] = [q[r + 1] * z - q[r + 2] * y, q[r + 2] * x - q[r] * z, q[r] * y - q[r + 1] * x];
  out[0] = x + 2 * (q[r + 3] * cx + q[r + 1] * cz - q[r + 2] * cy);
  out[1] = y + 2 * (q[r + 3] * cy + q[r + 2] * cx - q[r] * cz);
  out[2] = z + 2 * (q[r + 3] * cz + q[r] * cy - q[r + 1] * cx);
}
