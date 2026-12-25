/**
 * Small things sculpted, not stacked (2026-12-25, docs/FX_FIDELITY.md "The projectiles"): a shot was a handful of low balls and rods pushed
 * into one another, each in one flat colour. Here a body is a field of distances: masses melt into each other where they meet, sockets are cut,
 * a stone's face is broken by noise; the field is then skinned (surface nets), its creases darkened by what stands about them. Every vertex
 * carries its paint: what it is made of and its own colour (render/shotKit.ts). Pure geometry.
 */

import * as THREE from 'three';
import type { Paint } from './shotKit';

export type V3 = readonly [number, number, number];
/** The distance from a point to a surface; less than 0 inside it. */
export type Field = (x: number, y: number, z: number) => number;

export interface Mass {
  d: Field;
  paint: Paint;
  melt?: number; // how far it melts into what is there already (0: a seam)
  cut?: boolean; // it is taken out of what is there; its walls wear its paint
  move?: number; // how it moves in the vertex shader (shotKit.ts)
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

// ---- noise -------------------------------------------------------------------------------------------------------------------------------

const lattice = (x: number, y: number, z: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Value noise, 0..1. */
export function noise3(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  let [u, v, w] = [x - i, y - j, z - k];
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  w = w * w * (3 - 2 * w);
  const at = (dx: number, dy: number, dz: number): number => lattice(i + dx, j + dy, k + dz);
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w);
}

// ---- fields ------------------------------------------------------------------------------------------------------------------------------

/** `f` moved to `at` and turned (Euler, radians), or its z axis laid along `aim`. */
export function placed(f: Field, at: V3 = [0, 0, 0], rot?: V3, aim?: V3): Field {
  if (!rot && !aim) return (x, y, z) => f(x - at[0], y - at[1], z - at[2]);
  const q = aim ? new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...aim).normalize()) : new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot!));
  const m = new THREE.Matrix4().makeRotationFromQuaternion(q.invert()).elements;
  return (x, y, z) => {
    const [a, b, c] = [x - at[0], y - at[1], z - at[2]];
    return f(m[0]! * a + m[4]! * b + m[8]! * c, m[1]! * a + m[5]! * b + m[9]! * c, m[2]! * a + m[6]! * b + m[10]! * c);
  };
}

/** An egg of half-lengths `r`. */
export const egg = (at: V3, r: V3 | number, rot?: V3): Field => {
  const [a, b, c] = typeof r === 'number' ? [r, r, r] : r;
  return placed((x, y, z) => {
    const k0 = Math.hypot(x / a, y / b, z / c);
    const k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
    return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
  }, at, rot);
};
/** A limb from `a` to `b`, `ra` thick at one end and `rb` at the other, its ends round. */
export function limbOf(a: V3, b: V3, ra: number, rb: number): Field {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = bx * bx + by * by + bz * bz || 1e-9;
  return (x, y, z) => {
    const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
    const t = clamp01((px * bx + py * by + pz * bz) / l2);
    return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - mix(ra, rb, t);
  };
}
/** A limb through `points`, its thickness going from the first of `r` to the last. */
export function rope(points: readonly V3[], r: readonly number[]): Field {
  const parts = points.slice(1).map((p, i) => {
    const at = (k: number): number => {
      const t = (k / (points.length - 1)) * (r.length - 1);
      const n = Math.min(r.length - 2, Math.floor(t));
      return r.length === 1 ? r[0]! : mix(r[n]!, r[n + 1]!, t - n);
    };
    return limbOf(points[i]!, p, at(i), at(i + 1));
  });
  return (x, y, z) => {
    let d = Infinity;
    for (const f of parts) d = Math.min(d, f(x, y, z));
    return d;
  };
}
/** A block of half-lengths `h`, its edges rounded by `round`. */
export const block = (at: V3, h: V3, round = 0.04, rot?: V3): Field =>
  placed((x, y, z) => {
    const [a, b, c] = [Math.abs(x) - h[0] + round, Math.abs(y) - h[1] + round, Math.abs(z) - h[2] + round];
    return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - round;
  }, at, rot);
