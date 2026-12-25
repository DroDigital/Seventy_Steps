/**
 * Stones that fit one another: the plane shared out among sites, each edge drawn back by half the joint between the two (a joint may be as
 * wide as it likes, and each its own). Pure.
 */

export type XZ = readonly [x: number, z: number];

/** A cell: its corners in order, and across the edge from each corner to the next, whose it is (-1: the bound). */
export interface Cell {
  poly: XZ[];
  of: number[];
}

/** The part of `c` on the near side of the line through `mx, mz` whose normal is `nx, nz` (what lies along the normal is cut away); the new edge is `by`'s. */
export function cut(c: Cell, mx: number, mz: number, nx: number, nz: number, by: number): Cell {
  const out: Cell = { poly: [], of: [] };
  const n = c.poly.length;
  const side = c.poly.map(([x, z]) => (x - mx) * nx + (z - mz) * nz);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [a, b] = [side[i], side[j]];
    if (a <= 0) {
      out.poly.push(c.poly[i]);
      out.of.push(c.of[i]);
    }
    if (a <= 0 === b <= 0) continue;
    const t = a / (a - b);
    const p: XZ = [c.poly[i][0] + (c.poly[j][0] - c.poly[i][0]) * t, c.poly[i][1] + (c.poly[j][1] - c.poly[i][1]) * t];
    out.poly.push(p);
    out.of.push(a <= 0 ? by : c.of[i]); // leaving: the cut's own edge begins here; coming back: the old edge goes on
  }
  return out;
}

/** The cell of site `i` within `bound`, its edge toward each other site drawn back by half of `joint(i, j)`. */
export function cellOf(i: number, sites: readonly XZ[], bound: readonly XZ[], reach: number, joint: (i: number, j: number) => number): Cell {
  const [x, z] = sites[i];
  let c: Cell = { poly: [...bound], of: bound.map(() => -1) };
  for (let j = 0; j < sites.length && c.poly.length > 2; j++) {
    if (j === i) continue;
    const [dx, dz] = [sites[j][0] - x, sites[j][1] - z];
    const d = Math.hypot(dx, dz);
    if (d > reach || d < 1e-6) continue;
    const at = 0.5 - joint(i, j) / 2 / d;
    c = cut(c, x + dx * at, z + dz * at, dx / d, dz / d, j);
  }
  return c;
}

/** The middle of a polygon by its corners. */
export const middle = (poly: readonly XZ[]): XZ => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
