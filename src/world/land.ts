/**
 * The bare land (spec §3D): each region's seeded noise heightfield from its biome, blended across
 * region borders so the ground stays continuous (regionShares.ts), and going on past the last of them to a coast of its own (coast.ts).
 * Each realm's relief (relief.ts) lifts it into hills. Sites and dungeons flatten it afterwards (terrain.ts). Pure: no Three.js.
 */

import { fbm } from '../core/noise';
import { WORLD } from '../data/tuning';
import { coastAt, shoreAt, type CoastAt, type Shore } from './coast';
import { letDown } from './harbours';
import { nearOf, shareOf, type Near } from './regionShares';
import { reliefHeight } from './relief';
import { chunkOf, walkableChunk } from './worldMap';

export { smoothstep } from './regionShares';

/** A region's own heightfield at (x, z). */
function biomeHeight(n: Near, x: number, z: number): number {
  const b = n.region.biome;
  return b.base + b.amp * (fbm(x / b.scale, z / b.scale, n.seed, b.octaves) * 2 - 1) + reliefHeight(n.region, n.rect, x, z); // (2026-11-29: and its relief's hills, relief.ts)
}

/** The land's level at (x, z), each realm's by its share at (qx, qz): the point itself, or, past the border, the point of the land nearest it. */
function levelAt(x: number, z: number, qx: number, qz: number): number {
  let sum = 0;
  let weight = 0;
  for (const n of nearOf(chunkOf(x), chunkOf(z))) {
    const w = shareOf(n.rect, qx, qz);
    if (w <= 1e-4) continue;
    sum += w * biomeHeight(n, x, z);
    weight += w;
  }
  return weight > 0 ? letDown(x, z, sum / weight) : WORLD.seaFloor; // (toward the quay of a town's harbour)
}

/** The ground past the border at (x, z), and how the coast runs there; null on the land, and out at sea. */
export function coastGround(x: number, z: number): (Shore & { at: CoastAt }) | null {
  const at = coastAt(x, z);
  return at && { ...shoreAt(at, levelAt(x, z, at.land.x, at.land.z), x, z), at };
}

/** Ground height before sites and dungeons flatten it. */
export const landHeight = (x: number, z: number): number =>
  walkableChunk(chunkOf(x), chunkOf(z)) ? levelAt(x, z, x, z) : (coastGround(x, z)?.y ?? WORLD.seaFloor);
