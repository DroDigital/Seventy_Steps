/**
 * What lies on a strand (2026-12-22; render only): where a realm's turf gives way to its beach (world/coast.ts), its grass gives way to what the sea leaves.
 * Cobbles in the shingle's own colour, a few on sand and many on gravel; and along the line the storms reach, weed, broken shells and splinters of driftwood,
 * as thick as the realm's sea throws them up (data/coasts.ts). Laid into the ground's cover as its other pieces are (coverPieces.ts): no draw of its own.
 */

import type { Rng } from '../core/rng';
import type { Coast } from '../data/coasts';
import type { GroundTexture } from '../data/regions';
import { GAIN, shade, type Builder } from './coverBuilder';
import { layPiece } from './coverPieces';

type Rgb = readonly [number, number, number];
type V = readonly [number, number, number];

const STONES: readonly Rgb[] = [[0.7, 0.7, 0.68], [0.56, 0.57, 0.57], [0.64, 0.6, 0.55], [0.46, 0.48, 0.5]];
const SHELL: readonly Rgb[] = [[0.82, 0.79, 0.72], [0.74, 0.68, 0.62], [0.6, 0.6, 0.62]];
const WOOD: readonly Rgb[] = [[0.56, 0.53, 0.48], [0.48, 0.45, 0.4]];
/** The share of what falls on a beach that is cobbles, by what the beach is. */
const COBBLES: Partial<Record<GroundTexture, number>> = { gravel: 0.6, stone: 0.4, dirt: 0.3, rot: 0.25, mud: 0.2, sand: 0.14, slab: 0.12, snow: 0.05 };

const pick = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!;
const tinted = (c: Rgb, by: Rgb): Rgb => shade([c[0] * by[0], c[1] * by[1], c[2] * by[2]], GAIN * 1.7); // (a tint of the ground's is half what a colour is)

/** Two to five cobbles together, the sea's rounding on them, half sunk. */
function cobbles(b: Builder, rng: Rng, x: number, y: number, z: number, by: Rgb): void {
  const n = 2 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    const c = tinted(pick(STONES, rng), by);
    const r = 0.05 + 0.15 * rng() * rng();
    const [px, pz, a, h] = [x + (rng() - 0.5) * 0.8, z + (rng() - 0.5) * 0.8, rng() * Math.PI, r * (0.5 + 0.4 * rng())];
    const ring = (k: number, w: number, up: number): V => [px + Math.cos(a + (k * Math.PI * 2) / 5) * r * w * (k % 2 ? 0.86 : 1.1), y + up, pz + Math.sin(a + (k * Math.PI * 2) / 5) * r * w];
    const top: V = [px, y + h, pz];
    for (let k = 0; k < 5; k++) {
      b.tri(ring(k, 1, -0.02), ring(k + 1, 1, -0.02), ring(k, 0.72, h * 0.72), shade(c, 0.62), shade(c, 0.62), shade(c, 0.9));
      b.tri(ring(k + 1, 1, -0.02), ring(k + 1, 0.72, h * 0.72), ring(k, 0.72, h * 0.72), shade(c, 0.62), shade(c, 0.9), shade(c, 0.9));
      b.tri(ring(k, 0.72, h * 0.72), ring(k + 1, 0.72, h * 0.72), top, shade(c, 0.9), shade(c, 0.9), c);
    }
  }
}

/** A few broken shells, each a small fan lying flat. */
function shells(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  const n = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const c = shade(pick(SHELL, rng), GAIN);
    const [px, pz, r, a] = [x + (rng() - 0.5) * 0.7, z + (rng() - 0.5) * 0.7, 0.035 + 0.04 * rng(), rng() * Math.PI * 2];
    const rim = (k: number): V => [px + Math.cos(a + k * 0.7) * r, y + 0.015 + 0.02 * (k % 2), pz + Math.sin(a + k * 0.7) * r];
    for (let k = 0; k < 3; k++) b.tri([px, y + 0.045, pz], rim(k), rim(k + 1), shade(c, 0.8), c, c);
  }
}

/** A splinter of driftwood, an arm long or less, one end off the ground. */
function stick(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  const c = shade(pick(WOOD, rng), GAIN);
  const [a, len, r] = [rng() * Math.PI * 2, 0.35 + 0.8 * rng(), 0.018 + 0.028 * rng()];
  const [ux, uz, lift] = [Math.cos(a), Math.sin(a), 0.03 + 0.12 * rng()];
  const at = (t: number, k: number): V => {
    const [w, th] = [r * (1 - 0.6 * t), (k * Math.PI * 2) / 3];
    return [x + ux * len * t - uz * Math.cos(th) * w, y + r + lift * t + Math.sin(th) * w, z + uz * len * t + ux * Math.cos(th) * w];
  };
  for (let k = 0; k < 3; k++) {
    b.tri(at(0, k), at(0, k + 1), at(1, k), shade(c, 0.75), shade(c, 0.75), c);
    b.tri(at(0, k + 1), at(1, k + 1), at(1, k), shade(c, 0.75), c, c);
  }
}

/** One throw of what lies on a realm's strand at (x, y, z), `beach` of it the strand's own (0..1): often nothing. `stone` takes what no wind moves. */
export function strandPiece(coast: Coast, beach: number, stone: Builder, rng: Rng, x: number, y: number, z: number): void {
  const line = beach > 0.55 && beach < 0.999; // the storms' line, where the shingle ends
  const roll = rng();
  if (line && coast.weed > 0 && roll < 0.75 * coast.weed) layPiece('wrack', stone, rng, x, y, z);
  else if (line && coast.timber > 0 && roll > 0.86) stick(stone, rng, x, y, z);
  else if (roll < (COBBLES[coast.beach] ?? 0.1)) cobbles(stone, rng, x, y, z, coast.sand);
  else if (coast.weed > 0 && roll > 0.94) shells(stone, rng, x, y, z);
}
