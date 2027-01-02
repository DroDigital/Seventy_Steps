/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): from a texture's form (render/reliefForm.ts), the set the world shader reads beside its
 * colour, one RGBA8 texel for each of the colour's:
 *  - R, G: the form's slope along u and v (dh/dx in texels over texels: the same on a texture of any size), 128 level, scaled by `scale`;
 *  - B: its cavity, the share of the sky's and the mist's light a texel keeps, times 128 (so 128 is exactly 1): lower in a hollow than about it,
 *    less where the colour is already dark there (a painted joint is not darkened twice), never under the floor, and averaging 1 over the tile
 *    so a wall keeps its brightness;
 *  - A: the form itself, 0..1, 1 its top (how far a face is sunk up close, shaders/displace.ts, and what its shadow is cast by, shaders/relief.ts).
 * Slopes, not normals: a box-filtered mip of a slope is the slope of the averaged form, and slopes blend as the colour's masks blend them.
 * Everything wraps about the tile's edges. Pure: no Three.js. A set is made a row at a time (`reliefSteps` yields after each), so the atlas
 * can make it over a few frames (render/reliefAtlas.ts `reliefTick`); `reliefSet` makes one at once.
 */
import { drain } from '../core/slicer';
import { SURFACE_RELIEF, type ReliefTune } from '../data/surfaceRelief';
import { formSteps } from './reliefForm';
import { isScan } from '../data/groundScans';
import { RELIEF_SIZE, TEXTURE_SIZE, type TextureKind } from './textures';

export interface ReliefSet {
  data: Uint8Array; // RGBA8, size x size, row-major
  scale: number; // the slope a byte of 255 (or 1) means: (byte - 128) / 127 * scale (the kind's `range`)
  ms: number; // how long it took to make
}

const wrap = (i: number, n: number): number => ((i % n) + n) % n;

/** A Gaussian blur of `sigma` texels, wrapped, in two passes. */
function* blurSteps(src: Float32Array, n: number, sigma: number): Generator<void, Float32Array> {
  if (sigma <= 0.01) return Float32Array.from(src);
  const r = Math.ceil(sigma * 3);
  const kernel = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const total = kernel.reduce((a, b) => a + b, 0);
  for (let i = 0; i < kernel.length; i++) kernel[i] /= total;
  const mid = new Float32Array(n * n);
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++, yield) {
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += src[y * n + wrap(x + i, n)] * kernel[i + r];
      mid[y * n + x] = s;
    }
  }
  for (let y = 0; y < n; y++, yield) {
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += mid[wrap(y + i, n) * n + x] * kernel[i + r];
      out[y * n + x] = s;
    }
  }
  return out;
}
export const blur = (src: Float32Array, n: number, sigma: number): Float32Array => drain(blurSteps(src, n, sigma));

/** The slopes of a set (decoded), along u and v, from its bytes. */
export function slopesOf(set: ReliefSet): { u: Float32Array; v: Float32Array } {
  const n = set.data.length / 4;
  const [u, v] = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) {
    u[i] = ((set.data[i * 4] - 128) / 127) * set.scale;
    v[i] = ((set.data[i * 4 + 1] - 128) / 127) * set.scale;
  }
  return { u, v };
}

/**
 * The set from a form `h` (0..1) of a `size` square texture, by its tuning. `colour`, the texture's own RGBA8 at the same size if given,
 * eases the cavity where it is already dark.
 */
