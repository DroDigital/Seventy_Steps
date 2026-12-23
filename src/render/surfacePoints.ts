/**
 * A geometry's faces walked over (2026-12-22, for roomLedger.ts: what stands where in a room; torchWay.ts: whether a torch would hang through
 * something). A point at least every `step` metres of each triangle; one smaller than that is one point.
 *
 * 2026-12-23: the points are lent by the block. Handed over one at a time, each of the twenty-five million the dungeons are read at was three
 * numbers made on the heap for the call, and the walk and what cleared up after it were a sixth of what building a dungeon took.
 */

import type * as THREE from 'three';

export type Box6 = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];

const points = new Float64Array(3 * 256); // (one for all: nothing walks within a walk)

/** Gives `take` the points of `g`, three numbers to each, `n` numbers at a time; it may say `true`: enough. `within`: only the triangles whose own box meets this one. */
export function eachPoint(g: THREE.BufferGeometry, step: number, take: (at: Float64Array, n: number) => boolean | void, within?: Box6): void {
  const p = g.getAttribute('position').array;
  const idx = g.index?.array;
  const count = Math.floor((idx ? idx.length : p.length / 3) / 3);
  let n = 0;
  for (let t = 0; t < count; t++) {
    let a = idx ? idx[t * 3]! * 3 : t * 9;
    let b = idx ? idx[t * 3 + 1]! * 3 : t * 9 + 3;
    let c = idx ? idx[t * 3 + 2]! * 3 : t * 9 + 6;
    if (within && !meets(p, a, b, c, within)) continue;
    const [ab, bc, ca] = [gap2(p, a, b), gap2(p, b, c), gap2(p, c, a)];
    if (Math.max(ab, bc, ca) < step * step) {
      points[n] = (p[a]! + p[b]! + p[c]!) / 3;
      points[n + 1] = (p[a + 1]! + p[b + 1]! + p[c + 1]!) / 3;
      points[n + 2] = (p[a + 2]! + p[b + 2]! + p[c + 2]!) / 3;
      n += 3;
      if (n === points.length) {
        if (take(points, n)) return;
        n = 0;
      }
      continue;
    }
    if (bc >= ab && bc >= ca) [a, b, c] = [b, c, a]; // its longest side first
    else if (ca >= ab && ca >= bc) [a, b, c] = [c, a, b];
    const len2 = Math.max(ab, bc, ca, 1e-12);
    const [ax, ay, az] = [p[a]!, p[a + 1]!, p[a + 2]!];
    const [bx, by, bz] = [p[b]! - ax, p[b + 1]! - ay, p[b + 2]! - az];
    const [cx, cy, cz] = [p[c]! - ax, p[c + 1]! - ay, p[c + 2]! - az];
    const foot = Math.min(1, Math.max(0, (cx * bx + cy * by + cz * bz) / len2)); // where along it the third corner stands
    const along = Math.max(1, Math.ceil(Math.sqrt(len2) / step));
    const [hx, hy, hz] = [cx - bx * foot, cy - by * foot, cz - bz * foot];
    const high = Math.sqrt(hx * hx + hy * hy + hz * hz);
    for (let i = 0; i <= along; i++) {
      const k = i / along;
      const h = k <= foot ? (foot > 0 ? k / foot : 1) : foot < 1 ? (1 - k) / (1 - foot) : 1;
      const across = Math.max(1, Math.ceil((high * h) / step));
      for (let j = 0; j <= across; j++) {
        const m = (h * j) / across;
        points[n] = ax + bx * k + hx * m;
        points[n + 1] = ay + by * k + hy * m;
        points[n + 2] = az + bz * k + hz * m;
        n += 3;
        if (n < points.length) continue;
        if (take(points, n)) return;
        n = 0;
      }
    }
  }
  if (n) take(points, n);
}

/** Whether the box about a triangle, whose corners begin at `a`, `b` and `c` of an array of points, meets another. */
const meets = (p: ArrayLike<number>, a: number, b: number, c: number, w: Box6): boolean =>
  (p[a]! < w[3] || p[b]! < w[3] || p[c]! < w[3]) && (p[a]! > w[0] || p[b]! > w[0] || p[c]! > w[0])
  && (p[a + 1]! < w[4] || p[b + 1]! < w[4] || p[c + 1]! < w[4]) && (p[a + 1]! > w[1] || p[b + 1]! > w[1] || p[c + 1]! > w[1])
  && (p[a + 2]! < w[5] || p[b + 2]! < w[5] || p[c + 2]! < w[5]) && (p[a + 2]! > w[2] || p[b + 2]! > w[2] || p[c + 2]! > w[2]);

/** The square of the way between two of its corners. */
const gap2 = (p: ArrayLike<number>, a: number, b: number): number => (p[a]! - p[b]!) ** 2 + (p[a + 1]! - p[b + 1]!) ** 2 + (p[a + 2]! - p[b + 2]!) ** 2;
