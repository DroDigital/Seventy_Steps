/**
 * Where two regions meet, their grounds meet in a band, not along a line (round 55: a chunk is textured and tinted by its region, so the
 * ground changed from one texture to another along a straight edge a hundred metres long). A chunk beside another region blends toward
 * that region's ground over `BLEND.band` metres either side of the border; `edgeShare` is the share of the other's ground at a point, by
 * a rule both sides of a border agree on: the region on its greater side (east or north) has `smooth(d + n)`, `d` the metres past the
 * border toward it and `n` a swell of noise in the world's own place, and the other the rest, so the two shares are one function of where a
 * point is, and no step is left at the border itself.
 * 2026-12-22: a chunk may lie beside two regions at once, one across a line of x and one across a line of z, where four meet at a corner (it
 * blended toward one of them, and met the other along a hard line 64 m long); and one past the land's edge goes on as the land beside it
 * does. The rule above is told by where a region lies and not by its name, or the two borders of a corner would swell against each other. Pure.
 */

import { fbm } from '../core/noise';
import type { RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import { landChunk, regionOfChunk } from './worldMap';

export const BLEND = { band: 20, swell: 6 } as const; // metres each side of a border; and how far the noise moves it

/** A region beside a chunk: across which line of the map it lies, and on which side of it. */
export interface Neighbour {
  region: RegionDef;
  axis: 'x' | 'z'; // the coordinate that crosses the border
  line: number; // where the border is, along it
  beyond: boolean; // it lies on the greater side
}

export interface Beside {
  x: Neighbour | null;
  z: Neighbour | null;
  corner: RegionDef | null; // where there are both, the region across the corner from this one
}

/** The regions a chunk's ground blends toward: those side by side with it; past the land's edge, those beside the land it goes on from. */
export function besideOf(cx: number, cz: number): Beside {
  const none: Beside = { x: null, z: null, corner: null };
  const land = landChunk(cx, cz);
  if (!land) return none;
  const own = regionOfChunk(...land)!;
  const across = (dx: number, dz: number): Neighbour | null => {
    const region = regionOfChunk(land[0] + dx, land[1] + dz);
    if (!region || region.id === own.id) return null;
    const beyond = dx + dz > 0;
    return { region, axis: dx ? 'x' : 'z', line: ((dx ? land[0] : land[1]) + (beyond ? 1 : 0)) * WORLD.chunk, beyond };
  };
  const [x, z] = [across(1, 0) ?? across(-1, 0), across(0, 1) ?? across(0, -1)];
  return { x, z, corner: x && z ? (regionOfChunk(land[0] + (x.beyond ? 1 : -1), land[1] + (z.beyond ? 1 : -1)) ?? null) : null };
}

const smooth = (x: number): number => {
  const t = Math.min(1, Math.max(0, (x + BLEND.band) / (2 * BLEND.band)));
  return t * t * (3 - 2 * t);
};

/** Whether a point is near enough to a border for any of the other's ground to lie there. */
export const reaches = (b: Neighbour | null, x: number, z: number): boolean => !!b && Math.abs((b.axis === 'x' ? x : z) - b.line) < BLEND.band + BLEND.swell;

/** The share, 0 to 1, of the neighbour's ground at a point of the chunk's own region, given the swell `n` (-1 to 1) of the noise there. */
export function edgeShare(b: Neighbour, x: number, z: number, n: number): number {
  if (!reaches(b, x, z)) return 0;
  const greater = smooth((b.axis === 'x' ? x : z) - b.line + n * BLEND.swell);
  return b.beyond ? greater : 1 - greater;
}

/** How much of the ground at a point is that of the region beside the chunk (`e`), and, where it lies beside two, that of the one across a line of z (`s`), over them both. */
export function sharesAt(b: Beside, x: number, z: number): readonly [e: number, s: number] {
  const [first, second] = b.x ? [b.x, b.z] : [b.z, null];
  if (!reaches(first, x, z) && !reaches(second, x, z)) return NO_SHARE;
  const n = 2 * fbm(x * 0.06, z * 0.06, 71, 2) - 1; // the band is uneven
  return [first ? edgeShare(first, x, z, n) : 0, second ? edgeShare(second, x, z, n) : 0];
}
const NO_SHARE = [0, 0] as const;

/** The regions whose ground lies at a point of a chunk, its own first, and the share of each; none out at sea. */
export function groundMix(cx: number, cz: number, x: number, z: number): { region: RegionDef; share: number }[] {
  const land = landChunk(cx, cz);
  if (!land) return [];
  const b = besideOf(cx, cz);
  const [e, s] = sharesAt(b, x, z);
  const own = regionOfChunk(...land)!;
  const first = (b.x ?? b.z)?.region ?? own;
  const second = (b.x && b.z)?.region ?? own;
  const all = [{ region: own, share: (1 - e) * (1 - s) }, { region: first, share: e * (1 - s) }, { region: second, share: (1 - e) * s }, { region: b.corner ?? first, share: e * s }];
  return all.filter((g) => g.share > 0);
}
