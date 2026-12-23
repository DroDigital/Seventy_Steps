/**
 * Round 125, the rasterizer the leaf atlas is drawn with (render/textureFoliage.ts), drawn anew 2026-12-23: a cell is painted shape over shape,
 * as a painter lays them, at twice its texels each way, then taken down: a texel is there (alpha 1) where at least half of it was covered, and its
 * light the mean of what covered it, so every leaf, needle and blade keeps a hard edge, cut out where the mist shows through. A leaf is a leaf now
 * (`leaf`): its kind's own outline (render/groundPaint.ts LEAF_FORMS, the same the fallen ones have), folded along a pale midrib, veined, browner at
 * its rim and tip, and it lays a shade on what is under its edge, which is what gives a spray its depth. Beside the light each sample keeps how
 * warm it is (`warm`: a browned tip, a flower's heart), a turn of hue the vertex colour carries. Pure: no Three.js. Coordinates are 0..32 across a
 * cell whatever its texels, y up (the bottom of a cell is where a spray is held: its twig, or the root of a blade).
 */

import { LEAF_FORMS } from './groundPaint';

export const SPAN = 32; // a cell's width in the painters' own units

/** One cell being drawn: coverage, light and warmth at `sub` times its texels. */
export interface Canvas {
  readonly size: number; // texels a side
  readonly sub: number; // samples a texel a side
  readonly n: number; // samples a side
  readonly k: number; // samples a unit
  readonly cover: Uint8Array;
  readonly light: Float32Array;
  readonly warm: Float32Array;
  hue: number; // the warmth the next shape is laid with
}

export function canvas(size: number, sub = 2): Canvas {
  const n = size * sub;
  return { size, sub, n, k: n / SPAN, cover: new Uint8Array(n * n), light: new Float32Array(n * n), warm: new Float32Array(n * n), hue: 0 };
}

/** The light a shape lays at a point, from where in the shape it is: `u` across it (-1..1), `v` along it (0..1). */
export type Shade = (u: number, v: number) => number;

/** Walks the samples within the box (x0, y0)-(x1, y1), in units: `see` is given each one's index and its place. */
function walk(c: Canvas, x0: number, y0: number, x1: number, y1: number, see: (i: number, x: number, y: number) => void): void {
  const [i0, i1] = [Math.max(0, Math.floor(x0 * c.k)), Math.min(c.n - 1, Math.ceil(x1 * c.k))];
  const [j0, j1] = [Math.max(0, Math.floor(y0 * c.k)), Math.min(c.n - 1, Math.ceil(y1 * c.k))];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) see(j * c.n + i, (i + 0.5) / c.k, (j + 0.5) / c.k);
}

const lay = (c: Canvas, i: number, light: number, warm = c.hue): void => {
  c.cover[i] = 1;
  c.light[i] = light;
  c.warm[i] = warm;
};

const STEPS = 96;
const outlines = new Map<string, Float32Array>();
/** A leaf kind's half-width at each step of its length, both sides: read off once. */
function outlineOf(kind: LeafKind): Float32Array {
  let o = outlines.get(kind);
  if (!o) {
    o = new Float32Array((STEPS + 1) * 2);
    for (let i = 0; i <= STEPS; i++) for (const s of [0, 1]) o[i * 2 + s] = Math.max(0, LEAF_FORMS[kind].form(i / STEPS, s ? 1 : -1)) || 0;
    outlines.set(kind, o);
  }
  return o;
}
export type LeafKind = keyof typeof LEAF_FORMS;

/** How a leaf is laid: its own tone, how far it is folded along its rib (one half lighter), how brown its rim and tip have gone (0..1), how it curves (units aside at its tip, a share of its length). */
export interface LeafLook {
  tone: number;
  fold?: number;
  brown?: number;
  bend?: number;
}

