/**
 * 2026-12-23, the painter the open grounds are laid with (render/textureGround.ts, render/textureGroundFar.ts): a square of ground 256 texels a
 * side (four metres: 64 to the metre, twice what the walls are drawn at, since the ground is what the eye is always on), painted as it is made,
 * thing over thing: the soil, then every blade, stone, leaf, root and flake on it, each laying its colour and its height at once. So the colour
 * and the form the relief reads (render/reliefForm.ts) are one picture and never disagree. Nothing here lays a light from a side: the ground's
 * copies are turned about (shaders/world.ts `tileCopy`) and the true lights are the lantern's and the moon's; `settle` only darkens what lies
 * under what is about it and lifts what stands clear, as the sky does. Everything wraps about the tile's edges. Pure: no Three.js.
 */

import { hash2 } from '../core/rng';
import type { Rgb } from './palette';

export const GROUND_SIZE = 256; // texels a side
const N = GROUND_SIZE;
const MASK = N - 1;

/** A ground being painted: its colour and its height (0 the soil's floor, about 1 the tallest thing on it), a texel each. */
export interface GroundTile {
  readonly rgb: Float32Array;
  readonly h: Float32Array;
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/**
 * `x` to a fractional power, the same in every engine: V8's own differs in its last digit from one version to the next (Node 22's and Node 24's),
 * and that tipped texels of the sinew over (2026-12-23). A painter raises to nothing but a square without it (tests/textureParity.test.ts).
 */
export const power = (x: number, e: number): number => Math.fround(x ** e);
export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** A stream of draws for one tile's things, by its seed: `r(k)` is the k-th thing's own hash of its own. */
export const drawsOf = (seed: number, what: number) => (i: number, k: number): number => hash2(i, k, seed * 31 + what * 977);

/** A tile whose every texel is what `at` says of its (u, v): the colour written into `out`, the height returned. */
export function ground(at: (u: number, v: number, out: [number, number, number], x: number, y: number) => number): GroundTile {
  const t: GroundTile = { rgb: new Float32Array(N * N * 3), h: new Float32Array(N * N) };
  const c: [number, number, number] = [0, 0, 0];
  for (let y = 0, i = 0; y < N; y++) {
    for (let x = 0; x < N; x++, i++) {
      t.h[i] = at((x + 0.5) / N, (y + 0.5) / N, c, x, y);
      t.rgb[i * 3] = c[0];
      t.rgb[i * 3 + 1] = c[1];
      t.rgb[i * 3 + 2] = c[2];
    }
  }
  return t;
}

/** The texel of the tile under (x, y), wrapped. */
export const texel = (x: number, y: number): number => (Math.floor(y) & MASK) * N + (Math.floor(x) & MASK);

/** Lays colour `c` at texel `i` by `a` (0..1), its height raised to `h` where that is higher (or set to it by `a`, `sink`). */
export function dab(t: GroundTile, i: number, r: number, g: number, b: number, a: number, h: number, sink = false): void {
  const k = i * 3;
  t.rgb[k] += (r - t.rgb[k]) * a;
  t.rgb[k + 1] += (g - t.rgb[k + 1]) * a;
  t.rgb[k + 2] += (b - t.rgb[k + 2]) * a;
  if (sink) t.h[i] += (h - t.h[i]) * a;
  else if (h > t.h[i]) t.h[i] = h;
}

/** Walks every texel within `reach` of (x, y), wrapped: its index and how far from the middle it lies. */
export function about(x: number, y: number, reach: number, see: (i: number, dx: number, dy: number) => void): void {
  const [x0, x1, y0, y1] = [Math.floor(x - reach), Math.ceil(x + reach), Math.floor(y - reach), Math.ceil(y + reach)];
  for (let py = y0; py <= y1; py++) {
    const row = (py & MASK) * N;
    for (let px = x0; px <= x1; px++) see(row + (px & MASK), px + 0.5 - x, py + 0.5 - y);
  }
}

/**
 * A blade, a straw or a root: from (x, y) along `angle`, `len` texels long, bending by `bend` radians over its length, `w` texels wide at its foot
 * and a point at its tip, its colour from `foot` to `tip`, its height from `h0` at its foot to `h1` at its middle and a little down again.
 */
export function blade(t: GroundTile, x: number, y: number, angle: number, len: number, w: number, bend: number, foot: Rgb, tip: Rgb, h0: number, h1: number, a = 1): void {
  const step = 0.6;
  const n = Math.max(2, Math.ceil(len / step));
  let [px, py] = [x, y];
  for (let s = 0; s <= n; s++) {
    const v = s / n;
    const ang = angle + bend * v * v;
    const half = Math.max(0.35, w * 0.5 * power(1 - v, 0.6));
    const [c, d] = [Math.cos(ang), Math.sin(ang)];
    const h = h0 + (h1 - h0) * Math.sin(Math.PI * Math.min(1, v * 0.62 + 0.06));
    const k = 0.35 + 0.65 * v; // dark at the foot, where the others stand about it
    const [r, g, b] = [lerp(foot[0], tip[0], k), lerp(foot[1], tip[1], k), lerp(foot[2], tip[2], k)];
    for (let o = -half; o <= half + 1e-6; o += 0.6) {
      const mid = half > 0.8 && Math.abs(o) < 0.4 ? 0.9 : 1; // the crease down a broad one
      dab(t, texel(px - d * o, py + c * o), r * mid, g * mid, b * mid, a, h);
    }
    px += c * step;
    py += d * step;
  }
}

/** A stone lying at (x, y): `rx` by `ry` texels, turned by `rot`, its outline knocked into facets by its own hash `id`, domed to `h`, in `c`. */
export function stone(t: GroundTile, x: number, y: number, rx: number, ry: number, rot: number, id: number, c: Rgb, h: number, sunk = 0): void {
  const [co, si] = [Math.cos(rot), Math.sin(rot)];
  const knock = Array.from({ length: 7 }, (_, k) => 0.8 + 0.28 * hash2(id, k, 4177));
  const tilt = [(hash2(id, 11, 4177) - 0.5) * 0.5, (hash2(id, 12, 4177) - 0.5) * 0.5];
  const reach = Math.max(rx, ry) * 1.15 + 1;
  about(x, y, reach, (i, dx, dy) => {
    const [a, b] = [(dx * co + dy * si) / rx, (-dx * si + dy * co) / ry];
    const turn = ((Math.atan2(b, a) / (Math.PI * 2) + 1) % 1) * 7;
    const k = Math.floor(turn);
    const f = turn - k;
    const edge = knock[k] + (knock[(k + 1) % 7] - knock[k]) * f;
    const q = Math.hypot(a, b) / edge;
    if (q >= 1) {
      if (q < 1.22 && t.h[i] < h) dab(t, i, t.rgb[i * 3] * 0.55, t.rgb[i * 3 + 1] * 0.55, t.rgb[i * 3 + 2] * 0.55, (1.22 - q) * 4, -1); // the dark it sits in
      return;
    }
    const dome = Math.sqrt(1 - q * q * q);
    const face = 1 + tilt[0] * a + tilt[1] * b; // (its own planes: one side a little paler than another)
    const speck = 0.9 + 0.2 * hash2(i, id, 91);
    const l = (0.68 + 0.36 * dome) * face * speck;
    const top = h * (0.25 + 0.75 * dome) * (1 - sunk) + sunk * h * dome;
    if (top + 0.02 < t.h[i] && q > 0.55) return; // (its rim under what already lies there)
    dab(t, i, c[0] * l, c[1] * l, c[2] * l, 1, top);
  });
}

/** What a fallen leaf's outline is: how far out it reaches (a share of half its width) at `v` of its length, 0 at its stalk, on side `s`. */
type Outline = (v: number, s: number) => number;
const saw = (x: number): number => x - Math.floor(x);
export const LEAF_FORMS: Readonly<Record<'oak' | 'elm' | 'birch' | 'willow' | 'maple' | 'petal', { form: Outline; wide: number; veins: number }>> = {
  oak: { form: (v) => power(Math.sin(Math.PI * power(v, 0.75)), 0.6) * (0.66 + 0.34 * Math.cos(v * Math.PI * 7.2 + 0.4)) * (v > 0.96 ? 0.6 : 1), wide: 0.62, veins: 4 },
  elm: { form: (v) => power(Math.sin(Math.PI * power(v, 0.85)), 0.8) * (0.9 + 0.12 * saw(v * 11)), wide: 0.56, veins: 7 },
  birch: { form: (v) => (v < 0.3 ? power(v / 0.3, 0.6) : power((1 - v) / 0.7, 0.85)) * (0.9 + 0.14 * saw(v * 9)), wide: 0.8, veins: 5 },
  willow: { form: (v) => Math.sin(Math.PI * power(v, 0.8)), wide: 0.24, veins: 9 },
  petal: { form: (v) => (v < 0.82 ? 0.3 + 0.7 * Math.sin((v / 0.82) * Math.PI * 0.5) : Math.sqrt(Math.max(0, 1 - ((v - 0.82) / 0.18) ** 2))), wide: 0.36, veins: 1 },
  maple: { form: (v, s) => { // five points: the two low ones, the two great ones and the tip
    const low = Math.max(0, 1 - Math.abs(v - 0.2) / 0.13) * 0.62;
    const great = Math.max(0, 1 - Math.abs(v - 0.52 - s * 0.01) / 0.2) * 1.0;
    const tip = Math.max(0, 1 - Math.abs(v - 0.62) / 0.4) * 0.42;
    return Math.max(low, great, tip, v > 0.06 && v < 0.7 ? 0.3 : 0);
  }, wide: 1.0, veins: 3 },
};

/**
 * A fallen leaf lying at (x, y) (its middle), `len` texels long, turned by `rot`: its outline by `form`, its midrib pale and its side veins fine, the
 * two halves a little unlike (it is folded along its rib), its rim and tip browner, worm-holed where its hash says, curled up at its rim to `h`.
 */
export function fallen(t: GroundTile, kind: keyof typeof LEAF_FORMS, x: number, y: number, len: number, rot: number, id: number, c: Rgb, h: number, age: number): void {
  const { form, wide, veins } = LEAF_FORMS[kind];
  const [co, si] = [Math.cos(rot), Math.sin(rot)];
  const half = len * wide * 0.5 * (0.85 + 0.3 * hash2(id, 1, 5501));
  const bend = (hash2(id, 2, 5501) - 0.5) * 0.5; // it lies curved
  const fold = 0.06 + 0.12 * hash2(id, 3, 5501);
  const holed = hash2(id, 4, 5501) < 0.3 ? hash2(id, 5, 5501) : -1;
  const reach = Math.max(len * 0.62, half * 1.2) + 2;
  about(x, y, reach, (i, dx, dy) => {
    const along = dx * co + dy * si;
    const v = along / len + 0.5;
    const across = -dx * si + dy * co - bend * len * (v - 0.5) * (v - 0.5) * 2;
    if (v < -0.22 || v > 1) return;
    if (v < 0) { // its stalk
      if (Math.abs(across) < 0.55) dab(t, i, c[0] * 0.55, c[1] * 0.5, c[2] * 0.45, 1, h * 0.8);
      return;
    }
    const side = across < 0 ? -1 : 1;
    const most = half * form(v, side);
    const q = Math.abs(across) / Math.max(most, 1e-3);
    if (q > 1) {
      if (Math.abs(across) - most < 1.4 && t.h[i] < h) dab(t, i, t.rgb[i * 3] * 0.62, t.rgb[i * 3 + 1] * 0.62, t.rgb[i * 3 + 2] * 0.62, 0.8, -1); // the shade under its rim
      return;
    }
    if (holed >= 0 && Math.hypot(v - 0.35 - 0.3 * holed, across / len - 0.12 * side) < 0.055) return;
    const rib = Math.abs(across) < 0.6 ? 1.24 : 1;
    const s = saw(v * veins - (Math.abs(across) / Math.max(half, 1)) * 0.9 + 0.3); // side veins running up and out from the rib
    const vein = s < 0.2 ? 0.84 : 1.02;
    const rim = q > 0.8 ? 0.82 : 1;
    const l = rib * vein * rim * (1 + fold * side) * (0.94 + 0.12 * hash2(i, id, 77)) * (1 - 0.3 * age);
    const brown = clamp01(age * 0.8 + smooth(0.72, 1, v) * 0.35);
    const top = h * (0.72 + 0.28 * q * q);
    dab(t, i, lerp(c[0], 0.3, brown) * l, lerp(c[1], 0.2, brown) * l, lerp(c[2], 0.12, brown) * l, 1, top);
  });
}

/** A twig, forked: from (x, y) along `rot`, `len` texels, in `c`, standing `h` high. */
export function twig(t: GroundTile, x: number, y: number, rot: number, len: number, id: number, c: Rgb, h: number, w = 1.5): void {
  let [px, py, a] = [x, y, rot];
  const n = 4;
  for (let k = 0; k < n; k++) {
    const l = len / n;
    a += (hash2(id, k, 6607) - 0.5) * 0.7;
    blade(t, px, py, a, l + 1, w * (1.25 - k * 0.2), 0, c, [c[0] * 1.15, c[1] * 1.12, c[2] * 1.08], h * 0.8, h);
    px += Math.cos(a) * l;
    py += Math.sin(a) * l;
    if (hash2(id, k + 9, 6607) < 0.55) blade(t, px, py, a + (hash2(id, k + 19, 6607) < 0.5 ? 0.8 : -0.8), len * 0.22, w * 0.6, 0.2, c, c, h * 0.6, h * 0.8);
  }
}

/** The jittered cells of a tile `n` to a side, wrapped: at (u, v) the distances to the nearest and the next middle (in cells), and the nearest's own number. */
export interface Cell { f1: number; f2: number; id: number; dx: number; dy: number }
const found: Cell = { f1: 0, f2: 0, id: 0, dx: 0, dy: 0 };
export function cells(u: number, v: number, n: number, seed: number, jitter = 0.86, my = n): Cell {
  const [x, y] = [u * n, v * my];
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  let [f1, f2, id, bx, by] = [9, 9, 0, 0, 0];
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const [gx, gy] = [(((cx + i) % n) + n) % n, (((cy + j) % my) + my) % my];
      const dx = cx + i + 0.5 + (hash2(gx, gy, seed) - 0.5) * jitter - x;
      const dy = cy + j + 0.5 + (hash2(gx, gy, seed + 1) - 0.5) * jitter - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) ([f2, f1, id, bx, by] = [f1, d, gy * n + gx, dx, dy]);
      else if (d < f2) f2 = d;
    }
  }
  found.f1 = f1;
  found.f2 = f2;
  found.id = id;
  found.dx = bx;
  found.dy = by;
  return found;
}

