/** Seeded noise heightfield (pure, no Three.js). */

import { fbm } from '../core/noise';

export interface HeightfieldParams {
  seed: number;
  amplitude: number; // metres
  frequency: number; // noise cells per metre
  octaves: number;
}

/**
 * The ground at a place of the plan (2026-12-31, docs/CHAMBERS.md §3). A dungeon may have a floor over a floor, so whoever asks says from what height:
 * with `y`, the answer is the highest floor at (x, z) not above `y` plus a step (STOREY.step), and where all of them are, the lowest. Without it, it is the
 * land's height where the land is whole, else the floor nearest the land's: right for what can only be the open land (terrain, plants, weather, roads, the map).
 * A body asks from its feet, a shot or a ray from its own height there, a thing from where it lies. What must not be taken up a step, as a lens
 * under a gallery, asks with `floorUnder` (colliders.ts). Where a place has one floor, `y` changes nothing.
 */
export type HeightFn = (x: number, z: number, y?: number) => number;

/** Height in [-amplitude, amplitude] at world (x, z). */
export function createHeightfield(p: HeightfieldParams): HeightFn {
  return (x, z) => (fbm(x * p.frequency, z * p.frequency, p.seed, p.octaves) * 2 - 1) * p.amplitude;
}
