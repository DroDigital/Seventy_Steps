/**
 * A realm's relief (data/relief.ts) shaped over its biome's ground (2026-11-29): rolling domes from one broad noise, ridges from the
 * crease of another, lowland left flat between them, and the whole eased level inside every town of the realm and about its
 * dungeons, arenas, Elder Signs and gates. The noises are
 * the world's, the same in every realm, so two realms' land meets as one where their heights blend (land.ts); only how high
 * each lets them rise is its own. Never below zero: the biome's ground is the floor, so no coast is drowned. Pure: no Three.js.
 */

import { fbm } from '../core/noise';
import { DUNGEONS } from '../data/dungeons';
import { POIS } from '../data/pois';
import { CRAG, RELIEF, SITE_CALM, TOWN_CALM, type Relief } from '../data/relief';
import { REGION_LAYOUTS } from '../data/regionFeatures';
import type { RegionDef } from '../data/regions';
import { SITES } from '../data/sites';
import { WORLD } from '../data/tuning';
import { layoutDungeon } from './dungeonKit';
import { activeEdits, siteKey } from './edits/editStore';
import { rectDistance, regionAt, type Rect } from './worldMap';

const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A place the hills are kept from: wholly level within `inner` of it, the hills' full height beyond `outer` (a circle about a point, or a rectangle). */
interface Calm {
  x: number;
  z: number;
  rect?: Rect;
  inner: number;
  outer: number;
  kept?: number; // the share of the hills kept in its middle (a town's: TOWN_CALM.kept; else none)
}

const calms = new Map<string, readonly Calm[]>();

/** Where a site stands, after the world editor's moves (editStore, not editApply: that reads the terrain). */
const placed = (kind: string, region: string, id: string, at: readonly [number, number]): readonly [number, number] => activeEdits().sites.get(siteKey(kind, region, id))?.at ?? at;

/** The places of a realm that are kept level, in the world's coordinates: its towns, and about every dungeon, arena, Elder Sign and gate (their pads flatten them; hills about them would stand them on a plateau or sink them in a pit). */
function calmsOf(region: RegionDef, rect: Rect): readonly Calm[] {
  let list = calms.get(region.id);
  if (list) return list;
  const at = (p: readonly [number, number]): { x: number; z: number } => ({ x: rect.x0 + p[0], z: rect.z0 + p[1] });
  const out: Calm[] = (REGION_LAYOUTS[region.id]?.towns ?? []).map((t) => ({ ...at(t.at), inner: t.radius * TOWN_CALM.inner, outer: t.radius * TOWN_CALM.outer, kept: TOWN_CALM.kept }));
  const sites = SITES[region.id];
  if (sites) {
    for (const s of sites.signs) out.push({ ...at(placed('sign', region.id, s.id, s.at)), ...SITE_CALM.sign });
    for (const g of sites.gates) out.push({ ...at(placed('gate', region.id, g.id, g.at)), ...SITE_CALM.gate });
    for (const a of sites.arenas) out.push({ ...at(placed('arena', region.id, a.bosses[0]!, a.at)), inner: a.radius + SITE_CALM.arena.inner, outer: a.radius + SITE_CALM.arena.outer });
    for (const d of sites.dungeons) {
      const def = DUNGEONS.find((x) => x.id === d.id);
      if (!def) continue;
      const door = at(placed('dungeon', region.id, d.id, d.at));
      out.push({ ...door, rect: layoutDungeon(def, door, 0).rect, ...SITE_CALM.dungeon });
    }
  }
  for (const p of POIS) { // a maze's clearing and a monument's ground want level land; a cliff's secret wants its drop (crags, below)
    if (p.region !== region.id) continue;
    if ('near' in p.at && p.at.as === 'clearing') out.push({ ...at(p.at.near), ...SITE_CALM.clearing });
    if ('site' in p.at) out.push({ ...at([p.at.site[0], p.at.site[1]]), ...SITE_CALM.monument });
  }
  calms.set(region.id, out);
  return out;
}

