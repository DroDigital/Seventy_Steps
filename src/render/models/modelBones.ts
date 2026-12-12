/**
 * The geometry of a garment hung as cloth (modelDrape.ts), and of each bone's matrix (modelPose.ts): a quaternion turning a direction, the
 * least turn from one direction to another, a bone's matrix from its turn and joint, the nearest points of two segments, a point put at
 * a length from another. Pure.
 */

/** Turns `v` (x, y, z) by the quaternion at `q[o..o+3]`, into `r`. */
export function turn(q: Float32Array, o: number, x: number, y: number, z: number, r: number[]): void {
  const [qx, qy, qz, qw] = [q[o], q[o + 1], q[o + 2], q[o + 3]];
  const [cx, cy, cz] = [qy * z - qz * y, qz * x - qx * z, qx * y - qy * x];
  r[0] = x + 2 * (qw * cx + qy * cz - qz * cy); r[1] = y + 2 * (qw * cy + qz * cx - qx * cz); r[2] = z + 2 * (qw * cz + qx * cy - qy * cx);
}

/** Lays on `q[o..o+3]` the least turn carrying direction `a` onto direction `b` (neither need be of unit length). */
export function turnOnto(q: Float32Array, o: number, a: readonly number[], b: readonly number[]): void {
  const [la, lb] = [Math.hypot(a[0], a[1], a[2]) || 1, Math.hypot(b[0], b[1], b[2]) || 1];
  const [ax, ay, az, bx, by, bz] = [a[0] / la, a[1] / la, a[2] / la, b[0] / lb, b[1] / lb, b[2] / lb];
  const dot = ax * bx + ay * by + az * bz;
  if (dot > 0.99999 || dot < -0.99) return;
  let [rx, ry, rz, rw] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx, 1 + dot];
  const rn = 1 / Math.hypot(rx, ry, rz, rw);
  [rx, ry, rz, rw] = [rx * rn, ry * rn, rz * rn, rw * rn];
  const [qx, qy, qz, qw] = [q[o], q[o + 1], q[o + 2], q[o + 3]];
  q[o] = rw * qx + rx * qw + ry * qz - rz * qy; q[o + 1] = rw * qy - rx * qz + ry * qw + rz * qx;
  q[o + 2] = rw * qz + rx * qy - ry * qx + rz * qw; q[o + 3] = rw * qw - rx * qx - ry * qy - rz * qz;
}

/** A bone's matrix (three rows of four, scaled) from its world turn and joint: a rest point through it is where the shader draws it;
 * with `sw` (three a bone from `k`), the bone's own swell about its joint along the rest axes (shaders/skin.ts SKIN_SCALES). */
export function writeBone(out: Float32Array, o: number, q: Float32Array, r: number, jx: number, jy: number, jz: number, at: readonly number[], s0: number, sw?: Float32Array, k = 0): void {
  const [qx, qy, qz, qw] = [q[r], q[r + 1], q[r + 2], q[r + 3]];
  const [xx, xy, xz, xw, yy, yz, yw, zz, zw] = [qx * qx, qx * qy, qx * qz, qx * qw, qy * qy, qy * qz, qy * qw, qz * qz, qz * qw];
  const m = [1 - 2 * (yy + zz), 2 * (xy - zw), 2 * (xz + yw), 2 * (xy + zw), 1 - 2 * (xx + zz), 2 * (yz - xw), 2 * (xz - yw), 2 * (yz + xw), 1 - 2 * (xx + yy)];
  const j = [jx, jy, jz];
  const [sx, sy, sz] = sw ? [sw[k], sw[k + 1], sw[k + 2]] : [1, 1, 1];
  for (let row = 0; row < 3; row++) {
    const [m0, m1, m2] = [m[row * 3] * s0 * sx, m[row * 3 + 1] * s0 * sy, m[row * 3 + 2] * s0 * sz];
    out[o + row * 4] = m0; out[o + row * 4 + 1] = m1; out[o + row * 4 + 2] = m2;
    out[o + row * 4 + 3] = j[row] - (m0 * at[0] + m1 * at[1] + m2 * at[2]);
  }
}

export const near = { s: 0, t: 0, d: 0, nx: 0, ny: 0, nz: 0 };
/** The nearest points of segment a0-a1 and segment b0-b1: how far along each (0..1), how far apart, and the way from b's to a's. */
export function nearest(a0x: number, a0y: number, a0z: number, a1x: number, a1y: number, a1z: number, c: Float32Array, k: number): typeof near {
  const d1x = a1x - a0x, d1y = a1y - a0y, d1z = a1z - a0z, d2x = c[k + 3] - c[k], d2y = c[k + 4] - c[k + 1], d2z = c[k + 5] - c[k + 2];
  const rx = a0x - c[k], ry = a0y - c[k + 1], rz = a0z - c[k + 2]; // (plain numbers, no arrays: it is called thousands of times a frame)
  const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z, f = d2x * rx + d2y * ry + d2z * rz;
  const cc = d1x * rx + d1y * ry + d1z * rz, b = d1x * d2x + d1y * d2y + d1z * d2z;
  const den = a * e - b * b;
  let s = e < 1e-9 ? Math.min(1, Math.max(0, -cc / (a || 1))) : den > 1e-9 ? Math.min(1, Math.max(0, (b * f - cc * e) / den)) : 0;
  let t = e < 1e-9 ? 0 : (b * s + f) / e;
  if (t < 0) {
    t = 0;
    s = Math.min(1, Math.max(0, -cc / (a || 1)));
  } else if (t > 1) {
    t = 1;
    s = Math.min(1, Math.max(0, (b - cc) / (a || 1)));
  }
  const nx = a0x + d1x * s - c[k] - d2x * t, ny = a0y + d1y * s - c[k + 1] - d2y * t, nz = a0z + d1z * s - c[k + 2] - d2z * t;
  near.s = s; near.t = t; near.d = len3(nx, ny, nz); near.nx = nx; near.ny = ny; near.nz = nz;
  return near;
}

/** The length of (x, y, z): Math.hypot's, without its care for overflow, which costs it several times as much (lengths here are metres). */
export const len3 = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

/** Puts the point at `p[o..]` at `len` from the one at `from[a..]`, along the way it lies. */
export function fit(p: Float32Array, o: number, from: Float32Array, a: number, len: number): void {
  const x = p[o] - from[a], y = p[o + 1] - from[a + 1], z = p[o + 2] - from[a + 2];
  const k = len / (len3(x, y, z) || 1);
  p[o] = from[a] + x * k; p[o + 1] = from[a + 1] + y * k; p[o + 2] = from[a + 2] + z * k;
}
