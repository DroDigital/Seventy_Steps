/**
 * A geometry of many closed pieces taken apart into its stones, so that some of them can be cut short or left out, and put together again
 * with every attribute (2026-12-22, out of reliefWay.ts: a wall's own relief gives way to what hangs on the wall; ruinWay.ts: what is laid
 * on a broken wall ends where the wall does). Render only.
 */

import * as THREE from 'three';
import { connected } from './cutAway';

export type Attrs = { name: string; size: number; array: Float32Array; norm: boolean; type: Float32ArrayConstructor }[];

/** A closed piece: its box, and its triangles as they stand in the geometry, or their corners with all they carry once it is worked. */
export interface Stone { b: number[]; tris?: number[]; verts?: number[][][] }

/** A stone taken up to be worked. */
export const opened = (s: Stone, attrs: Attrs): Stone => (s.verts ? s : { b: s.b, verts: s.tris!.flatMap((t) => [0, 1, 2].map((i) => attrs.map((a) => Array.from({ length: a.size }, (_, k) => a.array[(t * 3 + i) * a.size + k]!)))) });

/** The stones of a geometry (triangles that share a corner are one stone), each with the box about it. */
export function takenApart(g: THREE.BufferGeometry): { attrs: Attrs; stones: Stone[] } {
  const flat = g.index ? g.toNonIndexed() : g;
  const pos = flat.getAttribute('position').array;
  const count = Math.floor(pos.length / 9);
  const piece = connected(count, pos);
  const stones = new Map<number, Stone>();
  for (let t = 0; t < count; t++) {
    let s = stones.get(piece[t]!);
    if (!s) stones.set(piece[t]!, (s = { b: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], tris: [] }));
    s.tris!.push(t);
    for (let i = t * 3; i < t * 3 + 3; i++) for (let k = 0; k < 3; k++) { const v = pos[i * 3 + k]!; if (v < s.b[k]!) s.b[k] = v; if (v > s.b[k + 3]!) s.b[k + 3] = v; }
  }
  const attrs: Attrs = Object.entries(flat.attributes).map(([name, a]) => ({ name, size: a.itemSize, array: a.array as Float32Array, norm: a.normalized, type: a.array.constructor as Float32ArrayConstructor }));
  return { attrs, stones: [...stones.values()] };
}

/** The geometry `g` again, of the stones `live`. */
export function putTogether(g: THREE.BufferGeometry, attrs: Attrs, live: readonly Stone[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  const total = live.reduce((n, s) => n + (s.verts?.length ?? s.tris!.length * 3), 0);
  attrs.forEach((a, i) => {
    const array = new a.type(total * a.size);
    let w = 0;
    for (const s of live) {
      if (s.verts) for (const v of s.verts) for (const x of v[i]!) array[w++] = x;
      else for (const t of s.tris!) for (let n = t * 3 * a.size; n < (t + 1) * 3 * a.size; n++) array[w++] = a.array[n]!;
    }
    out.setAttribute(a.name, new THREE.BufferAttribute(array, a.size, a.norm));
  });
  if (g.index) out.setIndex([...Array(total).keys()]);
  out.userData = { ...g.userData };
  return out;
}

/** A stone cut short to between `lo` and `hi` along `axis`: every corner beyond is brought back to it, its picture staying where it was on the stone. */
export function clamped(s: Stone, axis: number, lo: number, hi: number, attrs: Attrs): Stone {
  const [p, u] = [attrs.findIndex((a) => a.name === 'position'), attrs.findIndex((a) => a.name === 'uv')];
  const verts: number[][][] = [];
  for (let t = 0; t < s.verts!.length; t += 3) {
    const tri = s.verts!.slice(t, t + 3);
    const moved = tri.map((v) => Math.min(hi, Math.max(lo, v[p]![axis]!)));
    const slope = u < 0 ? [0, 0] : slopeOf(tri.map((v) => v[p]!), tri.map((v) => v[u]!), axis);
    tri.forEach((v, i) => {
      const d = moved[i]! - v[p]![axis]!;
      if (!d) { verts.push(v); return; }
      const w = v.map((a) => a.slice());
      w[p]![axis] = moved[i]!;
      if (u >= 0) { w[u]![0]! += slope[0]! * d; w[u]![1]! += slope[1]! * d; }
      verts.push(w);
    });
  }
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const v of verts) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k]!, v[p]![k]!); b[k + 3] = Math.max(b[k + 3]!, v[p]![k]!); }
  return { b, verts };
}

/** How a triangle's picture runs along a world axis: what its uv gains for a metre of it, within the triangle's own plane. */
function slopeOf(P: number[][], U: number[][], axis: number): [number, number] {
  const [e, f] = [[0, 1, 2].map((k) => P[1]![k]! - P[0]![k]!), [0, 1, 2].map((k) => P[2]![k]! - P[0]![k]!)];
  const dot = (a: number[], b: number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  const [ee, ef, ff] = [dot(e, e), dot(e, f), dot(f, f)];
  const det = ee * ff - ef * ef;
  if (det < 1e-12) return [0, 0];
  const [a, b] = [(ff * e[axis]! - ef * f[axis]!) / det, (ee * f[axis]! - ef * e[axis]!) / det]; // the axis' own direction, dropped onto the plane, in e and f
  return [0, 1].map((k) => a * (U[1]![k]! - U[0]![k]!) + b * (U[2]![k]! - U[0]![k]!)) as [number, number];
}
