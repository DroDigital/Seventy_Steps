/**
 * 2026-12-23, the painter what is built is laid with (render/textureBuilt.ts, render/texturePlaces.ts), over render/groundPaint.ts's: a square of
 * wall or floor 256 texels a side, four metres, laid piece by piece as a mason or a joiner lays it: a bed of mortar or of dark first, then each
 * block, brick, flag, plank or slate in its place with its own tone, its edges worn and chipped, then what has happened to it since: cracks that
 * run from a corner, water that ran down it, moss in its joints, lichen, soot. Colour and height are laid at once, so what the lantern sees sunk is
 * what is drawn sunk. No light is painted in from a side (render/groundPaint.ts `settle` only darkens what lies under what is about it).
 *
 * A material is painted once (`builtFace`), whatever seeds it is asked for with: another seed starts the one painting in another place. So all of
 * them are made ahead in the thread the grounds are (render/groundWorker.ts), and no wall waits. Everything wraps about the tile. Pure: no Three.js.
 */

import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { about, clamp01, colourAt, GROUND_SIZE, heightAt, lerp, once, smooth, texel, type GroundTile } from './groundPaint';
import type { Rgb } from './palette';
import type { TexelFn } from './textures';

export const N = GROUND_SIZE;
export const TAU = Math.PI * 2;

/** A material's colour and its form, from the one tile painted for it. */
export interface Face { texel: TexelFn; form: (u: number, v: number, seed: number) => number }

const PAINTING = 1; // the seed every built material is painted with, as the terrain's grounds are (render/groundWarm.ts)
const HOME: ReadonlySet<number> = new Set([1, 8]); // these start it at its own corner: 8 is the sites' (render/siteMaterials.ts SITE_SEED), whose floors' inlays are laid on its joints
/** Where a seed starts a painting, in texels across and up it. */
export function startOf(seed: number): readonly [x: number, y: number] {
  return HOME.has(seed) ? [0, 0] : [Math.floor(hash2(seed, 5, 1741) * N), Math.floor(hash2(seed, 9, 1741) * N)];
}
export function builtFace(name: string, make: (seed: number) => GroundTile): Face {
  const of = once(name, make);
  const at = (read: typeof colourAt | typeof heightAt) => (u: number, v: number, seed: number) => {
    const [x, y] = startOf(seed);
    return read(of(PAINTING), u + x / N, v + y / N) as never;
  };
  return { texel: at(colourAt), form: at(heightAt) };
}

const fields = new Map<string, Float32Array>();
/**
 * Noise over the whole tile, `fx` by `fy` of its waves to it, made once and read by every material: levelled, so that a share `q` of its texels lie
 * under `q` ("the dampest tenth" is `f > 0.9`). Read it a way off (`at`) for one material's to be unlike another's.
 */
export function field(fx: number, fy = fx, octaves = 3): Float32Array {
  const key = `${fx}/${fy}/${octaves}`;
  let f = fields.get(key);
  if (!f) {
    f = new Float32Array(N * N);
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) f[i] = fbm(((x + 0.5) / N) * fx, ((y + 0.5) / N) * fy, fx * 31 + fy, octaves, fx, fy);
    const bins = new Float32Array(4097);
    for (const v of f) bins[Math.floor(v * 4096) + 1]++;
    for (let i = 1; i <= 4096; i++) bins[i] += bins[i - 1];
    for (let i = 0; i < f.length; i++) {
      const b = f[i] * 4096;
      const k = Math.floor(b);
      f[i] = lerp(bins[k], bins[k + 1], b - k) / f.length;
    }
    fields.set(key, f);
  }
  return f;
}
/** A field's value at a texel, read from (dx, dy) away. */
export const at = (f: Float32Array, i: number, dx: number, dy: number): number => f[((((i >> 8) + dy) & 255) << 8) | (((i & 255) + dx) & 255)];

