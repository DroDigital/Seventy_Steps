/**
 * A figure's skin, the arithmetic (2026-12-06, Phase 6c): what the vertex stage does with a vertex and its bones (shaders/skin.ts `skinBlend`,
 * all of the way by dual quaternions), written again here line for line so the tests can ask where a point of the surface is without a GPU.
 * A bone is eight numbers, as the texture holds it: its turn (x, y, z, w), then where it carries the figure's origin and a size of 1.
 * Nothing here knows Three.js.
 */

export type V3 = readonly [number, number, number];
export type Q = readonly [number, number, number, number];

/** Numbers a bone takes in the texture: two texels. */
export const BONE_FLOATS = 8;

const cross = (a: V3, b: V3): [number, number, number] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** `v` turned by the unit quaternion `q` (the shader's `skinTurn`). */
export function turn(q: Q, v: V3): [number, number, number] {
  const u: V3 = [q[0], q[1], q[2]];
  const inner = cross(u, v);
  const c = cross(u, [inner[0] + q[3] * v[0], inner[1] + q[3] * v[1], inner[2] + q[3] * v[2]]);
  return [v[0] + 2 * c[0], v[1] + 2 * c[1], v[2] + 2 * c[2]];
}

/** The turn of a rigid 4 x 4 matrix (column-major, as Three.js keeps it) as a unit quaternion. */
export function turnOf(e: ArrayLike<number>): [number, number, number, number] {
  const [m11, m12, m13, m21, m22, m23, m31, m32, m33] = [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]];
  const trace = m11 + m22 + m33;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    return [(m32 - m23) * s, (m13 - m31) * s, (m21 - m12) * s, 0.25 / s];
  }
  if (m11 > m22 && m11 > m33) {
    const s = 2 * Math.sqrt(1 + m11 - m22 - m33);
    return [0.25 * s, (m12 + m21) / s, (m13 + m31) / s, (m32 - m23) / s];
  }
  if (m22 > m33) {
    const s = 2 * Math.sqrt(1 + m22 - m11 - m33);
    return [(m12 + m21) / s, 0.25 * s, (m23 + m32) / s, (m13 - m31) / s];
  }
  const s = 2 * Math.sqrt(1 + m33 - m11 - m22);
  return [(m13 + m31) / s, (m23 + m32) / s, 0.25 * s, (m21 - m12) / s];
}

/** A rigid matrix into bone `i` of `out`: its turn, where it carries the origin, a size of 1. Whether any number changed. */
export function writeBone(out: Float32Array, i: number, e: ArrayLike<number>): boolean {
  const q = turnOf(e);
  const at = i * BONE_FLOATS;
  const next = [q[0], q[1], q[2], q[3], e[12], e[13], e[14], 1];
  let changed = false;
  for (let k = 0; k < BONE_FLOATS; k++) {
    const v = Math.fround(next[k]);
    if (out[at + k] !== v) [out[at + k], changed] = [v, true];
  }
  return changed;
}

/** The angle between two bones' turns, radians, 0..π: what a vertex shared half and half between them is bent through. */
export function turnBetween(bones: ArrayLike<number>, a: number, b: number): number {
  let d = 0;
  for (let k = 0; k < 4; k++) d += bones[a * BONE_FLOATS + k] * bones[b * BONE_FLOATS + k];
  return 2 * Math.acos(Math.min(1, Math.abs(d)));
}

/**
 * Where the bones carry the point `p` (and its normal `n`) of the rest pose: up to four bones `index` by their `weight`, blended as dual
 * quaternions, each turn taken by its sign nearer the first's. The shader's `skinBlend` with `dual` = 1.
 */
