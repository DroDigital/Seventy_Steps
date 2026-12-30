/**
 * Ground for a monument (world/monumentPlan.ts): the nearest place to the one its row names where a ring of `radius` metres can be
 * levelled without touching anything the realm already holds. Searched outward in rings, strictly first and then with narrower margins
 * (a crowded realm, as Providence is, has little room), but never on a road, a site's ground, a court, a feature or a thing built.
 * Reads the region's plan as it stands and the sites, so it holds whatever the land is laid as. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import type { PropKind, RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import { nearPath, type WayPlan } from './arenaWay';
import type { Feature } from './features';
import { landHeight } from './land';
import { worldLayout } from './placements';
import { reaches, type Prop } from './props';
import { segmentDistance, type Road } from './roads';
import { clearOf, padDistance } from './sitePads';
import { regionRect } from './worldMap';

/** What a region's plan holds where a monument looks for ground. */
export interface SiteWorld {
  roads: readonly Road[];
  features: readonly Feature[];
  ways: readonly WayPlan[];
  props: readonly Prop[];
}

/** The land's own scatter, which a monument's ground may take the place of; anything else (a house, a steeple, a court's piece) is built, and kept off. */
export const SOFT: ReadonlySet<PropKind> = new Set<PropKind>(['tree', 'pine', 'rock', 'bush', 'stump', 'log', 'monolith', 'pillar', 'grave', 'cross', 'ruin', 'wall', 'fence', 'obelisk']);

export const SITE = {
  step: 6,
  apart: 60, // metres between two monuments' grounds, at the least
  relief: [8, 14, 40], // metres the land may rise and fall under it: strictly, then with narrower margins, then at the last
  margin: [1, 0.5, 0.15], // ...and the share of every margin below that is kept
  features: 6, // metres kept from a feature's edge
  built: 12, // ...from anything built
  road: 2, // ...from a road's edge
  court: 40, // ...from an open arena's ring, beyond both radii
  way: 6, // ...from the court before an arena's gate
  pad: 8, // ...from a site's ground, beyond the slope about it (a tome's or a note's small ground: 4)
};

/** The nearest point of the region's roads to (x, z): how far its edge is, and where. */
export function roadNear(roads: readonly Road[], x: number, z: number): { d: number; x: number; z: number } | null {
  let best: { d: number; x: number; z: number } | null = null;
  for (const r of roads) {
    for (let i = 1; i < r.pts.length; i++) {
      const [a, b] = [r.pts[i - 1]!, r.pts[i]!];
      const d = segmentDistance(x, z, a, b) - r.width / 2;
      if (best && d >= best.d) continue;
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      best = { d, x: a.x + dx * t, z: a.z + dz * t };
    }
  }
  return best;
}

/** Ground for a monument of `radius` near `hint`, clear of the monuments `taken` already; null if the realm has none. */
export function findSite(region: RegionDef, world: SiteWorld, hint: XZ, radius: number, blend: number, taken: readonly { x: number; z: number; radius: number }[]): XZ | null {
  const w = worldLayout();
  const rc = regionRect(region);
  const inset = radius + blend + 4; // its ground and the slope about it within its own realm
  const reach = Math.hypot(rc.x1 - rc.x0, rc.z1 - rc.z0); // the whole realm is looked over, nearest first
  const safe = [...w.signs.filter((s) => s.region === region.id).map((s) => s.rest), ...w.gates.filter((g) => g.region === region.id).map((g) => g.arrive)];
  const arenas = w.arenas.filter((a) => a.region === region.id);
  const built = world.props.filter((p) => !SOFT.has(p.kind));
  const reachOf = reaches();
  const pads = w.pads.filter((p) => padDistance(p, (rc.x0 + rc.x1) / 2, (rc.z0 + rc.z1) / 2) < 600);
  const fits = (x: number, z: number, k: number, relief: number): boolean => {
    if (x < rc.x0 + inset || x > rc.x1 - inset || z < rc.z0 + inset || z > rc.z1 - inset) return false;
    if (taken.some((m) => Math.hypot(m.x - x, m.z - z) < m.radius + radius + SITE.apart * Math.max(k, 0.5))) return false;
    if (safe.some((p) => Math.hypot(p.x - x, p.z - z) < radius + WORLD.signClear + 4)) return false; // (its guard may not stand in a sign's or a gate's peace)
    if (!pads.every((p) => clearOf(p, x, z, radius + (p.kind === 'circle' && p.radius < 3.5 ? 4 : p.blend + SITE.pad * k)))) return false;
    if (arenas.some((a) => Math.hypot(a.x - x, a.z - z) < a.radius + radius + SITE.court * k)) return false;
    if (world.ways.some((way) => nearPath(way, x, z, way.width / 2 + radius + SITE.way))) return false;
    if (world.features.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + radius + SITE.features * k)) return false;
    if (built.some((p) => Math.hypot(p.x - x, p.z - z) < radius + reachOf(p) + SITE.built * k)) return false;
    const road = roadNear(world.roads, x, z);
    if (road && road.d < radius + SITE.road) return false;
    let [lo, hi] = [Infinity, -Infinity];
    for (const s of [0, 0.5, 1]) for (let i = 0; i < (s ? 8 : 1); i++) {
      const h = landHeight(x + Math.sin(i * 0.7854) * radius * s, z + Math.cos(i * 0.7854) * radius * s);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
    return lo > WORLD.seaLevel + 1.2 && hi - lo <= relief;
  };
  for (let pass = 0; pass < SITE.margin.length; pass++) {
    const [k, relief] = [SITE.margin[pass]!, SITE.relief[pass]!];
    for (let d = 0; d <= reach; d += SITE.step) {
      const n = d === 0 ? 1 : Math.ceil((2 * Math.PI * d) / SITE.step);
      for (let i = 0; i < n; i++) {
        const [x, z] = [hint.x + Math.sin((i / n) * 6.2832) * d, hint.z + Math.cos((i / n) * 6.2832) * d];
        if (fits(x, z, k, relief)) return { x, z };
      }
    }
  }
  return null;
}
