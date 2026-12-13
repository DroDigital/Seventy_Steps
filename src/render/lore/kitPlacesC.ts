/**
 * What the built pieces of Yig's, Nug and Yeb's, Bokrug's and the Other Gods' places share (2026-12-12; render/lore/shapesYig.ts,
 * shapesNug.ts, shapesIb.ts, shapesHatheg.ts): a tube swept along any path (a serpent's body, an arm, a chain's run), a lumpy stone,
 * a chain of links, a flat blade seen from both sides, and the colours the four places are painted in. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tileUv, tint } from '../meshKit';
import { scatter } from '../propKit';
import type { Rgb } from '../palette';

export type V3 = readonly [number, number, number];

/** Geometries merged, indexed or not. */
export const fuse = (parts: readonly THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

/** A point on the smooth curve through `pts` (Catmull-Rom), `t` in 0..1. */
export function along(pts: readonly V3[], t: number): [number, number, number] {
  const n = pts.length - 1;
  const f = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(f);
  const u = f - i;
  const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(n, i + 2)]!];
  const at = (k: 0 | 1 | 2): number => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u);
  return [at(0), at(1), at(2)];
}

/** `n` + 1 points along the smooth curve through `pts`. */
export const curve = (pts: readonly V3[], n: number): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => along(pts, i / n));

export interface SweepLook {
  sides?: number; // (10)
  wide?: number | ((t: number) => number); // the section's breadth, times its radius (1)
  tall?: number | ((t: number) => number); // its height, times its radius (1)
  colour: Rgb | ((t: number, a: number, ring: number, side: number) => Rgb); // by the share along, the angle about (0 the section's top, ±π its belly), and the cell
  tile?: number; // metres a repeat of the texture (2)
}

/**
 * A tube swept through `path`, its radius `r(t)` along it, closed at both ends: a section's `up` is held as near the world's up as the
 * path lets it (so `wide` and `tall` flatten a serpent's belly to the ground), its faces wound outward, its points shared so it is
 * shaded round.
 */
export function sweep(path: readonly V3[], r: number | ((t: number) => number), look: SweepLook): THREE.BufferGeometry {
  const sides = look.sides ?? 10;
  const n = path.length;
  const num = (v: number | ((t: number) => number) | undefined, t: number): number => (typeof v === 'function' ? v(t) : v ?? 1);
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const P = path.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  let run = 0;
  let up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0;
    const T = new THREE.Vector3().subVectors(P[Math.min(n - 1, i + 1)]!, P[Math.max(0, i - 1)]!).normalize();
    // the section's up: the last one carried along, pulled back toward the world's where the path is not upright
    const pull = new THREE.Vector3(0, 1, 0).addScaledVector(T, -T.y);
    if (pull.lengthSq() > 0.04) up.lerp(pull.normalize(), 0.5);
    up.addScaledVector(T, -up.dot(T));
    if (up.lengthSq() < 1e-6) up.set(1, 0, 0).addScaledVector(T, -T.x);
    up.normalize();
    const side = new THREE.Vector3().crossVectors(T, up).normalize(); // (side, up, T) right-handed: side × up = T
    if (i > 0) run += P[i]!.distanceTo(P[i - 1]!);
    const rad = num(r, t);
    const [w, h] = [rad * num(look.wide, t), rad * num(look.tall, t)];
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      // from the top, round by the side: a = 0 the top, π the belly
      const [cs, sn] = [Math.cos(a), Math.sin(a)];
      pos.push(P[i]!.x + up.x * cs * h + side.x * sn * w, P[i]!.y + up.y * cs * h + side.y * sn * w, P[i]!.z + up.z * cs * h + side.z * sn * w);
      uv.push((k / sides) * Math.max(1, Math.round((Math.PI * (w + h)) / (look.tile ?? 2))), run / (look.tile ?? 2));
      const ang = a > Math.PI ? a - Math.PI * 2 : a;
      const c = typeof look.colour === 'function' ? look.colour(t, ang, i, k % sides) : look.colour;
      col.push(c[0], c[1], c[2]);
    }
  }
  const row = sides + 1;
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) {
    const [a, b, c, d] = [i * row + k, i * row + k + 1, (i + 1) * row + k + 1, (i + 1) * row + k];
    // up × side = T: the angle runs anticlockwise about the path, so (a, b, c) faces outward
    idx.push(a, b, c, a, c, d);
  }
  // the ends, each a fan about its middle, with points of its own so its texture is laid flat across it (not smeared from the rim's one row)
  const tile = look.tile ?? 2;
  for (const [end, at] of [[0, P[0]!], [n - 1, P[n - 1]!]] as const) {
    const mid = pos.length / 3;
    pos.push(at.x, at.y, at.z);
    uv.push(0.5, 0.5);
    const c = typeof look.colour === 'function' ? look.colour(end === 0 ? 0 : 1, 0, end, 0) : look.colour;
    col.push(c[0], c[1], c[2]);
    for (let k = 0; k <= sides; k++) {
      const q = end * row + k;
      const a = (k / sides) * Math.PI * 2;
      const rr = Math.hypot(pos[q * 3]! - at.x, pos[q * 3 + 1]! - at.y, pos[q * 3 + 2]! - at.z);
      pos.push(pos[q * 3]!, pos[q * 3 + 1]!, pos[q * 3 + 2]!);
      uv.push(0.5 + (Math.cos(a) * rr) / tile, 0.5 + (Math.sin(a) * rr) / tile);
      col.push(col[q * 3]!, col[q * 3 + 1]!, col[q * 3 + 2]!);
    }
    for (let k = 0; k < sides; k++) {
      const [a, b] = [mid + 1 + k, mid + 2 + k];
      if (end === 0) idx.push(mid, b, a);
      else idx.push(mid, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A lumpy stone about (x, y, z): an icosahedron of radius `r` scaled (sx, sy, sz) and roughened by `rough` of its radius, the same at shared corners. */
export function stoneLump(r: number, x: number, y: number, z: number, c: Rgb, salt: number, rough = 0.2, s: V3 = [1, 1, 1], detail = 1): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [px, py, pz] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const k = 1 + (scatter(px, py, pz, salt) - 0.5) * 2 * rough;
    pos.setXYZ(i, px * k * s[0], py * k * s[1], pz * k * s[2]);
  }
  g.computeVertexNormals();
  return tint(tileUv(g, r * 3, r * 3), c).translate(x, y, z);
}

/** A ball of radius `r` about (x, y, z), scaled (sx, sy, sz). */
export const ball = (r: number, x: number, y: number, z: number, c: Rgb, s: V3 = [1, 1, 1], detail = 2): THREE.BufferGeometry =>
  tint(tileUv(new THREE.IcosahedronGeometry(r, detail).scale(s[0], s[1], s[2]), r * 3, r * 3), c).translate(x, y, z);

/** A chain hanging from `top` straight down `len` metres: links by turns across x and z, `link` metres each. */
export function chain(top: V3, len: number, link: number, thick: number, c: Rgb): THREE.BufferGeometry {
  const n = Math.max(2, Math.round(len / (link * 0.72)));
  const step = len / n;
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.TorusGeometry(link * 0.42, thick, 5, 8).scale(0.62, 1, 1);
    if (i % 2) g.rotateY(Math.PI / 2);
    parts.push(g.translate(top[0], top[1] - step * (i + 0.5), top[2]));
  }
  return tint(tileUv(mergeGeometries(parts), 1, 1), c);
}

