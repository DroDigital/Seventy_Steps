/**
 * 2026-12-23, the wind's work on snow no one has trodden (docs/SURFACE_MAPS.md): one tile, made in code, that the snow's shader lays over the
 * land at two sizes (shaders/snow.ts). The old snow was a painted tile of scales, and showed it; this is a height and its slopes, lit by the real
 * lights: long low swells, the ridges the wind carves along its way (sastrugi: steep on the side it comes from, run out to nothing in the lee), and
 * here and there the fine ripples it lays across it. The tile's u runs with the wind. All of it is sums of waves that go a whole number of times
 * across the tile, so it repeats without a seam and has no grain of a grid. Each texel: the slope along u and v (in shares of `SNOW.drift.slope`,
 * 128 level), the height, and how far it stands out of what is about it (128: level with it; a crest more, a hollow less). Pure.
 */

import { createRng } from '../core/rng';
import { SNOW } from '../data/snowTuning';

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A field of waves with between `ku` and `kv` crests along and across the wind, the longer the higher (by `fall`), its mean square 1. */
function* waves(n: number, rng: () => number, count: number, ku: readonly [number, number], kv: readonly [number, number], fall: number): Generator<void, Float32Array> {
  const sin = new Float32Array(n);
  for (let i = 0; i < n; i++) sin[i] = Math.sin((i / n) * Math.PI * 2);
  const out = new Float32Array(n * n);
  for (let w = 0; w < count; w++) {
    const [a, b] = [Math.round(ku[0] + (ku[1] - ku[0]) * rng()), Math.round(kv[0] + (kv[1] - kv[0]) * rng()) * (rng() < 0.5 ? -1 : 1)];
    if (a === 0 && b === 0) continue;
    const [amp, phase] = [Math.hypot(a, b) ** -fall, Math.floor(rng() * n)];
    for (let j = 0, o = 0; j < n; j++) {
      let at = (((b * j + phase) % n) + n) % n;
      for (let i = 0; i < n; i++, o++) {
        out[o]! += amp * sin[at]!;
        at += a;
        if (at >= n) at -= n;
      }
    }
    yield;
  }
  const mean = Math.sqrt(out.reduce((s, x) => s + x * x, 0) / out.length) || 1;
  for (let o = 0; o < out.length; o++) out[o]! /= mean;
  return out;
}

/** A field between its texels, wrapped. */
function between(a: Float32Array, n: number, x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j];
  const [i0, i1, j0, j1] = [(i + n) % n, (i + 1 + n) % n, ((j + n) % n) * n, ((j + 1 + n) % n) * n];
  return (a[j0 + i0]! * (1 - u) + a[j0 + i1]! * u) * (1 - v) + (a[j1 + i0]! * (1 - u) + a[j1 + i1]! * u) * v;
}

/** The tile, RGBA, `n` a side, made a wave or a few rows a step (render/snow.ts gives it a little of each frame). */
export function* driftSteps(n: number = SNOW.drift.tile, seed = 41): Generator<void, Uint8Array> {
  const rng = createRng(seed);
  const D = SNOW.drift.of;
  const swell = yield* waves(n, rng, 22, [0, 4], [1, 7], 1.2);
  const warp = yield* waves(n, rng, 14, [1, 5], [0, 6], 1);
  const ridge = yield* waves(n, rng, 26, [1, 5], [7, 21], 0.5);
  const where = yield* waves(n, rng, 10, [1, 4], [1, 4], 0.6);
  const calm = yield* waves(n, rng, 10, [1, 4], [1, 5], 0.6);
  const h = new Float32Array(n * n);
  let [low, high] = [Infinity, -Infinity];
  for (let j = 0, o = 0; j < n; j++) {
    for (let i = 0; i < n; i++, o++) {
      const r = between(ridge, n, i + 9 * warp[o]!, j + 6 * warp[j * n + ((i + (n >> 1)) % n)]!); // (each ridge wanders as it goes)
      const carved = smooth(0, 1.7, r) * 0.65 + 0.35 * smooth(0.5, 1.4, r);
      const phase = (i / n) * D.ripples + D.wander * warp[((j + 91) % n) * n + i]! + 0.8 * swell[o]!;
      const f = phase - Math.floor(phase);
      const ripple = f < 0.64 ? smooth(0, 0.64, f) : 1 - smooth(0.64, 1, f); // long up the wind's side, short down the lee
      const y = (h[o] = D.swell * swell[o]! + D.carved * smooth(-0.5, 0.9, where[o]!) * carved + D.ripple * smooth(0.4, 1.8, calm[o]!) * (1 - carved) * ripple);
      [low, high] = [Math.min(low, y), Math.max(high, y)];
    }
    if (j % 16 === 15) yield;
  }
  const at = (i: number, j: number): number => h[(((j % n) + n) % n) * n + (((i % n) + n) % n)]!;
  const step = n / SNOW.drift.metres; // (texels a metre: the heights are metres)
  const byte = (x: number): number => Math.max(0, Math.min(255, Math.round(x)));
  const out = new Uint8Array(n * n * 4);
  const wide = Math.max(2, Math.round(n / 64));
  for (let j = 0, o = 0; j < n; j++) {
    for (let i = 0; i < n; i++, o += 4) {
      const c = at(i, j);
      out[o] = byte(128 + (((at(i + 1, j) - at(i - 1, j)) / 2) * step * 127) / SNOW.drift.slope);
      out[o + 1] = byte(128 + (((at(i, j + 1) - at(i, j - 1)) / 2) * step * 127) / SNOW.drift.slope);
      out[o + 2] = byte(((c - low) / (high - low)) * 255);
      const about = (at(i - wide, j) + at(i + wide, j) + at(i, j - wide) + at(i, j + wide)) / 4;
      out[o + 3] = byte(128 + ((c - about) / D.stands) * 127);
    }
    if (j % 16 === 15) yield;
  }
  return out;
}
