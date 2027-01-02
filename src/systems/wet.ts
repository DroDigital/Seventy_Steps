/**
 * Where a body is in water, and where the rain reaches it (2026-12-29: water and rain put out one who burns, systems/afflictions.ts). The
 * height of the water over a place was the picture's alone to know (render/wading.ts, whose rings it still tells). Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { REALITY, WORLD } from '../data/tuning';
import { skinOf } from '../data/weatherSkins';
import { inlandWater } from '../world/inlandWater';
import { inDungeon, roofedAt } from '../world/terrain';
import type { Game } from './components';

/** The height of the water a body at (x, z), its feet at `y`, stands in, or null: a horror's flood first, then a court's water, then the sea's. */
export function waterOver(g: Game, x: number, z: number, y?: number): number | null {
  const f = g.reality.floodAt;
  if (f && g.reality.flood > 0.01 && Math.hypot(x - f.x, z - f.z) < f.radius + 2) return f.y - 0.1 + REALITY.floodDepth * g.reality.flood;
  if (!g.overworld || inDungeon(x, z, y)) return null; // (a dungeon's floor is dry to them, however deep it lies)
  return inlandWater(x, z) ?? WORLD.seaLevel;
}

/** Whether `id` stands `deep` metres and more in water. */
export function inWater(g: Game, id: Entity, deep = 0.25): boolean {
  const p = g.ecs.c.transform.get(id)?.pos;
  const y = p ? waterOver(g, p.x, p.z, p.y) : null;
  return y !== null && y - p!.y >= deep;
}

/** Whether rain falls on `id` now: the region's, where no roof is over them, and where what falls is rain and not driven snow or sand (data/weatherSkins.ts). Nothing catches fire in it (systems/afflictions.ts). */
export function inRain(g: Game, id: Entity): boolean {
  const w = g.overworld?.weather;
  if (!w || (w.kind !== 'rain' && w.kind !== 'storm') || w.amount < 0.3 || skinOf(g.overworld!.region).precip !== 'rain') return false;
  const p = g.ecs.c.transform.get(id)?.pos;
  return !!p && !inDungeon(p.x, p.z, p.y) && !roofedAt(p.x, p.z, p.y);
}