/** A flat blade from `a` to `b`, `w0` wide at `a` and `w1` at `b`, lying across `across`, drawn from both sides. */
export function blade(a: V3, b: V3, w0: number, w1: number, across: V3, c: Rgb, c1: Rgb = c): THREE.BufferGeometry {
  const s = new THREE.Vector3(across[0], across[1], across[2]).normalize();
  const A = new THREE.Vector3(a[0], a[1], a[2]);
  const B = new THREE.Vector3(b[0], b[1], b[2]);
  const q = [A.clone().addScaledVector(s, -w0 / 2), A.clone().addScaledVector(s, w0 / 2), B.clone().addScaledVector(s, w1 / 2), B.clone().addScaledVector(s, -w1 / 2)];
  const nrm = new THREE.Vector3().subVectors(q[1]!, q[0]!).cross(new THREE.Vector3().subVectors(q[3]!, q[0]!)).normalize();
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const no: number[] = [];
  const st = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const [order, sign] of [[[0, 1, 2, 0, 2, 3], 1], [[0, 2, 1, 0, 3, 2], -1]] as const) for (const k of order) {
    pos.push(q[k]!.x, q[k]!.y, q[k]!.z);
    uv.push(st[k]![0]!, st[k]![1]!);
    const cc = k < 2 ? c : c1;
    col.push(cc[0], cc[1], cc[2]);
    no.push(nrm.x * sign, nrm.y * sign, nrm.z * sign);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** A number in 0..1 from a seed and a count, the same every time. */
export const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

// the four places' own colours (display sRGB, laid over their material's texture)
export const RED_ROCK: Rgb = [0.74, 0.47, 0.34]; // Oklahoma's red sandstone
export const STRAW: Rgb = [0.86, 0.74, 0.44];
export const HIDE: Rgb = [0.62, 0.5, 0.36];
export const BASALT: Rgb = [0.27, 0.27, 0.33];
export const GOLD: Rgb = [1.0, 0.78, 0.34];
export const IB_GREEN: Rgb = [0.42, 0.66, 0.52];
export const PEAK: Rgb = [0.6, 0.58, 0.7];
