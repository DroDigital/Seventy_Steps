/**
 * Where a row of the gardens' grazers stands (2027-01-01; docs/FAUNA_REALMS.md): Yuggoth is laid out in beds, each between two runnels of pitch (data/plantings/yuggoth.ts), and a row of them lies along the
 * edge of one, in the runnel, one behind the other and every one of them with the bed on the same side. The edge is the planting's own (world/planting.ts `bandAt`), so it is where one sees it. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { PLANTINGS, type Planting } from '../data/plantings';
import { bandAt } from './planting';
import { gladesJob } from './plantSheet';
import { surface } from './terrain';

/** A place of a row's line, a step from the one before it, and the way one lies there: along it, the bed at its left. */
export interface RowPoint extends XZ {
  yaw: number;
}

/** Metres between the places of a line; and how far off the edge of the bed, in the runnel, they lie. */
export const ROW_STEP = 0.1;
const OFF = 0.15;
const LOW = 11; // metres: what lies higher is planted as the heads of hills are, and has no beds

/** The realm's planting, if it is laid out in beds, and how far from the middle of a runnel its beds begin, as its bands have it. */
function bedsOf(region: string): { planting: Planting; edge: number } | null {
  const planting = PLANTINGS[region];
  const bed = planting?.places.find((p) => p.beds)?.beds![0];
  if (!planting || !bed) return null;
  return { planting, edge: bed.floor[0]!.share / bed.floor.reduce((sum, g) => sum + g.share, 0) };
}

/** The edge of a bed near (x, z): from any place of the land the nearest along its bands. */
function toEdge(planting: Planting, edge: number, from: XZ): RowPoint | null {
  const v = (x: number, z: number): number => bandAt(planting, x, z, surface(x, z));
  let { x, z } = from;
  const first = v(x, z);
  const runnel = 2 * Math.round(first / 2); // (a runnel's middle is where the bands come to an even number)
  const side = first >= runnel ? 1 : -1;
  for (let k = 0; k < 9; k++) {
    const e = 0.25;
    const [gx, gz] = [(v(x + e, z) - v(x - e, z)) / (2 * e), (v(x, z + e) - v(x, z - e)) / (2 * e)];
    const g = Math.hypot(gx, gz);
    if (g < 0.07 || g > 0.6) return null; // (a runnel too broad to have an edge one sees, or too narrow to lie in)
    const off = runnel + side * Math.max(0.02, edge - OFF * g) - v(x, z);
    if (Math.abs(off) < 0.004) return { x, z, yaw: Math.atan2(-side * (gz / g), side * (gx / g)) };
    const step = Math.max(-1.2, Math.min(1.2, off / g));
    [x, z] = [x + (gx / g) * step, z + (gz / g) * step];
  }
  return null;
}

/** The line of a row `long` metres from end to end, its middle near (x, z); none where no bed has its edge there, or `open` is not true of all of it. Half a metre of it at a time. */
export function* rowJob(region: string, x: number, z: number, long: number, open: (x: number, z: number) => boolean): Generator<void, RowPoint[] | null> {
  const beds = bedsOf(region);
  const mid = beds && toEdge(beds.planting, beds.edge, { x, z });
  if (!beds || !mid || Math.hypot(mid.x - x, mid.z - z) > 6) return null;
  const glades = yield* gladesJob(beds.planting, { x0: mid.x - long, z0: mid.z - long, x1: mid.x + long, z1: mid.z + long });
  const deep = (beds.planting.glades?.deep ?? 0) + 0.8;
  const ok = (p: RowPoint): boolean => surface(p.x, p.z) < LOW && open(p.x, p.z) && !glades.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + deep);
  if (!ok(mid)) return null;
  const out = [mid];
  for (const way of [1, -1]) {
    let at = mid;
    for (let k = 0; k < long / 2 / ROW_STEP; k++) {
      if (k % 5 === 0) yield;
      const next = toEdge(beds.planting, beds.edge, { x: at.x + Math.sin(at.yaw) * ROW_STEP * way, z: at.z + Math.cos(at.yaw) * ROW_STEP * way });
      if (!next || !ok(next) || Math.cos(next.yaw - at.yaw) < 0.9 || Math.hypot(next.x - at.x, next.z - at.z) > ROW_STEP * 1.8) return null;
      if (way > 0) out.push(next);
      else out.unshift(next);
      at = next;
    }
  }
  return out;
}

/** Where `s` metres along a line is, and the way it lies there. */
export function onRow(line: readonly RowPoint[], s: number): RowPoint {
  const at = Math.max(0, Math.min(line.length - 1.001, s / ROW_STEP));
  const [i, k] = [Math.floor(at), at % 1];
  const [a, b] = [line[i]!, line[i + 1]!];
  const turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + turn * k };
}
