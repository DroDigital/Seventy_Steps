/**
 * 2026-12-23: every built face at its texture's true size (docs/SURFACE_MAPS.md). A box's faces come from three.js each with the whole of a UV unit
 * over them, whatever their size, and most props were made of such boxes: two metres of blocks were squeezed onto a post's foot, a yard's planks
 * across a rail four inches deep, and what is small swam with grain as fine as dust. Here each face of a geometry (its triangles that share their
 * vertices) is measured, metres to the UV unit each way, and one that is off its true size is brought to it; one that was laid right is left.
 * Wood is laid as a joiner would besides: its grain along the longer way of a narrow piece, and what is no wider than a board is cut out of one board
 * of the texture (render/textureBuilt.ts `plankLay`), so no seam runs down the middle of a table's leg.
 */

import type * as THREE from 'three';
import { hash2 } from '../core/rng';
import { N, startOf } from './builtPaint';
import { JOIST, plankLay } from './textureBuilt';
import { UV_PER_TEXTURE } from './textures';

const METRES = 2; // to a UV unit (render/meshKit.ts worldUv)
const OFF = 1.4; // how many times too large or too small a face's texture is before it is brought to its size
const NARROW = 1.2; // metres: a piece of wood narrower than this has its grain along it
const TO_UV = UV_PER_TEXTURE / N; // a texel in UV units

/** The boards a piece may be cut from, in UV units (the middle and the breadth of each, the middle and the length), the largest first. */
const boards = new Map<number, readonly { u: number; w: number; v: number; h: number }[]>();
export function boardsOf(seed: number): readonly { u: number; w: number; v: number; h: number }[] {
  let b = boards.get(seed);
  if (!b) {
    const [sx, sy] = startOf(seed);
    b = plankLay(1).flatMap(({ x, w, first, second }) => [[first, second], [second, first + 6]].map(([from, to]) => ({
      u: (x + w / 2 - sx) * TO_UV, w: (w - 3) * TO_UV, v: (((from + to) / 2) * JOIST - sy) * TO_UV, h: ((to - from) * JOIST - 6) * TO_UV,
    }))).sort((p, q) => q.w * q.h - p.w * p.h);
    boards.set(seed, b);
  }
  return b;
}

/**
 * Whether a board is half a tile long. The materials lay a second copy of the wood over the first, half a tile along (render/textures.ts
 * PATTERN_SHIFT), and there alone no plank of either copy ends within it: elsewhere a rail cut from one board showed the butt of another.
 */
const HALF = { h: UV_PER_TEXTURE / 2 - 6 * TO_UV };
export const half = (b: { h: number }): boolean => Math.abs(b.h - HALF.h) < 1e-6;

/** Which vertices of `geo` hang together as one face: an id for each. Vertices are joined by the triangles they share, and, in a geometry with no index, by lying at one point under one normal. */
function facesOf(geo: THREE.BufferGeometry): Int32Array {
  const index = geo.getIndex()?.array;
  const n = geo.getAttribute('position').count;
  const up = new Int32Array(n);
  for (let i = 0; i < n; i++) up[i] = i;
  const find = (i: number): number => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  const m = index ? index.length : n;
  for (let i = 0; i + 2 < m; i += 3) {
    const a = find(index ? index[i] : i);
    up[find(index ? index[i + 1] : i + 1)] = a;
    up[find(index ? index[i + 2] : i + 2)] = find(a);
  }
  const normal = geo.getAttribute('normal');
  if (!index && normal) {
    const [pos, uv, nor] = [geo.getAttribute('position').array, geo.getAttribute('uv').array, normal.array];
    const key = new Int32Array(n * 8); // a vertex's place, UV and normal, rounded
    const first = new Map<number, number>(); // by a hash of its key, the first vertex of it...
    const next = new Int32Array(n).fill(-1); // ...and those after it whose keys only share the hash
    for (let i = 0, k = 0; i < n; i++, k += 8) {
      for (let c = 0; c < 3; c++) {
        key[k + c] = Math.round(pos[i * 3 + c] * 500);
        key[k + 5 + c] = Math.round(nor[i * 3 + c] * 8);
      }
      key[k + 3] = Math.round(uv[i * 2] * 500);
      key[k + 4] = Math.round(uv[i * 2 + 1] * 500);
      let h = 17;
      for (let c = 0; c < 8; c++) h = (Math.imul(h, 31) + key[k + c]) | 0;
      let j = first.get(h);
      if (j === undefined) {
        first.set(h, i);
        continue;
      }
      for (;;) {
        let same = true;
        for (let c = 0; c < 8 && same; c++) same = key[j * 8 + c] === key[k + c];
        if (same) {
          up[find(i)] = find(j);
          break;
        }
        if (next[j] < 0) {
          next[j] = i;
          break;
        }
        j = next[j];
      }
    }
  }
  for (let i = 0; i < n; i++) up[i] = find(i);
  return up;
}

interface Measure { u: number; v: number; area: number; min: [number, number]; max: [number, number]; n: [number, number, number]; x: number; y: number; z: number; count: number }

/** Lays `geo`'s texture at its true size, face by face; with `grain` (the seed its material draws the wood with), as wood is laid. Changes its UVs in place. */
export const trueUv = (geo: THREE.BufferGeometry, grain?: number): THREE.BufferGeometry => (layTrue(geo, grain), geo);

