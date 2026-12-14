/**
 * Courses laid by hand (2026-12-14, asked: the dungeons' floors and walls were "repetitive", a checkerboard of even tiles, and wanted
 * "irregularity and natural imperfections"): a tiling texture cut into rows of unequal height, each row into pieces of unequal length
 * at its own offset, so no joint runs on from one row into the next and no two pieces are the same size; the lines wander a little, as
 * a mason's do. Pure texels: what a piece is (its row, its place, a draw of its own) and how far a texel lies from its joints.
 */

import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';

/** Boundaries of `n` parts of [0, 1), each within `jitter` of an even share: 0 first, 1 last. */
export function splits(n: number, jitter: number, seed: number, salt: number): number[] {
  const w = Array.from({ length: n }, (_, i) => 1 + jitter * (2 * hash2(i, salt, seed) - 1));
  const sum = w.reduce((a, b) => a + b, 0);
  const out = [0];
  for (const x of w) out.push(out[out.length - 1]! + x / sum);
  out[n] = 1;
  return out;
}

const find = (b: readonly number[], t: number): number => {
  let i = 0;
  while (i < b.length - 2 && t >= b[i + 1]!) i++;
  return i;
};

export interface Laid {
  row: number;
  col: number; // within its row
  id: number; // a draw of its own, 0..1
  edge: number; // texels to its nearest joint
  fx: number; // 0..1 across it
  fy: number; // 0..1 up it
  w: number; // its width and height, in texels
  h: number;
}

/**
 * The piece under (u, v) of a texture `size` texels square cut into `rows` rows (heights within `rowJitter` of even) of `min`..`max`
 * pieces each (lengths within `jitter`), every row set off by its own draw; the joints wander by `wander` texels.
 */
export function laid(u: number, v: number, seed: number, o: { rows: number; min: number; max: number; rowJitter: number; jitter: number; wander: number; size: number }): Laid {
  const s = o.size;
  const wu = u + ((fbm(u * 6, v * 6, seed + 50, 2, 6) - 0.5) * 2 * o.wander) / s;
  const wv = v + ((fbm(u * 6 + 3.1, v * 6, seed + 61, 2, 6) - 0.5) * 2 * o.wander) / s;
  const y = ((wv % 1) + 1) % 1;
  const rb = splits(o.rows, o.rowJitter, seed, 7);
  const row = find(rb, y);
  const n = o.min + Math.floor(hash2(row, 3, seed) * (o.max - o.min + 1));
  const shift = hash2(row, 5, seed);
  const x = (((wu + shift) % 1) + 1) % 1;
  const cb = splits(n, o.jitter, seed + row * 17, 11);
  const col = find(cb, x);
  const [x0, x1, y0, y1] = [cb[col]!, cb[col + 1]!, rb[row]!, rb[row + 1]!];
  const edge = Math.min(x - x0, x1 - x, y - y0, y1 - y) * s;
  return { row, col, id: hash2(row * 31 + col, 9, seed), edge, fx: (x - x0) / (x1 - x0), fy: (y - y0) / (y1 - y0), w: (x1 - x0) * s, h: (y1 - y0) * s };
}

/** A crack across a piece: a line through it at its own angle, broken where `gate` is low. `px` is how wide, in texels. */
export function crackAcross(p: Laid, u: number, v: number, seed: number, px = 0.7): boolean {
  const a = p.id * Math.PI * 2;
  const [cx, cy] = [0.3 + 0.4 * hash2(p.row, p.col, seed + 3), 0.3 + 0.4 * hash2(p.col, p.row, seed + 4)];
  const wob = (fbm(u * 40, v * 40, seed + 9, 2, 40) - 0.5) * 0.18;
  const d = Math.abs((p.fx - cx) * Math.sin(a) - (p.fy - cy) * Math.cos(a) + wob) * Math.min(p.w, p.h);
  return d < px;
}
