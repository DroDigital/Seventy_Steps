/**
 * What cloth meets in a film (2026-12-27; solver.ts): the arm or the leg that is in it, whatever stands about, and the rest of whoever wears it. Each moves a point out of itself the shortest
 * way and rubs on it as it goes by; each goes from where it was to where it is within a frame, a step at a time, so nothing is ever jumped over. Metres and seconds, in the world.
 */

import type { Meets } from './solver';

export type P3 = readonly [number, number, number];

/** How much of its rubbing everything does: cloth that is still being put on slips. */
export const rubbing = { share: 1 };

/** Rubs point `i` on a surface that has it now at `p` (just moved out by `deep`, along `n`) and had that same spot of itself at `was` a step ago. */
function rub(p: Float64Array, q: Float64Array, o: number, wx: number, wy: number, wz: number, nx: number, ny: number, nz: number, deep: number, rubs: number): void {
  let [x, y, z] = [wx - q[o], wy - q[o + 1], wz - q[o + 2]]; // how far the cloth has gone over it
  const out = x * nx + y * ny + z * nz;
  x -= out * nx;
  y -= out * ny;
  z -= out * nz;
  const far = Math.sqrt(x * x + y * y + z * z);
  if (far < 1e-12) return;
  const k = Math.min(1, (rubs * deep) / far);
  p[o] -= x * k;
  p[o + 1] -= y * k;
  p[o + 2] -= z * k;
}

/** A length of somebody: at either end where it is, and its two ways across there, of length 1. */
export interface Ends {
  a: P3;
  b: P3;
  ax: P3;
  az: P3;
  bx: P3;
  bz: P3;
}
export interface Limb extends Meets {
  /** Where it goes to within the next frame. The first time it is there at once. */
  to(e: Ends): void;
  /** Forgets where it was: whoever it is of was put elsewhere. */
  anew(): void;
  /** Whether a point is so near it that it may meet it within the frame. */
  near(p: Float64Array, i: number, within: number): boolean;
}

/** A limb, oval all along: half its breadths over its two ways across, at either end. `over`: what the cloth's own half thickness adds; `most`: metres it moves a point in a step, where
 *  it gives way to what the cloth is on. */
export function limb(at0: readonly [x: number, z: number], at1: readonly [x: number, z: number], over: number, rubs: number, most = Infinity): Limb {
  const [from, end, now, was] = [0, 0, 0, 0].map(() => new Float64Array(18));
  let there = false;
  const set = (o: Float64Array, e: Ends): void => [e.a, e.b, e.ax, e.az, e.bx, e.bz].forEach((v, i) => o.set(v, i * 3));
  const W = new Float64Array(3);
  /** A spot of it, by its own measures, as `m` has it: `s` of the way along, `x` and `z` across, `y` beyond an end. */
  const spot = (m: Float64Array, s: number, x: number, z: number, y: number, long: number): void => {
    for (let e = 0; e < 3; e++) {
      const d = m[3 + e] - m[e];
      W[e] = m[e] + d * s + x * (m[6 + e] + (m[12 + e] - m[6 + e]) * s) + z * (m[9 + e] + (m[15 + e] - m[9 + e]) * s) + (y * d) / long;
    }
  };
  return {
    to(e) {
      if (there) from.set(end);
      set(end, e);
      if (!there) for (const m of [from, now, was]) m.set(end);
      there = true;
    },
    anew() {
      there = false;
    },
    near(p, i, within) {
      const o = i * 3;
      const far = Math.max(...at0, ...at1) + over + within;
      return [from, end].some((m) => {
        const [dx, dy, dz] = [m[3] - m[0], m[4] - m[1], m[5] - m[2]];
        const [px, py, pz] = [p[o] - m[0], p[o + 1] - m[1], p[o + 2] - m[2]];
        const s = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
        return (px - dx * s) ** 2 + (py - dy * s) ** 2 + (pz - dz * s) ** 2 < far * far;
      });
    },
    step(k) {
      was.set(now);
      for (let i = 0; i < 18; i++) now[i] = from[i] + (end[i] - from[i]) * k;
    },
    push(p, q, i) {
      const o = i * 3;
      const m = now;
      const [dx, dy, dz] = [m[3] - m[0], m[4] - m[1], m[5] - m[2]];
      const [px, py, pz] = [p[o] - m[0], p[o + 1] - m[1], p[o + 2] - m[2]];
      const l2 = dx * dx + dy * dy + dz * dz;
      const long = Math.sqrt(l2);
      const along = (px * dx + py * dy + pz * dz) / l2;
      const s = along < 0 ? 0 : along > 1 ? 1 : along;
      const y = (along - s) * long;
      const hx = at0[0] + (at1[0] - at0[0]) * s + over;
      const hz = at0[1] + (at1[1] - at0[1]) * s + over;
      const hy = (hx + hz) / 2;
      if (y > hy || y < -hy) return;
      const [rx, ry, rz] = [px - dx * s, py - dy * s, pz - dz * s];
      if (rx * rx + ry * ry + rz * rz > 1.1 * Math.max(hx, hz) ** 2) return;
      const [Xx, Xy, Xz] = [m[6] + (m[12] - m[6]) * s, m[7] + (m[13] - m[7]) * s, m[8] + (m[14] - m[8]) * s];
      const [Zx, Zy, Zz] = [m[9] + (m[15] - m[9]) * s, m[10] + (m[16] - m[10]) * s, m[11] + (m[17] - m[11]) * s];
      const x = rx * Xx + ry * Xy + rz * Xz;
      const z = rx * Zx + ry * Zy + rz * Zz;
      const f = Math.sqrt((x * x) / (hx * hx) + (z * z) / (hz * hz) + (y * y) / (hy * hy));
      if (f >= 1) return;
      let [gx, gz, gy] = [x / (hx * hx), z / (hz * hz), y / (hy * hy)];
      let g = Math.sqrt(gx * gx + gz * gz + gy * gy);
      if (g < 1e-9) [gx, g] = [1, 1];
      const deep = Math.min(most, f > 1e-6 ? ((1 - f) * f) / g : hx);
      const [nx, ny, nz] = [(gx * Xx + gz * Zx + (gy * dx) / long) / g, (gx * Xy + gz * Zy + (gy * dy) / long) / g, (gx * Xz + gz * Zz + (gy * dz) / long) / g];
      p[o] += nx * deep;
      p[o + 1] += ny * deep;
      p[o + 2] += nz * deep;
      spot(was, s, x + (gx / g) * deep, z + (gz / g) * deep, y + (gy / g) * deep, long);
      rub(p, q, o, W[0], W[1], W[2], nx, ny, nz, deep, rubs * rubbing.share);
    },
  };
}