/** The share of a realm's hills that stands at (x, z): none (or a town's `kept`) in a calm place's middle, all of it well away from every one. */
function calmAt(list: readonly Calm[], x: number, z: number): number {
  let k = 1;
  for (const c of list) {
    if (!c.rect && (Math.abs(x - c.x) >= c.outer || Math.abs(z - c.z) >= c.outer)) continue;
    const d = c.rect ? rectDistance(c.rect, x, z) : Math.hypot(x - c.x, z - c.z);
    if (d >= c.outer) continue;
    if (d <= c.inner && !c.kept) return 0;
    const kept = c.kept ?? 0;
    k = Math.min(k, kept + (1 - kept) * smoothstep(c.inner, c.outer, d));
  }
  return k;
}

const DOME_SEED = WORLD.seed + 911;
const RIDGE_SEED = WORLD.seed + 913;

/** The relief's own shape at (x, z), 0..1 of its hills: lowland flat, domes rising, ridges along their creases. */
export function reliefShape(p: Relief, x: number, z: number): number {
  const m = fbm(x / p.scale, z / p.scale, DOME_SEED, 3); // about 0.5, rarely beyond 0.25..0.75
  const t = Math.min(1, Math.max(0, (m - 0.32) / 0.36));
  const up = Math.max(0, (t - p.lowland) / (1 - p.lowland));
  const dome = smoothstep(0, 1, up);
  if (p.ridge <= 0) return dome;
  const crease = Math.abs(fbm(x / (p.scale * 0.9), z / (p.scale * 0.9), RIDGE_SEED, 3) * 2 - 1); // 0 along a crease
  const ridge = smoothstep(0, 1, Math.max(0, 1 - crease * 2.2)) * (0.3 + 0.7 * Math.min(1, up * 1.6 + 0.15));
  return dome * (1 - p.ridge) + Math.max(dome, ridge) * p.ridge;
}

const crags = new Map<string, readonly { x: number; z: number }[]>();

/** A crag raised where a secret stands on a cliff (its flat top, and a drop all round it): whatever hills are there, the secret has its edge. */
function cragAt(region: RegionDef, rect: Rect, x: number, z: number): number {
  let list = crags.get(region.id);
  if (!list) crags.set(region.id, (list = POIS.filter((p) => p.region === region.id && 'near' in p.at && p.at.as === 'cliff').map((p) => ({ x: rect.x0 + (p.at as { near: readonly [number, number] }).near[0], z: rect.z0 + (p.at as { near: readonly [number, number] }).near[1] }))));
  let lift = 0;
  for (const c of list) lift = Math.max(lift, CRAG.height * smoothstep(CRAG.foot, CRAG.top, Math.hypot(x - c.x, z - c.z)));
  return lift;
}

/** Metres a realm's relief lifts its ground at (x, z). */
export function reliefHeight(region: RegionDef, rect: Rect, x: number, z: number): number {
  const p = RELIEF[region.id];
  if (!p || p.hills <= 0) return 0;
  const calm = calmAt(calmsOf(region, rect), x, z);
  const crag = cragAt(region, rect, x, z);
  if (!calm) return crag;
  return Math.max(p.hills * reliefShape(p, x, z) * calm * shoreAt(rect, x, z), crag);
}

/** The hills sink toward a realm's shore, where no realm lies beyond its edge: a coast of low dunes and marsh, not a wall over the sea. */
function shoreAt(rect: Rect, x: number, z: number): number {
  let d = Infinity;
  if (!regionAt(rect.x0 - 1, z)) d = Math.min(d, x - rect.x0);
  if (!regionAt(rect.x1 + 1, z)) d = Math.min(d, rect.x1 - x);
  if (!regionAt(x, rect.z0 - 1)) d = Math.min(d, z - rect.z0);
  if (!regionAt(x, rect.z1 + 1)) d = Math.min(d, rect.z1 - z);
  return smoothstep(SITE_CALM.shore.inner, SITE_CALM.shore.outer, d);
}
