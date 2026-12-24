/**
 * Chunk content (spec §3D): a chunk's share of its region's plan (regionPlan.ts: roads, towns,
 * features, scattered props and posted foes) and of the fixed sites (placements.ts), with the
 * colliders of both; past the land's border, what lies on its coast (coastPlan.ts). Deterministic; cached until the streamer
 * forgets the chunk. Pure: no Three.js.
 */

import type { RegionDef } from '../data/regions';
import { coastPlan } from './coastPlan';
import type { Collider } from './colliders';
import { worldLayout, type SpawnPoint } from './placements';
import type { Prop } from './props';
import { regionPlan, type RoadSeg } from './regionPlan';
import { chunkKey, keyChunk, regionOfChunk } from './worldMap';

export type { Prop } from './props';

export interface ChunkContent {
  cx: number;
  cz: number;
  region: RegionDef | undefined;
  coast: RegionDef | undefined; // past the land's border: the realm whose coast lies in it (2026-12-22)
  props: Prop[];
  colliders: Collider[]; // the props' and the fixed sites'
  spawns: SpawnPoint[]; // posted foes and fixed sites
  roads: readonly RoadSeg[]; // road pieces touching the chunk, its neighbour regions' too (the edge of a road that runs beside a border is not cut at it: round 55)
}

/** The road pieces over a chunk: its own region's plan's, and those of the regions beside it, whose roads the plan of this one does not hold. */
function roadsOver(cx: number, cz: number, key: number): readonly RoadSeg[] {
  const seen = new Set<string>();
  const out: RoadSeg[] = [];
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      const r = regionOfChunk(cx + dx, cz + dz);
      if (!r || seen.has(r.id)) continue;
      seen.add(r.id);
      out.push(...(regionPlan(r).segs.get(key) ?? []));
    }
  }
  return out;
}

/** The realms whose land a chunk past the border lies beside: what any of them stands out there is in its plan. */
function landsBeside(cx: number, cz: number): RegionDef[] {
  const out = new Set<RegionDef>();
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const r = regionOfChunk(cx + a, cz + b);
    if (r) out.add(r);
  }
  return [...out];
}

function generate(cx: number, cz: number): ChunkContent {
  const region = regionOfChunk(cx, cz);
  const st = worldLayout().chunk(cx, cz);
  const key = chunkKey(cx, cz);
  const shore = region ? null : coastPlan(cx, cz);
  const plans = (region ? [region] : shore ? landsBeside(cx, cz) : []).map((r) => regionPlan(r)); // (past the border too: a harbour's pier, a secret by the water)
  return {
    cx,
    cz,
    region,
    coast: shore?.realm,
    props: [...plans.flatMap((p) => p.props.get(key) ?? []), ...(shore?.props ?? [])],
    colliders: [...st.colliders, ...plans.flatMap((p) => p.colliders.get(key) ?? []), ...(shore?.colliders ?? [])],
    spawns: [...st.spawns, ...plans.flatMap((p) => p.spawns.get(key) ?? [])],
    roads: roadsOver(cx, cz, key),
  };
}

const cache = new Map<number, ChunkContent>();

/** A chunk's content, generated on first use. */
export function chunkContent(cx: number, cz: number): ChunkContent {
  const k = chunkKey(cx, cz);
  let c = cache.get(k);
  if (!c) cache.set(k, (c = generate(cx, cz)));
  return c;
}

/** Drops cached chunks the predicate rejects (they regenerate identically when needed again). */
export function forgetChunks(keep: (cx: number, cz: number) => boolean): void {
  for (const k of cache.keys()) if (!keep(...keyChunk(k))) cache.delete(k);
}
