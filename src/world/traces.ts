/**
 * The ground plan of a town that lies under a realm's land (2027-01-02; data/plantings.ts `Traces`; docs/FLORA.md, "Planting a realm"): square blocks and the streets between them, all turned one way, the most
 * of their walls lost. What grows likes or shuns them by how far off it is (world/plantSheet.ts, the measure `trace`), and what stands in rows stands along them (world/groves.ts). Pure.
 */

import type { XZ } from '../core/geom';
import { hash2 } from '../core/rng';
import { valueNoise } from '../core/noise';
import type { Traces } from '../data/plantings';

/** Farther than any place asks of it. */
export const NO_TRACE = 99;
/** How much of a wall that is seen is missing here and there, and how far it is out of true (metres). */
const LOST = 0.34;
const CROOKED = 0.5;

/** The nearest wall to (x, z): how far off, the nearest point of it, and the bearing it runs on. Written over by each asking. */
export const wallAt = { away: NO_TRACE, x: 0, z: 0, along: 0 };
export function traceAt(t: Traces, x: number, z: number): typeof wallAt {
  const [s, c] = [Math.sin(t.turn), Math.cos(t.turn)];
  const warp = (valueNoise(x / 11, z / 11, 211) - 0.5) * CROOKED;
  const [u, v] = [x * s + z * c + warp, x * c - z * s - warp]; // (along its streets, and across them)
  const half = (t.block - t.street) / 2;
  wallAt.away = NO_TRACE;
  const [i0, j0] = [Math.floor(u / t.block), Math.floor(v / t.block)];
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
    const [pu, pv] = [u - (i + 0.5) * t.block, v - (j + 0.5) * t.block]; // (from the block's middle)
    if (Math.abs(pu) > half + 12 || Math.abs(pv) > half + 12) continue;
    for (let side = 0; side < 4; side++) {
      if (hash2(i * 4 + side, j, 223) >= t.shown) continue;
      const end = side & 1 ? half : -half;
      const [run, off] = side < 2 ? [pu, pv - end] : [pv, pu - end]; // (along the wall, and off it)
      const on = Math.min(half, Math.max(-half, run));
      const away = Math.hypot(run - on, off);
      if (away >= wallAt.away || valueNoise((i * 7 + side) * 3.1 + on / 5, j * 5.3, 227) < LOST) continue;
      const [qu, qv] = side < 2 ? [u - pu + on, v - pv + end] : [u - pu + end, v - pv + on];
      wallAt.away = away;
      wallAt.x = qu * s + qv * c;
      wallAt.z = qu * c - qv * s;
      wallAt.along = side < 2 ? t.turn : t.turn + Math.PI / 2;
    }
  }
  return wallAt;
}

/** A place and a bearing for a row: the nearest wall's, where one is within reach, or the ones given. */
export function rowBy(t: Traces | undefined, x: number, z: number, turn: number): { at: XZ; along: number } {
  const w = t ? traceAt(t, x, z) : null;
  return w && w.away < NO_TRACE ? { at: { x: w.x, z: w.z }, along: w.along } : { at: { x, z }, along: turn };
}