/** Writes colour `c` times `k` and height `h` over whatever is at texel `i`. */
export function set(t: GroundTile, i: number, c: Rgb, k: number, h: number): void {
  t.rgb[i * 3] = c[0] * k;
  t.rgb[i * 3 + 1] = c[1] * k;
  t.rgb[i * 3 + 2] = c[2] * k;
  t.h[i] = h;
}
/** Leans texel `i` to colour `c` by `a`, its height unchanged. */
export function stain(t: GroundTile, i: number, c: Rgb, a: number): void {
  const k = i * 3;
  t.rgb[k] += (c[0] - t.rgb[k]) * a;
  t.rgb[k + 1] += (c[1] - t.rgb[k + 1]) * a;
  t.rgb[k + 2] += (c[2] - t.rgb[k + 2]) * a;
}
/** Brightens or darkens texel `i` by `k`. */
export function shade(t: GroundTile, i: number, k: number): void {
  t.rgb[i * 3] *= k;
  t.rgb[i * 3 + 1] *= k;
  t.rgb[i * 3 + 2] *= k;
}

/** A tile filled by `see(i)`, a texel at a time. */
export function bed(see: (t: GroundTile, i: number, x: number, y: number) => void): GroundTile {
  const t: GroundTile = { rgb: new Float32Array(N * N * 3), h: new Float32Array(N * N) };
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) see(t, i, x, y);
  return t;
}

/** Whose each texel is: a piece's number, 0 for the joints. A crack keeps to its piece by it. */
export const owners = (): Int32Array => new Int32Array(N * N);

export interface Laid {
  x: number; // the piece's corner, its size, in texels (its half of the joint about it with it)
  y: number;
  w: number;
  h: number;
  id: number; // its own number, from 1
}
export interface Edge {
  gap: number; // half the joint's width, texels
  round: number; // how round its corners are
  wob?: number; // how far its edges wander, all along
  rough?: number; // and how far they are nibbled
  chip?: number; // the share of its edge that is knocked off, and
  deep?: number; // how far in
}
/** Every texel of piece `p`, but where its edge is worn off: how far across and up it it lies (0..1), and how far in from its edge, in texels. */
export function piece(p: Laid, e: Edge, see: (i: number, fx: number, fy: number, d: number) => void, own?: Int32Array): void {
  const [wide, tall, nib, chips] = [field(7, 7, 2), field(9, 9, 2), field(48, 48, 2), field(22, 22, 2)];
  const [wob, rough, chip, deep] = [e.wob ?? 0, e.rough ?? 0, e.chip ?? 0, e.deep ?? 0];
  const over = Math.ceil(wob) + 1;
  for (let y = Math.floor(p.y) - over; y < p.y + p.h + over; y++) {
    for (let x = Math.floor(p.x) - over; x < p.x + p.w + over; x++) {
      const i = texel(x, y);
      const sx = x + 0.5 - p.x + wob * 2 * (wide[i] - 0.5);
      const sy = y + 0.5 - p.y + wob * 2 * (tall[i] - 0.5);
      const ex = Math.min(sx, p.w - sx) - e.gap;
      const ey = Math.min(sy, p.h - sy) - e.gap;
      let d = ex < e.round && ey < e.round ? e.round - Math.hypot(e.round - ex, e.round - ey) : Math.min(ex, ey);
      if (d <= 0) continue;
      if (rough) d -= rough * nib[i];
      if (chip) d -= deep * smooth(1 - chip, 1, at(chips, i, p.id * 37, p.id * 61));
      if (d <= 0) continue;
      if (own) own[i] = p.id;
      see(i, clamp01(sx / p.w), clamp01(sy / p.h), d);
    }
  }
}

/** Cuts a length into `n` parts, each within `jitter` of an even share, drawn by `r`. */
export function cut(length: number, n: number, jitter: number, r: (i: number) => number): number[] {
  const w = Array.from({ length: n }, (_, i) => 1 + jitter * (2 * r(i) - 1));
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => (x / sum) * length);
}
/** Courses of pieces over the whole tile: `rows` their heights (texels, from the bottom), `count` how many pieces each has, their lengths within `jitter` of even. */
export function courses(seed: number, rows: readonly number[], count: (row: number) => number, jitter: number, from = 0): Laid[] {
  const out: Laid[] = [];
  let y = 0;
  rows.forEach((h, k) => {
    let x = hash2(k, 2, seed) * N;
    for (const w of cut(N, count(k), jitter, (i) => hash2(k * 32 + i, 3, seed))) {
      out.push({ x, y, w, h, id: from + out.length + 1 });
      x += w;
    }
    y += h;
  });
  return out;
}

