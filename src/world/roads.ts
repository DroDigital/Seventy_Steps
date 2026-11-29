/**
 * Roads (spec §3D): each region's network joins its Elder Signs, legacy dungeons, gates, towns and
 * the middles of the borders it shares with its neighbours (the same point on both sides, so roads
 * run on across), as a minimum spanning tree of gently wandering polylines. Lairs and the lesser
 * dungeons lie off the roads: they are found by exploring. Towns add their streets: those of their
 * plan (data/townPlans.ts), or short ones radiating from the centre where a town has none.
 * Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { createRng, type Rng } from '../core/rng';
import { REGIONS, type RegionDef } from '../data/regions';
import { regionRect } from './worldMap';

export interface Road {
  pts: XZ[];
  width: number;
  street: boolean; // a town street (lined with houses and lamps)
  name?: string; // a street of a town's plan, as the tale names it (2026-11-28)
}

/** A town as the roads know it: its place and reach, and the streets of its plan (lines in metres from its centre), if it has one. */
export interface RoadTown extends XZ {
  radius: number;
  streets?: readonly { name: string; pts: readonly (readonly [number, number])[] }[];
}

const STREET_STEP = 6; // metres between a planned street's points: a house lot is found every second one

/** A planned street as a road: its line from the town's centre, cut into short pieces so houses, lamps and the ground's cobbles follow it. */
function plannedStreet(t: XZ, st: NonNullable<RoadTown['streets']>[number], width: number): Road {
  const pts: XZ[] = [];
  for (let i = 1; i < st.pts.length; i++) {
    const [a, b] = [st.pts[i - 1]!, st.pts[i]!];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / STREET_STEP));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push({ x: t.x + a[0] + ((b[0] - a[0]) * k) / n, z: t.z + a[1] + ((b[1] - a[1]) * k) / n });
  }
  return { pts, width, street: true, name: st.name };
}

/** Points where this region's roads meet its neighbours': the middle of each shared border, pulled a little inside. */
export function borderPoints(region: RegionDef): XZ[] {
  const a = regionRect(region);
  const out: XZ[] = [];
  for (const other of REGIONS) {
    if (other === region) continue;
    const b = regionRect(other);
    const [z0, z1] = [Math.max(a.z0, b.z0), Math.min(a.z1, b.z1)];
    const [x0, x1] = [Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)];
    if (z1 > z0 && (a.x1 === b.x0 || a.x0 === b.x1)) out.push({ x: a.x1 === b.x0 ? a.x1 - 2 : a.x0 + 2, z: (z0 + z1) / 2 });
    if (x1 > x0 && (a.z1 === b.z0 || a.z0 === b.z1)) out.push({ x: (x0 + x1) / 2, z: a.z1 === b.z0 ? a.z1 - 2 : a.z0 + 2 });
  }
  return out;
}

/**
 * The edges of a minimum spanning tree over `pts` (Prim's), as index pairs. Points of one `group` are joined already (a town's street
 * ends, which its streets join: 2026-11-28), so no edge is laid between them and the tree reaches the group by whichever of them is nearest.
 */
export function spanningTree(pts: readonly XZ[], group?: readonly number[]): [number, number][] {
  if (pts.length < 2) return [];
  const inTree = new Set<number>();
  const take = (i: number): void => {
    inTree.add(i);
    if (group) for (let j = 0; j < pts.length; j++) if (group[j] === group[i]) inTree.add(j);
  };
  take(0);
  const edges: [number, number][] = [];
  while (inTree.size < pts.length) {
    let best: [number, number, number] = [Infinity, -1, -1];
    for (const i of inTree) {
      for (let j = 0; j < pts.length; j++) {
        if (inTree.has(j)) continue;
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z);
        if (d < best[0]) best = [d, i, j];
      }
    }
    edges.push([best[1], best[2]]);
    take(best[2]);
  }
  return edges;
}

/** A wandering line from a to b: points every ~10 m, pushed sideways by smooth seeded waves that vanish at both ends. */
export function wander(a: XZ, b: XZ, rng: Rng, sway = 0.08): XZ[] {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(len / 10));
  const [nx, nz] = [-(b.z - a.z) / (len || 1), (b.x - a.x) / (len || 1)];
  const amp = Math.min(16, len * sway);
  const [p1, p2] = [rng() * 6.28, rng() * 6.28];
  const pts: XZ[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const off = amp * Math.sin(Math.PI * t) * (0.7 * Math.sin(t * 5.1 + p1) + 0.3 * Math.sin(t * 11.3 + p2));
    pts.push({ x: a.x + (b.x - a.x) * t + nx * off, z: a.z + (b.z - a.z) * t + nz * off });
  }
  return pts;
}

/** The ends of a planned town's streets, in the world: where the country's roads come into it. */
export const streetEnds = (t: RoadTown): XZ[] => (t.streets ?? []).flatMap((st) => [st.pts[0]!, st.pts[st.pts.length - 1]!].map(([x, z]) => ({ x: t.x + x, z: t.z + z })));

/** The point of a planned town's streets nearest (x, z), and how far it is; null for a town with no plan. */
export function nearestOnStreets(t: RoadTown, x: number, z: number): { at: XZ; d: number } | null {
  let best: { at: XZ; d: number } | null = null;
  for (const st of t.streets ?? []) for (let i = 1; i < st.pts.length; i++) {
    const [a, b] = [{ x: t.x + st.pts[i - 1]![0], z: t.z + st.pts[i - 1]![1] }, { x: t.x + st.pts[i]![0], z: t.z + st.pts[i]![1] }];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    const at = { x: a.x + dx * k, z: a.z + dz * k };
    const d = Math.hypot(x - at.x, z - at.z);
    if (!best || d < best.d) best = { at, d };
  }
  return best;
}

/** The region's roads between `stops` (those of one `group` are joined already), plus each town's streets. */
export function planRoads(stops: readonly XZ[], towns: readonly RoadTown[], width: number, seed: number, group?: readonly number[]): Road[] {
  const rng = createRng(seed);
  const roads: Road[] = spanningTree(stops, group).map(([i, j]) => ({ pts: wander(stops[i], stops[j], rng), width, street: false }));
  for (const t of towns) {
    if (t.streets) { // a town with a plan: its streets as written (2026-11-28)
      roads.push(...t.streets.map((st) => plannedStreet(t, st, width)));
      continue;
    }
    const streets = 3 + Math.floor(rng() * 3);
    const turn = rng() * Math.PI * 2;
    for (let k = 0; k < streets; k++) {
      const a = turn + (k / streets) * Math.PI * 2 + (rng() - 0.5) * 0.5;
      const len = t.radius * (0.75 + 0.2 * rng());
      const end = { x: t.x + Math.sin(a) * len, z: t.z + Math.cos(a) * len };
      roads.push({ pts: wander({ x: t.x, z: t.z }, end, rng, 0.04), width, street: true });
    }
  }
  return roads;
}

/** Distance from (x, z) to the segment a–b. */
export function segmentDistance(x: number, z: number, a: XZ, b: XZ): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
}