function* deriveSteps(h: Float32Array, size: number, tune: ReliefTune, colour?: Uint8Array): Generator<void, Omit<ReliefSet, 'ms'>> {
  const n = size;
  const k = n / TEXTURE_SIZE; // texels of this size to the 128 the tuning counts in
  const height = h.map((v) => v * tune.depth * k);
  const { medium, broad, cavity: hollow } = SURFACE_RELIEF.blur;
  const sx = new Float32Array(n * n);
  const sy = new Float32Array(n * n);
  const levels: [Float32Array, number][] = [
    [yield* blurSteps(height, n, tune.bevel * 0.5 * k), tune.scales[0]],
    [yield* blurSteps(height, n, medium * k), tune.scales[1]],
    [yield* blurSteps(height, n, broad * k), tune.scales[2]],
  ];
  for (const [f, w] of levels) {
    if (w === 0) continue;
    for (let y = 0; y < n; y++, yield) {
      for (let x = 0; x < n; x++) {
        sx[y * n + x] += w * (f[y * n + wrap(x + 1, n)] - f[y * n + wrap(x - 1, n)]) * 0.5;
        sy[y * n + x] += w * (f[wrap(y + 1, n) * n + x] - f[wrap(y - 1, n) * n + x]) * 0.5;
      }
    }
  }
  const scale = tune.range;

  // the cavity: how far a texel lies under the form about it, eased where the colour is already darker than the tile's mean
  const about = yield* blurSteps(h, n, hollow * k);
  const luma = new Float32Array(n * n).fill(1);
  if (colour && colour.length === n * n * 4) {
    let mean = 0;
    for (let i = 0; i < n * n; i++) mean += luma[i] = colour[i * 4] * 0.25 + colour[i * 4 + 1] * 0.5 + colour[i * 4 + 2] * 0.25;
    mean = Math.max(1, mean / (n * n));
    for (let i = 0; i < n * n; i++) luma[i] = Math.min(1, luma[i] / mean);
    yield;
  }
  const cav = new Float32Array(n * n);
  let sum = 0;
  for (let i = 0; i < n * n; i++) {
    const under = Math.min(1, Math.max(0, (about[i] - h[i]) * 4));
    sum += cav[i] = Math.max(tune.floor, 1 - tune.cavity * under * luma[i]);
    if (i % n === n - 1) yield;
  }
  const mean = sum / (n * n);

  const data = new Uint8Array(n * n * 4);
  const byte = (x: number): number => Math.round(Math.min(255, Math.max(0, x)));
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = byte(128 + (127 * sx[i]) / scale);
    data[i * 4 + 1] = byte(128 + (127 * sy[i]) / scale);
    data[i * 4 + 2] = byte((128 * cav[i]) / mean); // (128 is exactly 1: a texel with no hollow keeps its light exactly)
    data[i * 4 + 3] = byte(255 * h[i]);
    if (i % n === n - 1) yield;
  }
  return { data, scale };
}
export const deriveRelief = (h: Float32Array, size: number, tune: ReliefTune, colour?: Uint8Array): Omit<ReliefSet, 'ms'> => drain(deriveSteps(h, size, tune, colour));

/** The colour taken down to `size` texels a side, each the mean of those it covers (2026-12-23: the open grounds are painted finer than their relief: render/groundPaint.ts). */
function halved(colour: Uint8Array, size: number): Uint8Array {
  let [from, n] = [colour, Math.round(Math.sqrt(colour.length / 4))];
  while (n > size) {
    const half = n / 2;
    const to = new Uint8Array(half * half * 4);
    for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) for (let c = 0; c < 4; c++) {
      const i = (y * 2 * n + x * 2) * 4 + c;
      to[(y * half + x) * 4 + c] = (from[i] + from[i + 4] + from[i + n * 4] + from[i + n * 4 + 4]) / 4;
    }
    [from, n] = [to, half];
  }
  return from;
}

/** Texels a side of the set that is made of `kind`. */
const sizeOf = (kind: TextureKind): number => (isScan(kind) ? RELIEF_SIZE : TEXTURE_SIZE);

/** The set of `kind` with `seed`, a row at a time, or null where the kind takes no relief. `colour` is its texture's RGBA8, if at hand. */
export function* reliefSteps(kind: TextureKind, seed: number, colour?: Uint8Array, size = sizeOf(kind)): Generator<void, Omit<ReliefSet, 'ms'> | null> {
  const tune = SURFACE_RELIEF.kinds[kind];
  if (!tune) return null;
  const h = yield* formSteps(kind, seed, size, tune.invert);
  if (!h) return null;
  return yield* deriveSteps(h, size, tune, colour && halved(colour, size));
}

/** The set of `kind` with `seed` made at once, or null where the kind takes no relief. */
export function reliefSet(kind: TextureKind, seed: number, colour?: Uint8Array, size = sizeOf(kind)): ReliefSet | null {
  const start = performance.now();
  const set = drain(reliefSteps(kind, seed, colour, size));
  return set && { ...set, ms: performance.now() - start };
}