/**
 * A crack from (x, y) along `angle`, about `len` texels, wandering, forking where its draws say, cut `deep` into what it crosses; where `own` is given
 * it runs no further than the piece it began in.
 */
export function crack(t: GroundTile, x: number, y: number, angle: number, len: number, id: number, deep: number, own?: Int32Array, wide = 0.5, k = 0.42): void {
  const mine = own?.[texel(x, y)];
  let [px, py, a] = [x, y, angle];
  for (let s = 0; s < len; s++) {
    if (s % 5 === 0) a = angle + (hash2(id, s, 3301) - 0.5) * 1.5;
    px += Math.cos(a);
    py += Math.sin(a);
    const i = texel(px, py);
    if (own && own[i] !== mine) return;
    const fine = 1 - (s / len) * 0.6;
    shade(t, i, lerp(1, k, fine));
    t.h[i] -= deep * fine;
    if (hash2(id, s, 3307) < wide * fine) {
      const j = texel(px + (Math.abs(Math.sin(a)) > 0.7 ? 1 : 0), py + (Math.abs(Math.sin(a)) > 0.7 ? 0 : 1));
      if (!own || own[j] === mine) {
        shade(t, j, lerp(1, k + 0.2, fine));
        t.h[j] -= deep * 0.6 * fine;
      }
    }
    if (len > 14 && s > 4 && hash2(id, s, 3313) < 0.045) crack(t, px, py, a + (hash2(id, s, 3319) < 0.5 ? 0.9 : -0.9), (len - s) * 0.6, id * 7 + s, deep * 0.8, own, wide * 0.6, k + 0.08);
  }
}

/** A split in wood from (x, y), `len` texels along its grain (`lying`: across the tile), jogging a texel here and there, open at its end and closing. */
export function split(t: GroundTile, x: number, y: number, len: number, way: 1 | -1, id: number, own: Int32Array, lying = false): void {
  const mine = own[texel(x, y)];
  let off = 0;
  for (let s = 0; s < len; s++) {
    if (hash2(id, s, 3331) < 0.12) off += hash2(id, s, 3343) < 0.5 ? 1 : -1;
    const i = lying ? texel(x + way * s, y + off) : texel(x + off, y + way * s);
    if (own[i] !== mine) return;
    const k = 1 - s / len;
    shade(t, i, lerp(0.75, 0.32, k));
    t.h[i] -= 0.08 + 0.14 * k;
  }
}

/** Water that ran down from (x, y): `len` texels, `w` wide at its head, staining to `c` by `a`, thinning and breaking as it goes. */
export function drip(t: GroundTile, x: number, y: number, len: number, w: number, c: Rgb, a: number, id: number): void {
  const f = field(60, 60, 2);
  for (let s = 0; s < len; s++) {
    const v = s / len;
    const mid = x + (hash2(id, s >> 4, 3407) - 0.5) * 1.6;
    const half = w * 0.5 * (1 - 0.6 * v);
    for (let o = -Math.ceil(half); o <= Math.ceil(half); o++) {
      const q = Math.abs(o) / Math.max(half, 0.5);
      if (q > 1) continue;
      const i = texel(mid + o, y - s);
      stain(t, i, c, a * (1 - v) * (1 - 0.5 * q) * (0.55 + 0.45 * f[i]));
    }
  }
}