/** The same, giving the lesser side of its broadest face, in metres (a round one's by its breadth): what tells a wall from a stone. */
export function layTrue(geo: THREE.BufferGeometry, grain?: number): number {
  const [pos, uv, index] = [geo.getAttribute('position'), geo.getAttribute('uv'), geo.getIndex()];
  if (!uv || !pos.count) return 0;
  const face = facesOf(geo);
  const of = new Map<number, Measure>();
  const [P, T, I] = [pos.array, uv.array, index?.array]; // (read straight: every prop and every dressed stone passes here)
  const m = I ? I.length : pos.count;
  let last = -1; // a face's triangles follow one another
  let f: Measure | undefined;
  for (let i = 0; i + 2 < m; i += 3) {
    const [va, vb, vc] = I ? [I[i], I[i + 1], I[i + 2]] : [i, i + 1, i + 2];
    const [a, b, c] = [va * 3, vb * 3, vc * 3];
    const x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2];
    const x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2];
    const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
    const area = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (area < 1e-9) continue;
    if (face[va] !== last || !f) {
      f = of.get((last = face[va]));
      if (!f) of.set(last, (f = { u: 0, v: 0, area: 0, min: [Infinity, Infinity], max: [-Infinity, -Infinity], n: [0, 0, 0], x: 0, y: 0, z: 0, count: 0 }));
    }
    const u1 = T[vb * 2] - T[va * 2], v1 = T[vb * 2 + 1] - T[va * 2 + 1], u2 = T[vc * 2] - T[va * 2], v2 = T[vc * 2 + 1] - T[va * 2 + 1];
    const det = u1 * v2 - u2 * v1;
    f.n[0] += nx; f.n[1] += ny; f.n[2] += nz;
    f.area += area;
    if (Math.abs(det) > 1e-9) {
      const [ux, uy, uz] = [x1 * v2 - x2 * v1, y1 * v2 - y2 * v1, z1 * v2 - z2 * v1];
      const [wx, wy, wz] = [x2 * u1 - x1 * u2, y2 * u1 - y1 * u2, z2 * u1 - z1 * u2];
      f.u += area * (Math.sqrt(ux * ux + uy * uy + uz * uz) / Math.abs(det)); // metres to the unit of u
      f.v += area * (Math.sqrt(wx * wx + wy * wy + wz * wz) / Math.abs(det));
    }
  }
  [last, f] = [-1, undefined];
  for (let i = 0; i < pos.count; i++) {
    if (face[i] !== last) f = of.get((last = face[i]));
    if (!f) continue;
    const [u, v] = [T[i * 2], T[i * 2 + 1]];
    if (u < f.min[0]) f.min[0] = u;
    if (u > f.max[0]) f.max[0] = u;
    if (v < f.min[1]) f.min[1] = v;
    if (v > f.max[1]) f.max[1] = v;
    f.x += P[i * 3]; f.y += P[i * 3 + 1]; f.z += P[i * 3 + 2]; f.count++;
  }
  /** What a face's UVs are turned to: scale, whether its ways change places, and what is added. */
  let broadest = 0;
  const to = new Map<number, { su: number; sv: number; turn: boolean; du: number; dv: number }>();
  for (const [id, f] of of) {
    const [mu, mv] = [f.u / f.area / METRES, f.v / f.area / METRES];
    if (!(mu > 1e-6) || !(mv > 1e-6)) continue;
    let [su, sv] = [mu > OFF || mu < 1 / OFF ? mu : 1, mv > OFF || mv < 1 / OFF ? mv : 1];
    let [turn, du, dv] = [false, 0, 0];
    const [w, l] = [(f.max[0] - f.min[0]) * su, (f.max[1] - f.min[1]) * sv];
    const round = Math.hypot(...f.n) / f.area < 0.85; // a pole, a leg, a stave's run: its u goes about it
    broadest = Math.max(broadest, Math.min(round ? w / Math.PI : w, l) * METRES);
    if (grain !== undefined) {
      turn = !round && w > l * 1.3 && l * METRES < NARROW;
      const [across, along] = turn ? [l, w] : [w, l];
      const list = boardsOf(grain);
      const widest = list.reduce((a, b) => Math.max(a, b.w), 0);
      const h = hash2(Math.round((f.x / f.count) * 50), Math.round(((f.y + 3 * f.z) / f.count) * 50), 611);
      if (across <= widest || (round && across * METRES < NARROW)) { // out of one board: one of those it fits on, the longer first
        const fit = list.filter((b) => b.w >= Math.min(across, widest) && b.h >= Math.min(along, 0.8));
        const clear = along <= HALF.h ? fit.filter(half) : []; // (and out of one no plank of the texture's second copy ends in, where it is no longer than they are)
        const from = clear.length ? clear : fit;
        const b = from.length ? from[Math.floor(h * from.length)] : list[0];
        const squeeze = Math.min(1, b.w / across);
        if (turn) sv *= squeeze;
        else su *= squeeze;
        const [mid0, mid1] = [((f.min[0] + f.max[0]) / 2) * su, ((f.min[1] + f.max[1]) / 2) * sv];
        const slack = Math.max(0, b.h - along) * (hash2(Math.round(h * 9973), 3, 613) - 0.5);
        du = b.u - (turn ? mid1 : mid0);
        dv = b.v + slack - (turn ? mid0 : mid1);
      }
    }
    if (su !== 1 || sv !== 1 || turn || du || dv) to.set(id, { su, sv, turn, du, dv });
  }
  if (!to.size) return broadest;
  for (let i = 0; i < pos.count; i++) {
    const t = to.get(face[i]);
    if (!t) continue;
    const [u, v] = [uv.getX(i) * t.su, uv.getY(i) * t.sv];
    uv.setXY(i, (t.turn ? v : u) + t.du, (t.turn ? u : v) + t.dv);
  }
  uv.needsUpdate = true;
  return broadest;
}