/** A leaf of `kind` from its stalk's end (x, y) along `angle` (radians from +y, clockwise), `len` long and `wid` wide at its widest. */
export function leaf(c: Canvas, x: number, y: number, angle: number, len: number, wid: number, kind: LeafKind, { tone, fold = 0.1, brown = 0, bend = 0 }: LeafLook): void {
  const [s, co] = [Math.sin(angle), Math.cos(angle)];
  const [form, half, veins] = [outlineOf(kind), wid / 2, LEAF_FORMS[kind].veins];
  const [ex, ey] = [x + s * len, y + co * len];
  const pad = half + Math.abs(bend) * len + 0.5;
  const rib = Math.max(0.13, 0.55 / c.k * 1.4);
  const hue = c.hue;
  walk(c, Math.min(x, ex) - pad, Math.min(y, ey) - pad, Math.max(x, ex) + pad, Math.max(y, ey) + pad, (i, px, py) => {
    const [dx, dy] = [px - x, py - y];
    const v = (dx * s + dy * co) / len;
    if (v < 0 || v > 1) return;
    const across = dx * co - dy * s - bend * len * v * v;
    const side = across < 0 ? 0 : 1;
    const most = half * form[Math.round(v * STEPS) * 2 + side];
    const a = Math.abs(across);
    if (a > most) {
      if (a < most + 0.45 && c.cover[i]) c.light[i] *= 0.68; // the shade under its edge
      return;
    }
    const q = a / Math.max(most, 1e-3);
    const run = v * veins - (a / Math.max(half, 1e-3)) * 0.8 + 0.35;
    const vein = run - Math.floor(run) < 0.2 ? 1.1 : 0.98;
    const old = brown * Math.min(1, Math.max(0, (q - 0.62) * 2.4) + Math.max(0, (v - 0.7) * 2.6));
    const l = tone * (a < rib ? 1.22 : vein) * (1 + (side ? fold : -fold)) * (0.84 + 0.22 * v) * (1 - 0.16 * q * q) * (1 - 0.32 * old);
    lay(c, i, l, hue + 1.1 * old);
  });
}

/** A stroke from (x0, y0) to (x1, y1), `w0` wide at its start and `w1` at its end (a needle, a twig, a blade); `cast`: it shades what lies under its edge. */
export function stroke(c: Canvas, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, shade: Shade, cast = 0): void {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const len2 = Math.max(dx * dx + dy * dy, 1e-6);
  const pad = Math.max(w0, w1) / 2 + cast + 0.1;
  walk(c, Math.min(x0, x1) - pad, Math.min(y0, y1) - pad, Math.max(x0, x1) + pad, Math.max(y0, y1) + pad, (i, px, py) => {
    const t = Math.min(1, Math.max(0, ((px - x0) * dx + (py - y0) * dy) / len2));
    const [cx, cy] = [px - x0 - dx * t, py - y0 - dy * t];
    const half = (w0 + (w1 - w0) * t) / 2;
    const d = Math.sqrt(cx * cx + cy * cy);
    if (d > half) {
      if (d < half + cast && c.cover[i]) c.light[i] *= 0.72;
      return;
    }
    const side = cx * dy - cy * dx < 0 ? -1 : 1; // (left of it, or right)
    lay(c, i, shade(half > 0 ? (side * d) / half : 0, t));
  });
}

/** A round blot about (x, y), `r` across its half (a berry, a node, a seed): lit as a ball is, from above. */
export function blot(c: Canvas, x: number, y: number, r: number, shade: Shade): void {
  walk(c, x - r - 0.4, y - r - 0.4, x + r + 0.4, y + r + 0.4, (i, px, py) => {
    const d = Math.hypot(px - x, py - y) / r;
    if (d <= 1) lay(c, i, shade(d, 0.5 + (0.5 * (py - y)) / r));
    else if (c.cover[i] && d < 1 + 0.35 / r) c.light[i] *= 0.75;
  });
}