export function skinPoint(bones: ArrayLike<number>, index: ArrayLike<number>, weight: ArrayLike<number>, p: V3, n?: V3): { at: [number, number, number]; normal: [number, number, number] } {
  const b0 = [0, 0, 0, 0];
  const be = [0, 0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const w = weight[k];
    if (k > 0 && !(w > 0)) continue;
    const o = Math.round(index[k]) * BONE_FLOATS;
    let q: number[] = [bones[o], bones[o + 1], bones[o + 2], bones[o + 3]];
    const size = bones[o + 7] || 1;
    const at: V3 = [bones[o + 4] / size, bones[o + 5] / size, bones[o + 6] / size];
    if (q[0] * b0[0] + q[1] * b0[1] + q[2] * b0[2] + q[3] * b0[3] < 0) q = q.map((x) => -x);
    const u: V3 = [q[0], q[1], q[2]];
    const c = cross(at, u);
    for (let i = 0; i < 4; i++) b0[i] += w * q[i];
    for (let i = 0; i < 3; i++) be[i] += w * 0.5 * (at[i] * q[3] + c[i]);
    be[3] += w * 0.5 * -dot3(at, u);
  }
  const len = Math.max(Math.hypot(b0[0], b0[1], b0[2], b0[3]), 1e-5);
  const r: Q = [b0[0] / len, b0[1] / len, b0[2] / len, b0[3] / len];
  const d = be.map((x) => x / len);
  const ru: V3 = [r[0], r[1], r[2]];
  const du: V3 = [d[0], d[1], d[2]];
  const c = cross(ru, du);
  const turned = turn(r, p);
  const at: [number, number, number] = [0, 1, 2].map((i) => turned[i] + 2 * (r[3] * du[i] - d[3] * ru[i] + c[i])) as [number, number, number];
  const tn = n ? turn(r, n) : [0, 0, 0];
  const nl = Math.hypot(tn[0], tn[1], tn[2]) || 1;
  return { at, normal: [tn[0] / nl, tn[1] / nl, tn[2] / nl] };
}

const [B0, BE] = [new Float64Array(4), new Float64Array(4)];
/**
 * The same for many points a frame (render/film/filmCloth.ts), with nothing made for any of them: where the bones carry (`x`, `y`, `z`), held by the four of `ids` from `held` on by their
 * `weights`, into `out` from `to`; and after it, `ways` given, the normal (`nx`, `ny`, `nz`) into that.
 */
export function skinInto(
  bones: ArrayLike<number>, ids: ArrayLike<number>, weights: ArrayLike<number>, held: number, x: number, y: number, z: number, out: Float32Array | Float64Array, to: number,
  ways?: Float32Array | Float64Array, nx = 0, ny = 0, nz = 0,
): void {
  B0.fill(0);
  BE.fill(0);
  for (let k = 0; k < 4; k++) {
    const w = weights[held + k];
    if (!(w > 0)) continue;
    const o = ids[held + k] * BONE_FLOATS;
    const size = bones[o + 7] || 1;
    let [qx, qy, qz, qw] = [bones[o], bones[o + 1], bones[o + 2], bones[o + 3]];
    const [tx, ty, tz] = [bones[o + 4] / size, bones[o + 5] / size, bones[o + 6] / size];
    if (qx * B0[0] + qy * B0[1] + qz * B0[2] + qw * B0[3] < 0) [qx, qy, qz, qw] = [-qx, -qy, -qz, -qw];
    B0[0] += w * qx;
    B0[1] += w * qy;
    B0[2] += w * qz;
    B0[3] += w * qw;
    BE[0] += w * 0.5 * (tx * qw + ty * qz - tz * qy);
    BE[1] += w * 0.5 * (ty * qw + tz * qx - tx * qz);
    BE[2] += w * 0.5 * (tz * qw + tx * qy - ty * qx);
    BE[3] -= w * 0.5 * (tx * qx + ty * qy + tz * qz);
  }
  const l = 1 / Math.max(Math.sqrt(B0[0] * B0[0] + B0[1] * B0[1] + B0[2] * B0[2] + B0[3] * B0[3]), 1e-5);
  const [rx, ry, rz, rw] = [B0[0] * l, B0[1] * l, B0[2] * l, B0[3] * l];
  const [dx, dy, dz, dw] = [BE[0] * l, BE[1] * l, BE[2] * l, BE[3] * l];
  let [ix, iy, iz] = [ry * z - rz * y + rw * x, rz * x - rx * z + rw * y, rx * y - ry * x + rw * z];
  out[to] = x + 2 * (ry * iz - rz * iy) + 2 * (rw * dx - dw * rx + ry * dz - rz * dy);
  out[to + 1] = y + 2 * (rz * ix - rx * iz) + 2 * (rw * dy - dw * ry + rz * dx - rx * dz);
  out[to + 2] = z + 2 * (rx * iy - ry * ix) + 2 * (rw * dz - dw * rz + rx * dy - ry * dx);
  if (!ways) return;
  [ix, iy, iz] = [ry * nz - rz * ny + rw * nx, rz * nx - rx * nz + rw * ny, rx * ny - ry * nx + rw * nz];
  ways[to] = nx + 2 * (ry * iz - rz * iy);
  ways[to + 1] = ny + 2 * (rz * ix - rx * iz);
  ways[to + 2] = nz + 2 * (rx * iy - ry * ix);
}
