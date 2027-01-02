/** Turns as quaternions (x, y, z, w) and as rotation vectors, for the joints of what has fallen (dollPlan.ts, doll.ts). Pure. */

export type Q = [number, number, number, number];
export type V = [number, number, number];

export const quatAt = (a: ArrayLike<number>, o: number): Q => [a[o], a[o + 1], a[o + 2], a[o + 3]];
export const conj = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
export const mul = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const norm = (q: Q): Q => {
  const n = 1 / (Math.hypot(q[0], q[1], q[2], q[3]) || 1);
  return [q[0] * n, q[1] * n, q[2] * n, q[3] * n];
};
export function rotate(q: Q, v: V): V {
  const [x, y, z, w] = q;
  const [cx, cy, cz] = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]];
  return [v[0] + 2 * (w * cx + y * cz - z * cy), v[1] + 2 * (w * cy + z * cx - x * cz), v[2] + 2 * (w * cz + x * cy - y * cx)];
}
/** The turn as an axis times its angle, the short way round. */
export function log(q: Q): V {
  const s = q[3] < 0 ? -1 : 1;
  const [x, y, z, w] = [q[0] * s, q[1] * s, q[2] * s, q[3] * s];
  const l = Math.hypot(x, y, z);
  const k = l < 1e-8 ? 2 : (2 * Math.atan2(l, w)) / l;
  return [x * k, y * k, z * k];
}
/** The least turn from the y axis to the unit vector `d`: a capsule's, which stands along y. */
export function alongY(d: V): Q {
  if (d[1] < -0.99999) return [1, 0, 0, 0];
  return norm([d[2], 0, -d[0], 1 + d[1]]);
}
/** The turn whose columns are `a`, `b` and their cross product (both unit, square to each other). */
export function fromAxes(a: V, b: V): Q {
  const c: V = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const t = a[0] + b[1] + c[2];
  if (t > 0) {
    const s = 0.5 / Math.sqrt(t + 1);
    return [(b[2] - c[1]) * s, (c[0] - a[2]) * s, (a[1] - b[0]) * s, 0.25 / s];
  }
  if (a[0] > b[1] && a[0] > c[2]) {
    const s = 2 * Math.sqrt(1 + a[0] - b[1] - c[2]);
    return [0.25 * s, (b[0] + a[1]) / s, (c[0] + a[2]) / s, (b[2] - c[1]) / s];
  }
  if (b[1] > c[2]) {
    const s = 2 * Math.sqrt(1 + b[1] - a[0] - c[2]);
    return [(b[0] + a[1]) / s, 0.25 * s, (c[1] + b[2]) / s, (c[0] - a[2]) / s];
  }
  const s = 2 * Math.sqrt(1 + c[2] - a[0] - b[1]);
  return [(c[0] + a[2]) / s, (c[1] + b[2]) / s, 0.25 * s, (a[1] - b[0]) / s];
}

/** The principal axes of a cloud's spread (its symmetric matrix xx, xy, xz, yy, yz, zz), the widest first: Jacobi's way. */
export function principal(m: readonly [number, number, number, number, number, number]): [V, V] {
  const a = [[m[0], m[1], m[2]], [m[1], m[3], m[4]], [m[2], m[4], m[5]]];
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; // (its columns the axes)
  for (let sweep = 0; sweep < 12; sweep++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
    if (Math.abs(a[p][q]) < 1e-12) continue;
    const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
    const t = (theta < 0 ? -1 : 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
    const c = 1 / Math.sqrt(t * t + 1);
    const s = t * c;
    for (let k = 0; k < 3; k++) [a[k][p], a[k][q]] = [c * a[k][p] - s * a[k][q], s * a[k][p] + c * a[k][q]];
    for (let k = 0; k < 3; k++) [a[p][k], a[q][k]] = [c * a[p][k] - s * a[q][k], s * a[p][k] + c * a[q][k]];
    for (let k = 0; k < 3; k++) [v[k][p], v[k][q]] = [c * v[k][p] - s * v[k][q], s * v[k][p] + c * v[k][q]];
  }
  const order = [0, 1, 2].sort((i, j) => a[j][j] - a[i][i]);
  const axis = (i: number): V => [v[0][i], v[1][i], v[2][i]];
  return [axis(order[0]), axis(order[1])];
}

/** The `x` for which the symmetric matrix `m` (xx, xy, xz, yy, yz, zz) times it gives `b`: nought, if `m` has no such thing. */
export function solve([xx, xy, xz, yy, yz, zz]: readonly number[], [x, y, z]: V): V {
  const [a, b, c] = [yy * zz - yz * yz, xz * yz - xy * zz, xy * yz - xz * yy];
  const det = xx * a + xy * b + xz * c;
  if (Math.abs(det) < 1e-12) return [0, 0, 0];
  const [d, e, f] = [xx * zz - xz * xz, xy * xz - xx * yz, xx * yy - xy * xy];
  return [(a * x + b * y + c * z) / det, (b * x + d * y + e * z) / det, (c * x + e * y + f * z) / det];
}
