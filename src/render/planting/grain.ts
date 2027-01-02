/**
 * What grows without leaves is painted by its matter and not by the stroke (2027-01-01; docs/FLORA.md, "Planting a realm"): rings of growth, pores, folds, pleats, the stains and cracks on them. Each texel of a
 * cell is asked what it is; these are what it is asked with. Beside brush.ts, which has the pens. Pure: no Three.js.
 */

import { hash2 } from '../../core/rng';
import type { Brush, RGB } from './brush';

export const eased = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
export const ramp = (from: number, to: number, v: number): number => eased((v - from) / (to - from));

/** Clouds of `size` texels, 0..1. */
export function cloud(x: number, y: number, size: number, salt: number): number {
  const [fx, fy] = [x / size, y / size];
  const [i, j] = [Math.floor(fx), Math.floor(fy)];
  const [u, v] = [eased(fx - i), eased(fy - j)];
  const [a, b, c, d] = [hash2(i, j, salt), hash2(i + 1, j, salt), hash2(i, j + 1, salt), hash2(i + 1, j + 1, salt)];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** The same, with finer ones in them. */
export const clouds = (x: number, y: number, size: number, salt: number): number => 0.55 * cloud(x, y, size, salt) + 0.3 * cloud(x, y, size * 0.47, salt + 1) + 0.15 * cloud(x, y, size * 0.21, salt + 2);

/** Cells of `size` texels: how far to the nearest's middle and to the next nearest's (in cells), and which it is (0..1). Written over by each asking. */
export const cellAt = { near: 0, next: 0, own: 0, way: 0 };
export function cells(x: number, y: number, size: number, salt: number, wild = 0.8): typeof cellAt {
  const [fx, fy] = [x / size, y / size];
  const [i, j] = [Math.floor(fx), Math.floor(fy)];
  [cellAt.near, cellAt.next] = [9, 9];
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const [h, k] = [hash2(i + a, j + b, salt), hash2(i + a, j + b, salt + 3)];
    const [dx, dy] = [i + a + 0.5 + (h - 0.5) * wild - fx, j + b + 0.5 + (k - 0.5) * wild - fy];
    const d = Math.hypot(dx, dy);
    if (d < cellAt.near) {
      cellAt.next = cellAt.near;
      cellAt.near = d;
      cellAt.own = (h * 7.13 + k * 3.7) % 1;
      cellAt.way = Math.atan2(-dx, -dy);
    } else if (d < cellAt.next) cellAt.next = d;
  }
  return cellAt;
}

/**
 * Paints a cell of the sheet texel by texel, or the round of it `r` texels about `at`: `of` says its colour and how much of it there is (0..1) at (x, y), from that middle or from the cell's left and its
 * foot; nothing where it gives null.
 */
export function painted(b: Brush, name: string, of: (x: number, y: number) => readonly [colour: RGB, cover: number] | null, at: readonly [number, number] = [0, 0], r = Infinity): void {
  const c = b.sheet.cells[name];
  if (!c) throw new Error(`no cell ${name}`);
  const [x0, x1, y0, y1] = [Math.max(0, Math.floor(at[0] - r)), Math.min(c.w, Math.ceil(at[0] + r)), Math.max(0, Math.floor(at[1] - r)), Math.min(c.h, Math.ceil(at[1] + r))];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const got = of(x + 0.5 - at[0], y + 0.5 - at[1]);
    if (got && got[1] > 0) b.over(c.x + x, c.y + y, got[0], Math.min(1, got[1]));
  }
}
