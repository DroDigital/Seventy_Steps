/**
 * What a planted realm's land grows round, where it is laid round one place (2027-01-01; docs/FLORA.md, "Planting a realm"; data/plantings.ts `Planting.heart`): the court of an open boss, or a dungeon's hill. How far a point
 * lies from its middle is the measure `off` of its places, groves and glades; its edges are uneven, so that no ring of it is drawn with a compass. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { valueNoise } from '../core/noise';
import type { Planting } from '../data/plantings';
import { worldLayout } from './placements';

/** Farther than any place asks for: what a realm with no such heart measures. */
export const FAR_OFF = 9999;

const known = new Map<string, XZ | null>();

function middleOf(region: string, heart: NonNullable<Planting['heart']>): XZ | null {
  const { arenas, dungeons } = worldLayout();
  if ('boss' in heart) {
    const court = arenas.find((a) => a.region === region && a.bosses.includes(heart.boss));
    return court ? { x: court.x, z: court.z } : null;
  }
  const rect = dungeons.find((d) => d.layout.def.id === heart.dungeon)?.layout.rect;
  return rect ? { x: (rect.x0 + rect.x1) / 2, z: (rect.z0 + rect.z1) / 2 } : null;
}

/** The middle of what a realm is laid round. */
export function heartOf(planting: Planting): XZ | null {
  if (!planting.heart) return null;
  const had = known.get(planting.region);
  if (had !== undefined) return had;
  const at = middleOf(planting.region, planting.heart);
  known.set(planting.region, at);
  return at;
}

/** Metres from there to (x, z), `uneven` of them more or fewer as the land has it: in long tongues, and frayed. */
export function offHeart(planting: Planting, x: number, z: number): number {
  const at = heartOf(planting);
  if (!at) return FAR_OFF;
  const wander = (valueNoise(x / 31, z / 31, 127) - 0.5) * 1.6 + (valueNoise(x / 7, z / 7, 131) - 0.5) * 0.4;
  return Math.hypot(x - at.x, z - at.z) + wander * planting.heart!.uneven;
}