/** A growth of lichen about (x, y), `r` texels: a ragged disc, paler at its rim, its middle dying back; a skin that hides what it lies on without raising it. */
export function lichen(t: GroundTile, x: number, y: number, r: number, c: Rgb, id: number, own?: Int32Array): void {
  const f = field(40, 40, 2);
  about(x, y, r, (i, dx, dy) => {
    if (own && !own[i]) return;
    const q = Math.hypot(dx, dy) / r + (at(f, i, id * 13, id * 29) - 0.5) * 0.75;
    if (q > 0.92) return;
    const k = 0.72 + 0.4 * smooth(0.25, 0.85, q) + 0.16 * (hash2(i, id, 3511) - 0.5);
    stain(t, i, [c[0] * k, c[1] * k, c[2] * k], q < 0.22 ? 0.35 : 0.82);
    t.h[i] += 0.02;
  });
}

/** Cushions of moss where `where` has them grow: `n` draws of a place, each `size` texels, `h` high. */
export function moss(t: GroundTile, seed: number, what: number, n: number, size: readonly [number, number], c: Rgb, h: number, where: (i: number, x: number, y: number) => boolean): void {
  for (let k = 0; k < n; k++) {
    const [x, y] = [hash2(k, what, seed + 11) * N, hash2(k, what, seed + 13) * N];
    if (!where(texel(x, y), x, y)) continue;
    const r = lerp(size[0], size[1], hash2(k, what, seed + 17) ** 2);
    const lit = 0.72 + 0.5 * hash2(k, what, seed + 19);
    about(x, y, r, (i, dx, dy) => {
      const q = Math.hypot(dx, dy) / r;
      if (q > 0.7 + 0.4 * hash2(i, k, seed)) return;
      const l = lit * (1.1 - 0.45 * q) * (0.78 + 0.44 * hash2(i, 3, seed + k));
      stain(t, i, [c[0] * l, c[1] * l, c[2] * l], 0.9);
      t.h[i] = Math.max(t.h[i], h * (1 - 0.6 * q * q));
    });
  }
}

/** A nail's head at (x, y), its rust run down the wood under it by `run` texels. */
export function nail(t: GroundTile, x: number, y: number, run: number, id: number, k = 0.45): void {
  if (run > 1) drip(t, x, y - 1, run, 2.2, [0.17, 0.095, 0.06], 0.6, id);
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
    const i = texel(x + dx, y + dy);
    shade(t, i, dx + dy === 2 ? k * 1.35 : k);
    t.h[i] -= 0.06;
  }
}

/**
 * The grain of wood `across` a board and `along` it, in texels, for board `id`: how bright (about 1), its long streaks, its fine ones and its
 * rings, wide where the saw met them flat.
 */
export function grain(across: number, along: number, id: number, tight = 1): number {
  const [far, near, bow] = [field(26, 2, 3), field(100, 5, 2), field(5, 2, 2)];
  const [sx, sy] = [(id * 53) & 255, (id * 97) & 255];
  const read = (f: Float32Array, x: number, y: number): number => f[((Math.floor(y) & 255) << 8) | (Math.floor(x) & 255)];
  const x = across + sx;
  const y = along + sy;
  const ring = across * 0.16 * tight + 2.6 * read(bow, x, y);
  const tri = Math.abs((ring % 1) * 2 - 1);
  return 0.76 + 0.2 * read(far, x, y) + 0.16 * read(near, x, y) + 0.14 * smooth(0.1, 0.9, tri);
}
/** Knots in a board: how much of one is at (across, along), 0..1, and how far the grain is pushed aside about it. */
export function knot(across: number, along: number, w: number, len: number, id: number): readonly [inside: number, push: number] {
  if (hash2(id, 1, 3607) > 0.55) return [0, 0];
  const [kx, ky, r] = [w * (0.25 + 0.5 * hash2(id, 2, 3607)), len * (0.15 + 0.7 * hash2(id, 3, 3607)), 1.6 + 1.6 * hash2(id, 4, 3607)];
  const [dx, dy] = [across - kx, (along - ky) * 0.55];
  const q = Math.hypot(dx, dy) / r;
  return [1 - smooth(0.7, 1.15, q), Math.sign(dx || 1) * 5 * Math.exp(-q * q * 0.35)];
}