/** A ring of radius `big`, `small` thick, its axis along z. */
export const hoop = (at: V3, big: number, small: number, rot?: V3, wide = 1): Field => placed((x, y, z) => Math.hypot(Math.hypot(x / wide, y) - big, z) - small, at, rot);
/** What is turned on a lathe about z: `profile` gives its radius at each z between its ends (linear between the points, [z, r]). */
export function turned(profile: readonly (readonly [number, number])[], at: V3 = [0, 0, 0], rot?: V3): Field {
  const [first, last] = [profile[0]!, profile[profile.length - 1]!];
  return placed((x, y, z) => {
    let n = 0;
    while (n < profile.length - 2 && z > profile[n + 1]![0]) n++;
    const [a, b] = [profile[n]!, profile[n + 1]!];
    const t = clamp01((z - a[0]) / (b[0] - a[0] || 1e-9));
    const slope = (b[1] - a[1]) / (b[0] - a[0] || 1e-9);
    const side = (Math.hypot(x, y) - mix(a[1], b[1], t)) / Math.sqrt(1 + Math.min(4, slope * slope));
    return Math.max(side, first[0] - z, z - last[0]);
  }, at, rot);
}
export const both = (a: Field, b: Field): Field => (x, y, z) => Math.max(a(x, y, z), b(x, y, z));
export const either = (...f: Field[]): Field => (x, y, z) => f.reduce((d, g) => Math.min(d, g(x, y, z)), Infinity);
export const less = (a: Field, b: Field): Field => (x, y, z) => Math.max(a(x, y, z), -b(x, y, z));
/** `f`'s face broken by noise: `by` deep, `often` to a unit, and finer over it. */
export const rough = (f: Field, by: number, often: number, seed = 0): Field => (x, y, z) => {
  const d = f(x, y, z);
  if (Math.abs(d) > by * 3) return d;
  const [a, b, c] = [x * often + seed, y * often + seed * 1.7, z * often - seed];
  return d + by * (noise3(a, b, c) + 0.45 * noise3(a * 2.3, b * 2.3, c * 2.3) - 0.72) * 1.4;
};
/** A stone broken by hand: a ball planed by `n` flats that no two stones share, half-lengths `r`. */
export function broken(at: V3, r: V3, n: number, seed: number, keep = 0.72): Field {
  const flats = Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.39996 + seed * 1.31 + lattice(i, seed, 3) * 0.7;
    const s = Math.sqrt(Math.max(0, 1 - y * y));
    return [Math.cos(a) * s, y, Math.sin(a) * s, keep + (1 - keep) * lattice(i, seed, 7)] as const;
  });
  const least = Math.min(...r);
  return (x, y, z) => {
    const [a, b, c] = [(x - at[0]) / r[0], (y - at[1]) / r[1], (z - at[2]) / r[2]];
    let d = -Infinity;
    for (const [p, q, s, o] of flats) d = Math.max(d, a * p + b * q + c * s - o);
    return d * least;
  };
}

// ---- the skin ----------------------------------------------------------------------------------------------------------------------------

export interface SculptOpts {
  cell?: number; // the size of its net (default 0.07: a body two units long is some thirty across)
  shade?: number; // how far its creases are darkened, 0..1
}

const FAR = 0.36; // how far off a mass is still asked about: past its creases' reach

