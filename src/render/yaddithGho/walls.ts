/**
 * The crypt's walls (2026-12-22; data/yaddithGho.ts): prisms of basalt laid crosswise as at Nan Madol, a course along the wall and a course
 * through it, whose ends stand out of its face; the courses of two walls cross at their corner. Broken open at the top, higher at the
 * corners and at the far end, where what is left of the fortress stands in an outline that is wrong. Its piers are the same prisms cribbed,
 * and its pillars are the mountain's own columns, left standing. All of it inside what the walls, piers and pillars take up already, but
 * for the prisms' ends (`WALL.proud`). Render only.
 */

import type { Rng } from '../../core/rng';
import type { V3 } from '../../core/geom';
import type { Vec3 } from '../../data/tuning';
import { blend, prism, times, toneOf, v, type Stonework } from './mason';

export const WALL = {
  thick: 1, // its faces, from the hall's middle: `half - 0.5` and a metre on
  along: { r: 0.36, rise: 0.61, long: [3.2, 6.2] }, // a course of prisms laid along the wall
  through: { r: 0.31, rise: 0.52, every: [0.66, 0.9] }, // and one through it
  proud: 0.13, // how far a prism's end may stand out of the wall's face
  foot: -0.3,
  least: 4.3, // it is broken no lower than this: what is behind it is not to be walked to
} as const;

export type Side = 'far' | 'left' | 'right' | 'door'; // +z, +x, -x, -z: as one stands at the door looking in
export const WALL_SIDES: readonly Side[] = ['far', 'left', 'right', 'door'];

/** How high each wall stands along its length: from its left end as one faces it from within. */
const OUTLINE: Record<Side, readonly (readonly [u: number, y: number])[]> = {
  far: [[-24.5, 9.8], [-20.5, 8.3], [-17.4, 8.0], [-16.8, 11.2], [-11, 12.6], [-9.2, 12.1], [-8.4, 7.8], [-3, 6.2], [1, 6.9], [4.6, 7.4], [5.2, 9.9], [9.8, 10.8], [10.6, 14.2], [14.6, 13.4], [15.2, 8.6], [20, 7.9], [24.5, 10.6]],
  left: [[-24.5, 10.6], [-21, 9.0], [-17, 6.4], [-11, 5.2], [-6, 4.6], [0, 6.1], [4, 7.6], [7.4, 6.6], [12, 4.8], [18, 5.6], [21, 7.0], [24.5, 8.4]],
  right: [[-24.5, 8.0], [-20, 6.8], [-15, 4.7], [-10, 5.6], [-4, 7.9], [0, 7.2], [5, 5.0], [10, 4.5], [15, 6.4], [20, 8.4], [24.5, 9.8]],
  door: [[-24.5, 8.4], [-20, 6.6], [-12, 6.9], [-5, 7.6], [0, 8.2], [5, 7.4], [12, 6.7], [20, 7.1], [24.5, 8.0]],
};

/** A wall's own frame: `u` along it, `d` metres out from the hall's middle. */
export const frameOf = (side: Side, mid: V3) => {
  const [ux, uz, nx, nz] = side === 'far' ? [-1, 0, 0, 1] : side === 'door' ? [1, 0, 0, -1] : side === 'left' ? [0, 1, 1, 0] : [0, -1, -1, 0];
  return { at: (u: number, d: number, y: number): V3 => v(mid.x + ux * u + nx * d, mid.y + y, mid.z + uz * u + nz * d), u: v(ux, 0, uz), n: v(nx, 0, nz) };
};

/** How high the wall stands at `u`. */
export function heightAt(side: Side, u: number): number {
  const line = OUTLINE[side];
  const i = Math.max(1, line.findIndex((p) => p[0] >= u));
  const [a, b] = [line[i - 1], line[i]];
  return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0])));
}

interface Gap {
  u0: number;
  u1: number;
  top: number;
}

