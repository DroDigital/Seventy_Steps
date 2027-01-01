/**
 * How much of the moon is out (2026-12-31, asked: "buildings and trees continue to cast harsh shadows from the moon, even when the moon is obscured by
 * clouds"; docs/ATMOSPHERE.md "The moon behind a cloud, and a beam that stays"). What hides her in the picture is the sky's own cloud, drawn along each sight
 * (shaders/clouds.ts), with the bank that crosses her now and then and the ceiling that a spell of rain closes. Here the same sum is done once a frame for the one sight
 * that ends at her: so what the land has of her is what one sees of her when one looks up. Of the hidden moon a share still comes, from the whole lit
 * cloud and not from one place in the sky: it throws no shadows. Pure: no Three.js.
 */

import { CLOUD_WIND, MOON_VEIL } from '../data/moonlight';
import { MIST_SIZE, mistValues } from './mistLattice';

/** The moon as she stands this frame, where the lens is. Written by render/overcast.ts. */
export const MOON_OUT = {
  through: 1, // the share of her light that comes through the cloud before her: 1 a bare moon
  direct: 1, // the share of it that comes straight from her: what throws a shadow, a shaft in the mist, a path on the water
  casts: 1, // how deep the shadows are for it, against a bare moon's: what the maps' strength is taken times (render/moonShadow.ts)
};

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Of the share `through` the cloud, what comes straight from her. */
export const directOf = (through: number): number => smooth(...MOON_VEIL.direct, through);
/** What is left of the light she gives the land, and of the sky's and the mist's, with so much coming straight. */
export const keepsOf = (direct: number): readonly [land: number, sky: number, mist: number] => {
  const of = (glow: number): number => glow + (1 - glow) * direct;
  return [of(MOON_VEIL.glow[0]), of(MOON_VEIL.glow[1]), of(MOON_VEIL.glow[2])];
};

const at = (v: Uint8Array, x: number, y: number, z: number): number => v[(x & (MIST_SIZE - 1)) + MIST_SIZE * ((y & (MIST_SIZE - 1)) + MIST_SIZE * (z & (MIST_SIZE - 1)))]! / 255;
/** shaders/clouds.ts `fogNoise`. */
function noise(x: number, y: number, z: number): number {
  const v = mistValues();
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [a, b, c] = [smooth(0, 1, x - i), smooth(0, 1, y - j), smooth(0, 1, z - k)];
  const row = (p: number, q: number): number => at(v, i, p, q) * (1 - a) + at(v, i + 1, p, q) * a;
  const sheet = (q: number): number => row(j, q) * (1 - b) + row(j + 1, q) * b;
  return sheet(k) * (1 - c) + sheet(k + 1) * c;
}

const [PLANET, BASE, TOP] = [64, 0.85, 1.47]; // (shaders/clouds.ts)
export const CLOUD_LOOKS = 14;
const airTo = (up: number, height: number): number => Math.sqrt((PLANET * up) ** 2 + height * (2 * PLANET + height)) - PLANET * up;

/** How shut the ceiling a spell closes is, `up` (the sine) over the horizon (shaders/sky.ts). */
export const ceilingAt = (over: number, up: number): number => Math.min(1, Math.max(0, over * 1.7 - 0.7 * smooth(0, 0.9, up)));

/** The share of what stands beyond the clouds that comes through them along `to` (of length 1), to a lens at (x, z) at `time`: their `cover` there, `thick` how shut the ceiling is (shaders/clouds.ts `cloudsAlong`, whose alpha this is). */
export function cloudThrough(x: number, z: number, to: { x: number; y: number; z: number }, cover: number, thick: number, time: number): number {
  if (cover <= 0.001 || to.y <= 0) return 1;
  const start = airTo(to.y, BASE);
  const step = (airTo(to.y, TOP) - start) / CLOUD_LOOKS;
  let left = 1;
  for (let i = 0; i < CLOUD_LOOKS; i++) {
    const t = start + step * (i + 0.5);
    const p = [to.x * t, to.y * t, to.z * t] as const;
    const h = (Math.hypot(p[0], p[1] + PLANET, p[2]) - PLANET - BASE) / (TOP - BASE);
    if (h <= 0 || h >= 1) continue;
    const q = [p[0] * 1.35 + x * 0.00135 + time * CLOUD_WIND[0], p[1] * 1.8, p[2] * 1.35 + z * 0.00135 + time * CLOUD_WIND[1]] as const;
    const shape = smooth(0, 0.19, h) * (1 - smooth(0.52, 1, h));
    const field = 0.56 * noise(...q) + 0.28 * noise(q[0] * 2.4 + 8.3, q[1] * 2.4 + 8.3, q[2] * 2.4 + 8.3) + 0.16 * noise(q[0] * 5.7 - 3.2, q[1] * 5.7 - 3.2 + time * 0.011, q[2] * 5.7 - 3.2);
    left *= Math.exp(-step * shape * smooth(0.56, 0.82, field + 0.45 * (cover - 0.38) - (1 - shape) * 0.12) * (4.4 + 5 * thick));
  }
  return 1 - (1 - left) * smooth(0, 0.42, cover) * smooth(0, 0.16, to.y);
}