const smin = (a: number, b: number, k: number): number => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** The masses skinned as one body: each vertex with its normal, its paint and how it moves. */
export function sculpt(masses: readonly Mass[], o: SculptOpts = {}): THREE.BufferGeometry {
  const cell = o.cell ?? 0.07;
  const all = masses.map((m) => ({ ...m, box: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] })); // (each with the box it lies in: it is asked for nothing out of it)
  const field: Field = (x, y, z) => {
    let d = Infinity;
    for (const m of all) {
      const b = m.box;
      if (x < b[0]! || y < b[1]! || z < b[2]! || x > b[3]! || y > b[4]! || z > b[5]!) continue;
      const e = m.d(x, y, z);
      if (m.cut) d = -smin(-d, e, m.melt ?? 0);
      else d = d === Infinity ? e : smin(d, e, m.melt ?? 0);
    }
    return d === Infinity ? FAR : d;
  };
  // how far it reaches: walked out from the middle on a coarse net
  const R = 2.1;
  const wide = 0.14;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  const n0 = Math.ceil((2 * R) / wide);
  const coarse = new Float32Array((n0 + 1) ** 3);
  const c0 = (i: number, j: number, k: number): number => (i * (n0 + 1) + j) * (n0 + 1) + k;
  for (const m of all) {
    const out = FAR + (m.melt ?? 0);
    const found = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = 0; i <= n0; i++) for (let j = 0; j <= n0; j++) for (let k = 0; k <= n0; k += 1) {
      const x = -R + i * wide, y = -R + j * wide, z = -R + k * wide;
      const d = m.d(x, y, z);
      if (d >= out) {
        k += Math.max(0, Math.floor((d - out) / wide) - 1); // (nothing of it nearer than that)
        continue;
      }
      if (x < found[0]!) found[0] = x;
      if (y < found[1]!) found[1] = y;
      if (z < found[2]!) found[2] = z;
      if (x > found[3]!) found[3] = x;
      if (y > found[4]!) found[4] = y;
      if (z > found[5]!) found[5] = z;
    }
    m.box = found;
  }
  for (let i = 0; i <= n0; i++) for (let j = 0; j <= n0; j++) for (let k = 0; k <= n0; k++) {
    const p = [-R + i * wide, -R + j * wide, -R + k * wide];
    const d = (coarse[c0(i, j, k)] = field(p[0]!, p[1]!, p[2]!));
    if (d < wide * 0.95) for (let a = 0; a < 3; a++) [lo[a], hi[a]] = [Math.min(lo[a]!, p[a]!), Math.max(hi[a]!, p[a]!)];
  }
  if (lo[0] === Infinity) return empty();
  const min = lo.map((v) => v - wide);
  const n = hi.map((v, a) => Math.ceil((v + wide - min[a]!) / cell) + 1);
  const at = (i: number, j: number, k: number): number => (i * n[1]! + j) * n[2]! + k;
  const D = new Float32Array(n[0]! * n[1]! * n[2]!);
  for (let i = 0; i < n[0]!; i++) for (let j = 0; j < n[1]!; j++) for (let k = 0; k < n[2]!; k++) {
    const [x, y, z] = [min[0]! + i * cell, min[1]! + j * cell, min[2]! + k * cell];
    const far = coarse[c0(Math.min(n0, Math.max(0, Math.round((x + R) / wide))), Math.min(n0, Math.max(0, Math.round((y + R) / wide))), Math.min(n0, Math.max(0, Math.round((z + R) / wide))))]!;
    D[at(i, j, k)] = Math.abs(far) > wide * 2.2 ? far : field(x, y, z); // (far from its face the coarse net says enough)
  }
  // one vertex to each cell its face goes through, at the mean of where it crosses the cell's edges
  const id = new Int32Array(D.length).fill(-1);
  const V: number[] = [];
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] as const;
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
  for (let i = 0; i < n[0]! - 1; i++) for (let j = 0; j < n[1]! - 1; j++) for (let k = 0; k < n[2]! - 1; k++) {
    let mask = 0;
    const v = corner.map(([a, b, c], q) => {
      const d = D[at(i + a, j + b, k + c)]!;
      if (d < 0) mask |= 1 << q;
      return d;
    });
    if (mask === 0 || mask === 255) continue;
    const s = [0, 0, 0];
    let m = 0;
    for (const [a, b] of edges) {
      if (v[a]! < 0 === v[b]! < 0) continue;
      const t = v[a]! / (v[a]! - v[b]!);
      for (let q = 0; q < 3; q++) s[q] += mix(corner[a]![q]!, corner[b]![q]!, t);
      m++;
    }
    id[at(i, j, k)] = V.length / 3;
    V.push(min[0]! + (i + s[0]! / m) * cell, min[1]! + (j + s[1]! / m) * cell, min[2]! + (k + s[2]! / m) * cell);
  }
  const tris: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean): void => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) tris.push(a, c, b, a, d, c);
    else tris.push(a, b, c, a, c, d);
  };
  for (let i = 1; i < n[0]! - 1; i++) for (let j = 1; j < n[1]! - 1; j++) for (let k = 1; k < n[2]! - 1; k++) {
    const d = D[at(i, j, k)]! < 0;
    if (d !== D[at(i + 1, j, k)]! < 0) quad(id[at(i, j - 1, k - 1)]!, id[at(i, j, k - 1)]!, id[at(i, j, k)]!, id[at(i, j - 1, k)]!, !d);
    if (d !== D[at(i, j + 1, k)]! < 0) quad(id[at(i - 1, j, k - 1)]!, id[at(i - 1, j, k)]!, id[at(i, j, k)]!, id[at(i, j, k - 1)]!, !d);
    if (d !== D[at(i, j, k + 1)]! < 0) quad(id[at(i - 1, j - 1, k)]!, id[at(i, j - 1, k)]!, id[at(i, j, k)]!, id[at(i - 1, j, k)]!, !d);
  }
  return skin(V, tris, all, field, o);
}

