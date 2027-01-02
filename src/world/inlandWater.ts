/**
 * Where water stands on the land (2026-12-23; docs/WATER.md): the pools and the river of the courts (world/enclosure.ts `Living`), the pools of
 * the secrets' scenes (scenePlan.ts), and the
 * height of the surface at a point of them. What a foot lands in (world/groundKind.ts, the foley), what a body wades in
 * (render/bodyGround.ts, render/wading.ts). The sea is `WORLD.seaLevel`, and a dungeon's floors are dry to all of them. Pure.
 */

import type { Living } from './enclosure';
import { worldLayout } from './placements';
import { scenesOf } from './scenePlan';
import { polygonFootprint } from './sitePads';
import { chunkRect, realmAt, type Rect } from './worldMap';

/** A piece of water that stands on the land. */
export interface StandingWater {
  y: number;
  bounds: Rect;
  within(x: number, z: number): boolean;
}

function waterOf(l: Living): StandingWater | null {
  if (l.kind === 'river') {
    const { x, z, inner, outer } = l;
    return { y: l.y - l.level, bounds: { x0: x - outer, z0: z - outer, x1: x + outer, z1: z + outer }, within: (px, pz) => { const d = Math.hypot(px - x, pz - z); return d > inner && d < outer; } };
  }
  if (l.kind !== 'pool') return null;
  const fp = polygonFootprint(l.pts);
  const { x0, z0, x1, z1 } = fp.bounds;
  return { y: l.y, bounds: { x0: x0 - l.bank, z0: z0 - l.bank, x1: x1 + l.bank, z1: z1 + l.bank }, within: (px, pz) => fp.dist(px, pz) < l.bank };
}

let waters: { of: ReturnType<typeof worldLayout>; all: StandingWater[] } | null = null;

const pools = new Map<string, StandingWater[]>();
/** The pools of a realm's scenes, once it is planned. */
function poolsAt(x: number, z: number): readonly StandingWater[] {
  const id = realmAt(x, z)?.id;
  if (!id) return [];
  let mine = pools.get(id);
  if (!mine) pools.set(id, (mine = scenesOf(id).flatMap((s) => s.living).map(waterOf).filter((w): w is StandingWater => w !== null)));
  return mine;
}

/** The waters of a realm, its horrors' courts' and its scenes'. */
export function watersOf(region: string): readonly StandingWater[] {
  const courts = worldLayout().arenas.filter((a) => realmAt(a.x, a.z)?.id === region).flatMap((a) => (a.house?.living ?? []).map(waterOf).filter((w): w is StandingWater => w !== null));
  return [...courts, ...scenesOf(region).flatMap((s) => s.living).map(waterOf).filter((w): w is StandingWater => w !== null)];
}

/** The waters of every court. */
function courts(): readonly StandingWater[] {
  const layout = worldLayout();
  if (waters?.of !== layout) waters = { of: layout, all: layout.arenas.flatMap((a) => (a.house?.living ?? []).map(waterOf).filter((w): w is StandingWater => w !== null)) };
  return waters.all;
}

/** Those that reach into chunk (cx, cz) (2027-01-02: world/wetLand.ts). */
export function watersIn(cx: number, cz: number): StandingWater[] {
  const c = chunkRect(cx, cz);
  return [...courts(), ...poolsAt((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2)].filter(({ bounds: b }) => b.x0 <= c.x1 && b.x1 >= c.x0 && b.z0 <= c.z1 && b.z1 >= c.z0);
}

/** The height of the water's surface over (x, z), where a court's pool or river, or a scene's pool, reaches; null on dry land. The bed may stand out of it: ask the ground. */
export function inlandWater(x: number, z: number): number | null {
  for (const list of [courts(), poolsAt(x, z)]) for (const w of list) {
    const b = w.bounds;
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && w.within(x, z)) return w.y;
  }
  return null;
}