/** What stands there and does not move: `off` says how far off it a place is (below nothing: in it), and the way out of it in `into`. */
export function stands(off: (x: number, y: number, z: number, into: number[]) => number, thick: number, rubs: number): Meets {
  const way = [0, 0, 0];
  return {
    push(p, q, i) {
      const o = i * 3;
      const deep = thick - off(p[o], p[o + 1], p[o + 2], way);
      if (deep <= 0) return;
      for (let e = 0; e < 3; e++) p[o + e] += way[e] * deep;
      rub(p, q, o, p[o], p[o + 1], p[o + 2], way[0], way[1], way[2], deep, rubs * rubbing.share);
    },
  };
}

/** What was asked of each point once in a frame, because it is dear to ask: a plane each is not to go behind. */
export interface Planes extends Meets {
  /** For point `i`: the way out, and how far along that its own place at the frame's beginning would have to go to be clear of it (less than nothing: it is clear by so much). */
  set(i: number, nx: number, ny: number, nz: number, short: number, p: Float64Array): void;
  none(i: number): void;
}
/** `clings`: how it rubs on somebody who has lain so for long, in place of `rubs`, and while it is being put on as well: it has settled there, and does not slide down a back that is bent over. */
export function planes(count: number, rubs: number, clings?: number): Planes {
  const n = new Float64Array(count * 3);
  const d = new Float64Array(count).fill(-Infinity);
  return {
    set(i, nx, ny, nz, short, p) {
      n.set([nx, ny, nz], i * 3);
      d[i] = nx * p[i * 3] + ny * p[i * 3 + 1] + nz * p[i * 3 + 2] + short;
    },
    none(i) {
      d[i] = -Infinity;
    },
    push(p, q, i) {
      if (d[i] === -Infinity) return;
      const o = i * 3;
      const [nx, ny, nz] = [n[o], n[o + 1], n[o + 2]];
      const deep = Math.min(MOST, d[i] - (nx * p[o] + ny * p[o + 1] + nz * p[o + 2]));
      if (deep <= 0) return;
      p[o] += nx * deep;
      p[o + 1] += ny * deep;
      p[o + 2] += nz * deep;
      rub(p, q, o, p[o], p[o + 1], p[o + 2], nx, ny, nz, deep, clings ?? rubs * rubbing.share);
    },
  };
}
export const MOST = 0.0012; // metres in a step: what finds itself deep in a thing comes out of it, and is not shot out
