/**
 * What was composed (2027-01-02; data/works.ts; docs/FLORA_OUTER.md): a few things set down as one picture, by the roads first and then over the land, each with its front to whoever comes; every piece that
 * must be there has its room, and enough of the rest, or the whole of it is not. Pure.
 */

import type { XZ } from '../core/geom';
import type { Rng } from '../core/rng';
import type { Work } from '../data/works';
import { makeProp, type Prop } from './props';
import type { Rect } from './worldMap';

export interface WorkGround {
  readonly rect: Rect;
  readonly rng: Rng;
  readonly roads: readonly { readonly pts: readonly XZ[]; readonly width: number; readonly street: boolean }[];
  /** Whether something of `half` metres may be rooted here, `apart` from what else stands. */
  readonly fit: (x: number, z: number, half: number, apart: number) => boolean;
  readonly put: (p: Prop) => void;
}

/** Metres a piece keeps from what was built (groves.ts has the same). */
const BUILT = 1.6;

const range = ([lo, hi]: readonly [number, number], t: number): number => lo + (hi - lo) * t;

export function layWorks(works: readonly Work[], g: WorkGround): void {
  const { rect, rng, fit, put } = g;
  const km2 = ((rect.x1 - rect.x0) * (rect.z1 - rect.z0)) / 1e6;
  const middles: { readonly x: number; readonly z: number; readonly r: number }[] = [];
  /** Sets a work down about (x, z) with its front to `yaw`, if it has the room: every piece that must, and enough of the rest. */
  const compose = (w: Work, x: number, z: number, yaw: number): boolean => {
    if (middles.some((m) => Math.hypot(m.x - x, m.z - z) < Math.max(m.r, w.apart))) return false;
    const k = range(w.scale ?? [1, 1], rng());
    const s = w.mirrored !== false && rng() < 0.5 ? -1 : 1;
    const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
    const spots = w.pieces.map((p) => {
      const [px, pz] = [p.at[0] * k * s, p.at[1] * k];
      const at = { x: x + px * c + pz * n, z: z - px * n + pz * c };
      const half = Math.max(p.size[0], p.size[1]) * k;
      return { p, at, fits: fit(at.x, at.z, half, half + BUILT) };
    });
    spots.forEach((q, i) => { // (an arch stands on both its piers, or not at all: data/works.ts archAt)
      if (q.p.form === 'archfoot') q.fits = spots[i - 1]!.fits &&= q.fits;
    });
    const room = spots.filter((q) => q.fits);
    if (spots.some((q) => q.p.must && !q.fits) || room.length < w.pieces.length * (w.least ?? 0.7)) return false;
    for (const { p, at } of room) put({ ...makeProp(p.kind, at.x, at.z, rng, yaw + (p.turn ?? 0) * s, [p.size[0] * k, p.size[1] * k, p.size[2] * k]), form: s < 0 && p.form === 'arch' ? 'archfoot' : s < 0 && p.form === 'archfoot' ? 'arch' : p.form }); // (the pier that draws an arch is its left one, also in a glass)
    middles.push({ x, z, r: w.apart });
    return true;
  };
  for (const w of works) {
    if (!w.along) continue;
    for (const road of g.roads) {
      if (road.street) continue;
      const left = [w.along.every * rng(), w.along.every * rng()]; // (metres on to the next, to either side)
      for (let k = 1; k < road.pts.length; k++) {
        const [a, b] = [road.pts[k - 1]!, road.pts[k]!];
        const long = Math.hypot(b.x - a.x, b.z - a.z);
        for (const side of [0, 1]) {
          for (; left[side]! < long; left[side]! += 4) { // (where there is no room for it, it is asked again a few steps on)
            const t = left[side]! / long;
            const [ux, uz] = [((side ? 1 : -1) * (b.z - a.z)) / long, ((side ? -1 : 1) * (b.x - a.x)) / long];
            const off = road.width / 2 + range(w.along.off, rng());
            if (compose(w, a.x + (b.x - a.x) * t + ux * off, a.z + (b.z - a.z) * t + uz * off, Math.atan2(-ux, -uz) + (rng() - 0.5) * 0.7)) left[side]! += w.along.every * (0.8 + 0.4 * rng());
          }
          left[side]! -= long;
        }
      }
    }
  }
  for (const w of works) {
    let left = Math.round(w.per * km2);
    for (let tries = left * 40; tries > 0 && left > 0; tries--) {
      if (compose(w, rect.x0 + 10 + (rect.x1 - rect.x0 - 20) * rng(), rect.z0 + 10 + (rect.z1 - rect.z0 - 20) * rng(), rng() * Math.PI * 2)) left--;
    }
  }
}
