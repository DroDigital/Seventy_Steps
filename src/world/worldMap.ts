/**
 * The world map (spec §3D): a grid of 64 m chunks under 256 m region tiles. Which region owns a
 * point, which ground is walkable (any chunk inside a region; the rest is sea or abyss), how far a
 * point lies from land, and the compass directions sites and rooms face. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import type { Dir } from '../data/dungeons';
import { REGIONS, type RegionDef } from '../data/regions';
import type { At } from '../data/sites';
import { WORLD } from '../data/tuning';

export const TILE = WORLD.chunk * WORLD.regionChunks;

export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

/** A chunk's numeric key (chunk coordinates stay within ±2048). */
export const chunkKey = (cx: number, cz: number): number => (cx + 2048) * 4096 + (cz + 2048);
export const keyChunk = (key: number): readonly [cx: number, cz: number] => [Math.floor(key / 4096) - 2048, (key % 4096) - 2048];
export const chunkOf = (v: number): number => Math.floor(v / WORLD.chunk);

export const chunkRect = (cx: number, cz: number): Rect => {
  const s = WORLD.chunk;
  return { x0: cx * s, z0: cz * s, x1: (cx + 1) * s, z1: (cz + 1) * s };
};

export function regionRect(r: RegionDef): Rect {
  const [tx, tz, w, h] = r.area;
  return { x0: tx * TILE, z0: tz * TILE, x1: (tx + w) * TILE, z1: (tz + h) * TILE };
}

const OWNER = new Map<number, RegionDef>();
for (const r of REGIONS) {
  const rc = regionRect(r);
  for (let cx = chunkOf(rc.x0); cx < chunkOf(rc.x1); cx++) for (let cz = chunkOf(rc.z0); cz < chunkOf(rc.z1); cz++) OWNER.set(chunkKey(cx, cz), r);
}

export const regionOfChunk = (cx: number, cz: number): RegionDef | undefined => OWNER.get(chunkKey(cx, cz));
export const regionAt = (x: number, z: number): RegionDef | undefined => regionOfChunk(chunkOf(x), chunkOf(z));
export const walkableChunk = (cx: number, cz: number): boolean => OWNER.has(chunkKey(cx, cz));

/** Distance from (x, z) to a rectangle (0 inside). */
export function rectDistance(r: Rect, x: number, z: number): number {
  const dx = Math.max(r.x0 - x, 0, x - r.x1);
  const dz = Math.max(r.z0 - z, 0, z - r.z1);
  return Math.hypot(dx, dz);
}

/** The chunks about one, those side by side with it before those at its corners. */
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** The land chunk a chunk past the land's border goes on from; itself on land; null out at sea. */
export function landChunk(cx: number, cz: number): readonly [cx: number, cz: number] | null {
  if (walkableChunk(cx, cz)) return [cx, cz];
  const by = ROUND.find(([dx, dz]) => walkableChunk(cx + dx, cz + dz));
  return by ? [cx + by[0], cz + by[1]] : null;
}

/** The nearest point of the land to a point past its border, how far off it is, and whose land it is. */
export interface Landfall extends XZ {
  off: number;
  region: RegionDef;
}

/** The land nearest (x, z): the point itself, 0 m off, on land; null a chunk's width or more from any. */
export function nearestLand(x: number, z: number): Landfall | null {
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  const here = regionOfChunk(cx, cz);
  if (here) return { x, z, off: 0, region: here };
  let best: Landfall | null = null;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const region = regionOfChunk(cx + dx, cz + dz);
      if (!region) continue;
      const r = chunkRect(cx + dx, cz + dz);
      const [nx, nz] = [Math.min(r.x1, Math.max(r.x0, x)), Math.min(r.z1, Math.max(r.z0, z))];
      const off = Math.hypot(x - nx, z - nz);
      if (off < (best?.off ?? WORLD.chunk)) best = { x: nx, z: nz, off, region };
    }
  }
  return best;
}

/** The realm a point is of, its coast with it (2026-12-22): past the border, the realm it goes on from; undefined out at sea. */
export const realmAt = (x: number, z: number): RegionDef | undefined => regionAt(x, z) ?? nearestLand(x, z)?.region;

/** Regions whose tiles lie within `margin` of the chunk (the ones whose terrain may blend into it). */
export function regionsNearChunk(cx: number, cz: number, margin: number): RegionDef[] {
  const c = chunkRect(cx, cz);
  return REGIONS.filter((r) => {
    const rr = regionRect(r);
    return rr.x0 - margin < c.x1 && rr.x1 + margin > c.x0 && rr.z0 - margin < c.z1 && rr.z1 + margin > c.z0;
  });
}

/**
 * Unit steps of the compass as the code has it: north is +z, east is +x. The map is drawn the other way about, +x to the left, as one who
 * faces north sees it (round 13; ui/mapView.ts): a wind said to a player is `windOf`'s (systems/guidance.ts), never one of these.
 */
export const DIRS: Readonly<Record<Dir, XZ>> = { n: { x: 0, z: 1 }, e: { x: 1, z: 0 }, s: { x: 0, z: -1 }, w: { x: -1, z: 0 } };
export const OPPOSITE: Readonly<Record<Dir, Dir>> = { n: 's', e: 'w', s: 'n', w: 'e' };
/** Yaw facing a direction (yaw 0 faces +z). */
export const yawOfDir = (d: Dir): number => Math.atan2(DIRS[d].x, DIRS[d].z);

/** World position of a point given in metres from a region's south-west corner. */
export function toWorld(r: RegionDef, at: At): XZ {
  const rc = regionRect(r);
  return { x: rc.x0 + at[0], z: rc.z0 + at[1] };
}