const ATTRS = [['normal', 3], ['aPaint', 4], ['aStuff', 4], ['aMove', 2]] as const;
function empty(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  for (const [name, size] of ATTRS) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(0), size));
  g.setIndex([]);
  return g;
}

function skin(V: number[], tris: number[], masses: readonly (Mass & { box: number[] })[], field: Field, o: SculptOpts): THREE.BufferGeometry {
  const count = V.length / 3;
  const N = new Float32Array(count * 3);
  const P = new Float32Array(count * 4);
  const S = new Float32Array(count * 4);
  const M = new Float32Array(count * 2);
  const e = 0.02;
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [V[i * 3]!, V[i * 3 + 1]!, V[i * 3 + 2]!];
    let [a, b, c] = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)];
    const l = Math.hypot(a, b, c) || 1;
    [a, b, c] = [a / l, b / l, c / l];
    N.set([a, b, c], i * 3);
    // the nearest mass paints it, and the next lends its colour where they melt
    const here = masses.filter(({ box: q }) => x >= q[0]! && y >= q[1]! && z >= q[2]! && x <= q[3]! && y <= q[4]! && z <= q[5]!);
    const off = here.map((m) => Math.abs(m.d(x, y, z)));
    const near = Math.min(...off);
    const own = here[off.indexOf(near)]!;
    const sum = [0, 0, 0, 0, 0];
    for (const [k, m] of here.entries()) {
      const w = m === own ? 1 : m.paint.stuff === own.paint.stuff && !m.cut ? Math.exp(-(off[k]! - near) * 26) : 0;
      if (w < 0.01) continue;
      for (let q = 0; q < 3; q++) sum[q] += m.paint.rgb[q]! * w;
      sum[3] += m.paint.tint * w;
      sum[4] += w;
    }
    P.set([sum[0]! / sum[4]!, sum[1]! / sum[4]!, sum[2]! / sum[4]!, sum[3]! / sum[4]!], i * 4);
    // its creases: how much nearer than it should be the body is, a little way out along the normal
    let shut = 0;
    for (const [far, w] of [[0.07, 0.5], [0.17, 0.32], [0.34, 0.18]] as const) shut += w * clamp01(1 - field(x + a * far, y + b * far, z + c * far) / far);
    S.set([own.paint.stuff, own.paint.gloss, own.paint.glow, 1 - (o.shade ?? 0.75) * shut], i * 4);
    M.set([weight(own.move ?? 0, x, z), own.move ?? 0], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('aPaint', new THREE.BufferAttribute(P, 4));
  g.setAttribute('aStuff', new THREE.BufferAttribute(S, 4));
  g.setAttribute('aMove', new THREE.BufferAttribute(M, 2));
  g.setIndex(tris);
  return g;
}

/** How much of a part's move each vertex takes, by where it lies in the body. */
export const weight = (move: number, x: number, z: number): number => {
  if (move === 1) return clamp01(0.5 - z * 0.45);
  if (move === 3) return clamp01(Math.abs(x) * 1.2);
  return move === 2 ? 1 : 0;
};
