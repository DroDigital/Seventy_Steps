/**
 * Bodies of stone (2026-12-22): a figure told as the limbs of a stick man run together (each a thick line, joined softly), and a skin
 * drawn round it a cell at a time (surface nets: one corner to a cell the skin passes through, drawn to where it passes). Pure.
 */

import type { V3 } from '../../core/geom';

/** How far outside a body a point is (negative within). */
export type Field = (x: number, y: number, z: number) => number;
export type At = readonly [x: number, y: number, z: number];

/** A limb from `a` to `b`, thinning from `r0` to `r1`. */
export const bone = (a: At, b: At, r0: number, r1 = r0): Field => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = dx * dx + dy * dy + dz * dz || 1;
  return (x, y, z) => {
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2));
    const [u, v, w] = [x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t];
    return Math.sqrt(u * u + v * v + w * w) - r0 - (r1 - r0) * t;
  };
};

/** An egg: its half breadths. */
export const egg = (c: At, r: At): Field => (x, y, z) => {
  const [u, v, w] = [(x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]];
  const k = Math.sqrt(u * u + v * v + w * w);
  return (k - 1) * Math.min(r[0], r[1], r[2]) * Math.min(1.6, Math.max(0.7, k));
};

/** Bodies run together over `soft` metres. */
export const joined = (soft: number, ...parts: Field[]): Field => (x, y, z) => {
  let d = 1e9;
  for (const p of parts) {
    const e = p(x, y, z);
    const h = Math.max(soft - Math.abs(d - e), 0) / soft;
    d = Math.min(d, e) - (h * h * soft) / 4;
  }
  return d;
};

export interface Skin {
  at: V3[];
  normal: V3[];
  /** How open each corner is to the air, 0 (in a fold) to 1. */
  open: number[];
  quads: (readonly [number, number, number, number])[];
}

const COARSE = 2; // cells: a body is felt for this far apart, and closer only by its skin
const STEEP = 2.3; // the most a field may change in a metre

/** The skin of a body within the box from `lo` to `hi`, in cells of `cell` metres; a layer at a time. */
export function* skinning(f: Field, lo: At, hi: At, cell: number): Generator<void, Skin> {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 1);
  const at = (i: number, j: number, k: number): number => i + n[0] * (j + n[1] * k);
  const d = new Float32Array(n[0] * n[1] * n[2]);
  const feel = (i: number, j: number, k: number): number => f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const off = (COARSE - 1) / 2;
  const clear = off * Math.sqrt(3) * cell * STEEP;
  for (let k = 0; k < n[2]; k += COARSE) {
    for (let j = 0; j < n[1]; j += COARSE) for (let i = 0; i < n[0]; i += COARSE) {
      const about = feel(i + off, j + off, k + off);
      const near = Math.abs(about) < clear;
      for (let c = k; c < Math.min(n[2], k + COARSE); c++) for (let b = j; b < Math.min(n[1], j + COARSE); b++) for (let a = i; a < Math.min(n[0], i + COARSE); a++) d[at(a, b, c)] = near ? feel(a, b, c) : about;
    }
    if (k % 8 === 0) yield;
  }
  const corner = new Int32Array(d.length).fill(-1);
  const out: Skin = { at: [], normal: [], open: [], quads: [] };
  const e = cell * 0.5;
  for (let k = 0; k + 1 < n[2]; k++) {
    if (k % 8 === 7) yield;
    for (let j = 0; j + 1 < n[1]; j++) for (let i = 0; i + 1 < n[0]; i++) corners(i, j, k);
  }
  function corners(i: number, j: number, k: number): void {
    let [x, y, z, c] = [0, 0, 0, 0];
    for (let a = 0; a < 8; a++) for (const step of [1, 2, 4]) { // every edge of the cell
      if (a & step) continue;
      const b = a | step;
      const p = d[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))];
      const q = d[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
      if (p < 0 === q < 0) continue;
      const t = p / (p - q);
      x += (a & 1) + (step === 1 ? t : 0);
      y += ((a >> 1) & 1) + (step === 2 ? t : 0);
      z += (a >> 2) + (step === 4 ? t : 0);
      c++;
    }
    if (!c) return;
    const v = { x: lo[0] + (i + x / c) * cell, y: lo[1] + (j + y / c) * cell, z: lo[2] + (k + z / c) * cell };
    const g = { x: f(v.x + e, v.y, v.z) - f(v.x - e, v.y, v.z), y: f(v.x, v.y + e, v.z) - f(v.x, v.y - e, v.z), z: f(v.x, v.y, v.z + e) - f(v.x, v.y, v.z - e) };
    const l = Math.sqrt(g.x * g.x + g.y * g.y + g.z * g.z) || 1;
    const nn = { x: g.x / l, y: g.y / l, z: g.z / l };
    corner[at(i, j, k)] = out.at.length;
    out.at.push(v);
    out.normal.push(nn);
    const far = cell * 2.4;
    out.open.push(Math.min(1, Math.max(0, f(v.x + nn.x * far, v.y + nn.y * far, v.z + nn.z * far) / far)));
  }
  for (let k = 1; k + 1 < n[2]; k++) for (let j = 1; j + 1 < n[1]; j++) for (let i = 1; i + 1 < n[0]; i++) { // a face across every edge of the grid the skin passes through
    const here = d[at(i, j, k)] < 0;
    const faces: [boolean, number, number, number, number][] = [
      [d[at(i + 1, j, k)] < 0, at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k)],
      [d[at(i, j + 1, k)] < 0, at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1)],
      [d[at(i, j, k + 1)] < 0, at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k)],
    ];
    for (const [there, a, b, c, e4] of faces) {
      if (here === there) continue;
      const q = [corner[a], corner[b], corner[c], corner[e4]] as const;
      if (q.some((v) => v < 0)) continue;
      out.quads.push(here ? q : [q[3], q[2], q[1], q[0]]);
    }
  }
  return out;
}