/** The tile's height blurred over `r` texels each way (a box twice over: near enough round), wrapped. */
export function blurred(h: Float32Array, r: number): Float32Array {
  let from = h;
  for (const [sx, sy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) {
    const to = new Float32Array(N * N);
    const w = 1 / (2 * r + 1);
    for (let a = 0; a < N; a++) {
      let sum = 0;
      const at = (b: number): number => (sx ? a * N + (b & MASK) : (b & MASK) * N + a);
      for (let b = -r; b <= r; b++) sum += from[at(b)];
      for (let b = 0; b < N; b++) {
        to[at(b)] = sum * w;
        sum += from[at(b + r + 1)] - from[at(b - r)];
      }
    }
    void sy;
    from = to;
  }
  return from;
}

const MUTED = 0.34; // the least of a texel's channels, as a share of its greatest

/**
 * The painted tile finished: what lies under what is about it darkened by `dark` and what stands clear lifted by `lift`, near and broad, and the
 * whole brought to `mean`, the colour the realms' tints and grades were chosen over.
 */
export function settle(t: GroundTile, mean: Rgb, dark = 1.6, lift = 0.6): GroundTile {
  const [near, broad] = [blurred(t.h, 2), blurred(t.h, 7)];
  const sum = [0, 0, 0];
  for (let i = 0; i < N * N; i++) {
    const d = 0.65 * (t.h[i] - near[i]) + 0.35 * (t.h[i] - broad[i]);
    const l = d < 0 ? Math.max(0.42, 1 + dark * d) : Math.min(1.4, 1 + lift * d);
    for (let c = 0; c < 3; c++) sum[c] += t.rgb[i * 3 + c] *= l;
  }
  const k = mean.map((m, c) => m / Math.max(1e-4, sum[c] / (N * N)));
  for (let i = 0; i < N * N; i++) {
    for (let c = 0; c < 3; c++) t.rgb[i * 3 + c] *= k[c];
    const hi = Math.max(t.rgb[i * 3], t.rgb[i * 3 + 1], t.rgb[i * 3 + 2]);
    const lo = Math.min(t.rgb[i * 3], t.rgb[i * 3 + 1], t.rgb[i * 3 + 2]);
    if (lo >= MUTED * hi) continue; // (no ground is as saturated as an anomaly)
    const grey = (MUTED * hi - lo) / Math.max(1e-6, hi - lo);
    for (let c = 0; c < 3; c++) t.rgb[i * 3 + c] += (hi - t.rgb[i * 3 + c]) * grey;
  }
  return t;
}

const tiles = new Map<string, GroundTile>();
const makers = new Map<string, (seed: number) => GroundTile>();

/** A ground made once for each seed, and read from then on. */
export const once = (kind: string, make: (seed: number) => GroundTile) => {
  makers.set(kind, make);
  return (seed: number): GroundTile => tileOf(kind, seed);
};
/** A ground's tile: the one already made (here, or in the worker: `keepTile`), or made now. */
export function tileOf(kind: string, seed: number): GroundTile {
  const key = `${kind}:${seed}`;
  let t = tiles.get(key);
  if (!t) {
    const make = makers.get(kind);
    if (typeof make !== 'function') throw new Error(`no ground is painted as '${kind}'`); // (the worker is asked for them by name)
    tiles.set(key, (t = make(seed)));
  }
  return t;
}
/** A tile painted elsewhere (render/groundWorker.ts), kept unless it was wanted before it came. */
export function keepTile(kind: string, seed: number, t: GroundTile): void {
  const key = `${kind}:${seed}`;
  if (!tiles.has(key)) tiles.set(key, t);
}
export const painted = (): readonly string[] => [...makers.keys()];

/** The tile's colour at (u, v), its nearest texel. */
export function colourAt(t: GroundTile, u: number, v: number): Rgb {
  const i = texel(u * N, v * N) * 3;
  return [t.rgb[i], t.rgb[i + 1], t.rgb[i + 2]];
}

/** The tile's height about (u, v): the mean of the four texels nearest, so that a form read at half the colour's texels (the relief's 128) is the mean of what it covers. */
export function heightAt(t: GroundTile, u: number, v: number): number {
  const [x, y] = [Math.floor(u * N - 0.5 + 1e-6), Math.floor(v * N - 0.5 + 1e-6)];
  const at = (i: number, j: number): number => t.h[((y + j) & MASK) * N + ((x + i) & MASK)];
  return (at(0, 0) + at(1, 0) + at(0, 1) + at(1, 1)) / 4;
}