/** A shape about (x, y) whose reach at each bearing θ (from +y, clockwise, turned by `angle`) is `reach(θ)`; `shade` is given its share of that reach, and θ itself (a maple's hand, a flower's face). */
export function polar(c: Canvas, x: number, y: number, r: number, angle: number, reach: (t: number) => number, shade: (d: number, t: number) => number, warm: (d: number, t: number) => number = () => c.hue): void {
  walk(c, x - r - 0.5, y - r - 0.5, x + r + 0.5, y + r + 0.5, (i, px, py) => {
    const [dx, dy] = [px - x, py - y];
    const d = Math.sqrt(dx * dx + dy * dy);
    let t = Math.atan2(dx, dy) - angle;
    t -= Math.round(t / (Math.PI * 2)) * Math.PI * 2;
    const most = r * reach(t);
    if (d <= most) lay(c, i, shade(d / Math.max(most, 1e-4), t), warm(d / Math.max(most, 1e-4), t));
    else if (c.cover[i] && d < most + 0.45) c.light[i] *= 0.68;
  });
}

/** A path drawn as strokes through its points, tapering from `w0` to `w1`; `cast`: the whole of it shades what lies under its edge, once, before any of it is laid. */
export function path(c: Canvas, pts: readonly (readonly [number, number])[], w0: number, w1: number, shade: Shade, cast = 0): void {
  const n = pts.length - 1;
  const each = (see: (a: readonly [number, number], b: readonly [number, number], t0: number, t1: number) => void): void => {
    for (let k = 0; k < n; k++) see(pts[k], pts[k + 1], k / n, (k + 1) / n);
  };
  if (cast) {
    const under = new Set<number>();
    each(([x0, y0], [x1, y1], t0) => {
      const [dx, dy] = [x1 - x0, y1 - y0];
      const len2 = Math.max(dx * dx + dy * dy, 1e-6);
      const reach = (w0 + (w1 - w0) * t0) / 2 + cast;
      walk(c, Math.min(x0, x1) - reach, Math.min(y0, y1) - reach, Math.max(x0, x1) + reach, Math.max(y0, y1) + reach, (i, px, py) => {
        const t = Math.min(1, Math.max(0, ((px - x0) * dx + (py - y0) * dy) / len2));
        if (c.cover[i] && Math.hypot(px - x0 - dx * t, py - y0 - dy * t) < reach) under.add(i);
      });
    });
    for (const i of under) c.light[i] *= 0.72;
  }
  each(([x0, y0], [x1, y1], t0, t1) => stroke(c, x0, y0, x1, y1, w0 + (w1 - w0) * t0, w0 + (w1 - w0) * t1, (u, v) => shade(u, t0 + (t1 - t0) * v)));
}

/** Every sample of the box (x0, y0)-(x1, y1) covered, its light and warmth by where in the box it is (0..1 each way). */
export function sheet(c: Canvas, x0: number, y0: number, x1: number, y1: number, light: (u: number, v: number) => number, warm: (u: number, v: number) => number = () => 0): void {
  walk(c, x0, y0, x1 - 0.5 / c.k, y1 - 0.5 / c.k, (i, px, py) => {
    const [u, v] = [(px - x0) / (x1 - x0), (py - y0) / (y1 - y0)];
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) lay(c, i, light(u, v), warm(u, v));
  });
}

/** The cell taken down to its texels: alpha 255 where half a texel was covered, its light and warmth the mean of the samples that covered it. */
export function resolve(c: Canvas): { alpha: Uint8Array; light: Float32Array; warm: Float32Array } {
  const { size, sub, n } = c;
  const [alpha, light, warm] = [new Uint8Array(size * size), new Float32Array(size * size), new Float32Array(size * size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let [hits, sum, hot] = [0, 0, 0];
      for (let j = 0; j < sub; j++) {
        for (let i = 0; i < sub; i++) {
          const k = (y * sub + j) * n + x * sub + i;
          if (c.cover[k]) (hits++, (sum += c.light[k]), (hot += c.warm[k]));
        }
      }
      const at = y * size + x;
      alpha[at] = hits * 2 >= sub * sub ? 255 : 0;
      light[at] = hits ? sum / hits : 0;
      warm[at] = hits ? hot / hits : 0;
    }
  }
  return { alpha, light, warm };
}