/** The prisms of one wall, a few courses at a time. `half`: from the middle to the wall's own middle line. `gaps`: doorways. */
export function* layWall(w: Stonework, side: Side, half: number, mid: V3, gaps: readonly Gap[], rng: Rng): Generator<void, void> {
  const f = frameOf(side, mid);
  const inner = half - WALL.thick / 2;
  const end = half + WALL.thick / 2;
  const first = side === 'far' || side === 'door' ? 0 : 1; // the courses of two walls that meet lie one over the other
  const open = (u: number, y: number): boolean => gaps.some((g) => u > g.u0 && u < g.u1 && y < g.top);
  let y = WALL.foot as number;
  for (let k = 0; y < 15; k++) {
    const lengthwise = (k + first) % 2 === 0;
    const c = lengthwise ? WALL.along : WALL.through;
    const mean = y + c.rise / 2;
    const stands = (u: number): boolean => mean < Math.max(WALL.least, heightAt(side, u) + (rng() - 0.5) * 0.55) && !open(u, mean);
    if (lengthwise) {
      for (const [d, seen] of [[inner + WALL.along.r * 0.92, true], [end - WALL.along.r * 0.92, false]] as const) { // (what is outside it is the outer face of every course)
        for (let u = -end; u < end - 0.4;) {
          const long = Math.min(end - u, WALL.along.long[0] + rng() * (WALL.along.long[1] - WALL.along.long[0]));
          let [a, b] = [u + 0.015, u + long - 0.015];
          u += long;
          for (const g of gaps) if (mean < g.top) { // cut short at a doorway
            if (a < g.u1 && b > g.u0) {
              if (g.u0 - a > b - g.u1) b = Math.min(b, g.u0);
              else a = Math.max(a, g.u1);
            }
          }
          if (b - a < 0.5 || !stands((a + b) / 2)) continue;
          const sag = (rng() - 0.5) * 0.05;
          prism(w, f.at(a, d + (rng() - 0.5) * 0.05, mean + sag), f.at(b, d + (rng() - 0.5) * 0.05, mean - sag), WALL.along.r * (0.95 + 0.1 * rng()), rng, toneOf(rng), { bend: seen ? 0.035 : 0, taper: 0.9 + 0.18 * rng(), shade: seen ? 1 : 0.85 });
        }
      }
    } else {
      for (let u = -end + 0.3; u < end - 0.2;) {
        if (stands(u)) {
          const out = rng() ** 2 * WALL.proud;
          prism(w, f.at(u + (rng() - 0.5) * 0.06, inner - out, mean), f.at(u + (rng() - 0.5) * 0.06, inner + 0.42, mean), WALL.through.r * (0.9 + 0.14 * rng()), rng, toneOf(rng), { slant: 0.03, ends: [true, false] }); // (its far end is inside the wall)
        }
        u += WALL.through.every[0] + rng() * (WALL.through.every[1] - WALL.through.every[0]);
      }
    }
    y += c.rise;
    if (k % 5 === 4) yield;
  }
  const core: Vec3 = [0.12, 0.11, 0.11];
  for (let u = -end; u < end - 0.01; u += 1) { // what is seen between the prisms' ends: the dark in the wall
    const top = Math.max(WALL.least, Math.min(heightAt(side, u), heightAt(side, u + 1))) - 0.7;
    const g = gaps.find((q) => u + 1 > q.u0 && u < q.u1);
    const low = g ? g.top + 0.1 : WALL.foot;
    if (top <= low) continue;
    for (const d of [half - 0.12, half + 0.12]) {
      const quad = [f.at(u, d, low), f.at(u + 1, d, low), f.at(u + 1, d, top), f.at(u, d, top)];
      w.face(facing(quad, d < half ? times3(f.n, -1) : f.n), core);
    }
  }
}

const times3 = (a: V3, k: number): V3 => v(a.x * k, a.y * k, a.z * k);

