/**
 * A stretch of wall with holes in it: flat, z = 0, looking to +z, from x0 to x1 and y0 to y1 (or to a slanting head), cut round the outlines the openings give. Its
 * faces are small enough for the dark of a corner to lie in them, and no edge ends in the side of another, so it never gapes. Round a tower: `wind` it (mesh.ts).
 */

import { Parts, PLAIN, type Slot, type Tone, type V2, type V3 } from './mesh';

export interface WallOptions {
  x0: number;
  x1: number;
  y0?: number;
  y1: number | ((x: number) => number); // its head
  kinks?: readonly number[]; // where a slanting head turns
  holes?: readonly (readonly V2[])[]; // each an outline, (x, y), its last point joined to its first
  slot?: Slot;
  cell?: number; // metres to a face, about (1.2)
  back?: number; // draws its other face too, so far behind
  shade?: (p: V3, n: V3) => number;
  tone?: Tone;
  near?: readonly { x: number; y: number; r?: number }[]; // where its faces are to be small, for soot over a flame or a shadow in a nook
  from?: V2; // where its picture begins: give the metres already run along the room, and the courses go round it unbroken
}

export function wall(out: Parts, o: WallOptions): void {
  const y0 = o.y0 ?? 0;
  const head = typeof o.y1 === 'number' ? () => o.y1 as number : o.y1;
  const holes = o.holes ?? [];
  const cell = o.cell ?? 1.2;
  const EPS = 1e-5;
  // Where the wall is cut upright: at every corner of a hole, and between them no farther apart than a cell.
  const marks = [o.x0, o.x1, ...(o.kinks ?? []), ...holes.flat().map((p) => p[0])].filter((x) => x >= o.x0 - EPS && x <= o.x1 + EPS).sort((a, b) => a - b);
  const xs: number[] = [];
  for (const x of marks) {
    const last = xs[xs.length - 1];
    if (last !== undefined && x - last < EPS) continue;
    if (last !== undefined) {
      xs.push(...cuts1(last, x, cell, (o.near ?? []).map((p) => [p.x, p.r ?? 0.8])));
    }
    xs.push(x);
  }
  // What each band between two cuts keeps: from a lower line to an upper, given at its two sides.
  type Line = readonly [left: number, right: number];
  const bands: [Line, Line][][] = [];
  const on: number[][] = xs.map(() => []); // the heights used at each cut
  for (let i = 0; i + 1 < xs.length; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    const top: Line = [head(a), head(b)];
    const gaps: [Line, Line][] = [];
    for (const h of holes) {
      const cross: Line[] = [];
      for (let k = 0; k < h.length; k++) {
        const [p, q] = [h[k], h[(k + 1) % h.length]];
        const [l, r] = p[0] < q[0] ? [p, q] : [q, p];
        if (r[0] - l[0] < EPS || l[0] > a + EPS || r[0] < b - EPS) continue;
        const y = (x: number): number => l[1] + ((r[1] - l[1]) * (x - l[0])) / (r[0] - l[0]);
        cross.push([y(a), y(b)]);
      }
      cross.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
      for (let k = 0; k + 1 < cross.length; k += 2) gaps.push([cross[k], cross[k + 1]]);
    }
    gaps.sort((p, q) => p[0][0] + p[0][1] - q[0][0] - q[0][1]);
    const keep: [Line, Line][] = [];
    let from: Line = [y0, y0];
    const most = (p: Line, q: Line): Line => [Math.max(p[0], q[0]), Math.max(p[1], q[1])];
    const least = (p: Line, q: Line): Line => [Math.min(p[0], q[0]), Math.min(p[1], q[1])];
    for (const [lo, hi] of gaps) {
      const end = least(lo, top);
      if (end[0] - from[0] > EPS || end[1] - from[1] > EPS) keep.push([from, most(end, from)]);
      from = most(from, hi);
    }
    if (top[0] - from[0] > EPS || top[1] - from[1] > EPS) keep.push([from, most(top, from)]);
    bands.push(keep);
    for (const [lo, hi] of keep) {
      on[i].push(lo[0], hi[0]);
      on[i + 1].push(lo[1], hi[1]);
    }
  }
  const rows: number[] = [];
  const tallest = Math.max(...xs.map(head));
  rows.push(...cuts1(y0, tallest, cell, (o.near ?? []).map((p) => [p.y + (p.r ?? 0.8), (p.r ?? 0.8) * 1.6])));
  const cuts = on.map((list, i) => {
    const own = [...new Set(list.map((y) => Math.round(y * 1e5) / 1e5))].sort((a, b) => a - b);
    const all = [...own];
    for (const y of rows) if (y < head(xs[i]) - 0.02 && own.every((q) => Math.abs(q - y) > (o.near ? 0.05 : cell * 0.22))) all.push(y);
    return all.sort((a, b) => a - b);
  });
  const sheet = out.sheet(o.slot ?? 'wall');
  const tone = o.tone ?? PLAIN;
  const [u0, v0] = o.from ?? [0, 0];
  for (const z of o.back === undefined ? [0] : [0, -o.back]) {
    const nz = z === 0 && o.back !== 0 ? 1 : -1;
    const face: V3 = [0, 0, nz];
    const ids = new Map<string, number>();
    const at = (i: number, y: number): number => {
      const key = `${i}:${Math.round(y * 1e4)}`;
      let id = ids.get(key);
      if (id === undefined) {
        const p: V3 = [xs[i], y, z];
        ids.set(key, (id = sheet.corner(p, face, xs[i] - o.x0 + u0, y + v0, tone, o.shade?.(p, face) ?? 1)));
      }
      return id;
    };
    bands.forEach((keep, i) => {
      for (const [lo, hi] of keep) {
        const pick = (side: 0 | 1): number[] => cuts[i + side].filter((y) => y > lo[side] - 2e-5 && y < hi[side] + 2e-5);
        const [l, r] = [pick(0), pick(1)];
        let [p, q] = [0, 0];
        while (p + 1 < l.length || q + 1 < r.length) { // up the two sides like a ladder, the nearer rung first
          const share = (list: readonly number[], k: number): number => (k + 1 < list.length ? (list[k + 1] - list[0]) / Math.max(1e-6, list[list.length - 1] - list[0]) : 9);
          if (share(l, p) <= share(r, q)) {
            sheet.tri(at(i, l[p]), at(i + 1, r[q]), at(i, l[p + 1]));
            p++;
          } else {
            sheet.tri(at(i, l[p]), at(i + 1, r[q]), at(i + 1, r[q + 1]));
            q++;
          }
        }
      }
    });
  }
}

/** What lies between a and b cut in lengths of about `cell`, and of a third of a metre where it comes near one of the places given. */
function cuts1(a: number, b: number, cell: number, near: readonly (readonly [at: number, r: number])[]): number[] {
  const out: number[] = [];
  const n = Math.max(1, Math.round((b - a) / cell));
  for (let k = 0; k < n; k++) {
    const [p, q] = [a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n];
    if (k) out.push(p);
    if (!near.some(([x, r]) => q > x - r && p < x + r)) continue;
    const m = Math.ceil((q - p) / 0.34);
    for (let j = 1; j < m; j++) out.push(p + ((q - p) * j) / m);
  }
  return out;
}