/** The four corners the way round that faces `n`. */
export function facing(q: V3[], n: V3): V3[] {
  const [a, b, c] = q;
  const [ux, uy, uz, wx, wy, wz] = [b.x - a.x, b.y - a.y, b.z - a.z, c.x - a.x, c.y - a.y, c.z - a.z];
  const dot = (uy * wz - uz * wy) * n.x + (uz * wx - ux * wz) * n.y + (ux * wy - uy * wx) * n.z;
  return dot >= 0 ? q : [...q].reverse();
}

/** A pier: prisms cribbed two and two, about `(x, z)`, no wider than `wide`. */
export function layPier(w: Stonework, x: number, y: number, z: number, wide: number, tall: number, rng: Rng): void {
  const r = 0.27;
  const reach = wide / 2;
  const set = reach - r * 0.98;
  let at = WALL.foot as number;
  for (let k = 0; at < tall; k++) {
    const h = y + at + r * 0.87;
    for (const side of [-1, 1]) {
      if (at > tall - 1.2 && rng() < 0.3) continue;
      const [o0, o1] = [reach + 0.02 + rng() * 0.07, reach + 0.02 + rng() * 0.07];
      const s = side * set;
      const [a, b] = k % 2 ? [v(x - o0, h, z + s), v(x + o1, h, z + s)] : [v(x + s, h, z - o0), v(x + s, h, z + o1)];
      prism(w, a, b, r * (0.94 + 0.12 * rng()), rng, toneOf(rng), { slant: 0.05 });
    }
    at += r * 1.72;
  }
  const c = reach - 0.3;
  const [lo, hi] = [y + WALL.foot, y + tall - 0.7];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // the dark inside it
    const quad = [v(x + dx * c + dz * c, lo, z + dz * c + dx * c), v(x + dx * c - dz * c, lo, z + dz * c - dx * c), v(x + dx * c - dz * c, hi, z + dz * c - dx * c), v(x + dx * c + dz * c, hi, z + dz * c + dx * c)];
    w.face(facing(quad, v(dx, 0, dz)), [0.1, 0.09, 0.09]);
  }
}

/** A pillar: a bundle of the mountain's own columns, broken off at their own heights, within `radius`. */
export function layColumns(w: Stonework, x: number, y: number, z: number, radius: number, tall: number, rng: Rng): void {
  const r = radius * 0.4;
  const turn = rng() * Math.PI;
  const places = [[0, 0], ...Array.from({ length: 6 }, (_, k) => [Math.sin(turn + (k * Math.PI) / 3) * r * 1.62, Math.cos(turn + (k * Math.PI) / 3) * r * 1.62])];
  places.forEach(([dx, dz], k) => {
    const top = tall * (k ? 0.52 + 0.5 * rng() : 1.02 + 0.12 * rng());
    const tone = blend(toneOf(rng), [0.8, 0.76, 0.72], 0.2);
    prism(w, v(x + dx, y - 0.3, z + dz), v(x + dx * (1 + 0.04 * rng()), y + top, z + dz * (1 + 0.04 * rng())), r, rng, times(tone, 1), { ends: [false, true], slant: 0.12, bend: 0.03, taper: 0.93 });
  });
}

/** What has come down off a wall lies at its foot, before a picture `wide` metres broad at `u`: broken ends of prisms, flat enough to walk over. */
export function prismPile(w: Stonework, f: ReturnType<typeof frameOf>, u: number, inner: number, wide: number, rng: Rng): void {
  const n = 2 + Math.floor(rng() * 3);
  for (let k = 0; k < n; k++) {
    const at = u + (rng() - 0.5) * wide * 1.15;
    const [long, r] = [0.35 + rng() * 0.8, 0.12 + rng() * 0.09];
    const turn = (rng() - 0.5) * 2.4;
    const d = inner - 0.3 - rng() * 0.35;
    const [a, b] = [f.at(at - Math.cos(turn) * long * 0.5, d - Math.abs(Math.sin(turn)) * long * 0.25, r * 0.55), f.at(at + Math.cos(turn) * long * 0.5, d + Math.sin(turn) * long * 0.25, r * 0.6 + rng() * 0.05)];
    prism(w, a, b, r, rng, toneOf(rng), { slant: 0.08 });
  }
}
