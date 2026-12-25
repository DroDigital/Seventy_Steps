/**
 * Relief cut by code (2026-12-22): a picture of heights, 1 the face of the stone and 0 the deepest cut, in the texture's own texels (32 to
 * the metre, as all the world's stone has), drawn with shapes that swell from their edges as low relief does. Pure; the stone it is laid
 * on takes the light by it (shaders/emberLight.ts CARVED).
 */

export interface Relief {
  w: number;
  h: number;
  at: Float32Array; // row by row from the bottom
}

/** How far inside a shape a point is, in texels (negative outside), and the box it lies in. */
export interface Shape {
  (x: number, y: number): number;
  box: Box;
}
export type P = readonly [x: number, y: number];
type Box = readonly [x0: number, y0: number, x1: number, y1: number];

export const relief = (w: number, h: number, level = 1): Relief => ({ w, h, at: new Float32Array(w * h).fill(level) });

const shape = (box: Box, f: (x: number, y: number) => number): Shape => Object.assign(f, { box });
const long = (x: number, y: number): number => Math.sqrt(x * x + y * y); // (Math.hypot is ten times slower, and this is asked a million times)
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

function each(r: Relief, { box: [x0, y0, x1, y1] }: Shape, f: (i: number, x: number, y: number) => void): void {
  for (let y = Math.max(0, Math.floor(y0) - 2); y < Math.min(r.h, Math.ceil(y1) + 2); y++) for (let x = Math.max(0, Math.floor(x0) - 2); x < Math.min(r.w, Math.ceil(x1) + 2); x++) f(y * r.w + x, x + 0.5, y + 0.5);
}

/** Raises a shape out of what is there to `top`, over `round` texels from its edge. */
export function raise(r: Relief, s: Shape, top: number, round = 3): void {
  each(r, s, (i, x, y) => {
    const d = s(x, y);
    if (d > -0.5) r.at[i] = Math.max(r.at[i], r.at[i] + (top - r.at[i]) * smooth((d + 0.5) / round));
  });
}

/** Lays a shape over what is there: it swells from `low` to `top`, its edge drawn round by a line of the ground (so that one body reads before another). */
export function lay(r: Relief, s: Shape, low: number, top: number, round = 3): void {
  each(r, s, (i, x, y) => {
    const d = s(x, y);
    if (d > 0) r.at[i] = low + (top - low) * smooth((d + 0.6) / round);
    else if (d > -1.3) r.at[i] = Math.min(r.at[i], low * 0.8);
  });
}

/** Cuts a shape down to `depth`. */
export function cutIn(r: Relief, s: Shape, depth: number, round = 1): void {
  each(r, s, (i, x, y) => {
    const d = s(x, y);
    if (d > -0.5) r.at[i] = Math.min(r.at[i], r.at[i] + (depth - r.at[i]) * smooth((d + 0.5) / round));
  });
}

const about = (cx: number, cy: number, rx: number, ry = rx): Box => [cx - rx, cy - ry, cx + rx, cy + ry];
const around = (boxes: readonly Box[]): Box => [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];

export const disc = (cx: number, cy: number, rad: number, squash = 1): Shape => shape(about(cx, cy, rad, rad * squash), (x, y) => rad - long(x - cx, (y - cy) / squash));
export const hoop = (cx: number, cy: number, rad: number, half: number, squash = 1): Shape => shape(about(cx, cy, rad + half, (rad + half) * squash), (x, y) => half - Math.abs(long(x - cx, (y - cy) / squash) - rad));
export const bar = (x0: number, y0: number, x1: number, y1: number): Shape => shape([x0, y0, x1, y1], (x, y) => Math.min(x - x0, x1 - x, y - y0, y1 - y));

/** A limb from `a` to `b`, `r0` thick at one end and `r1` at the other. */
export function limb(a: P, b: P, r0: number, r1 = r0): Shape {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l2 = dx * dx + dy * dy || 1;
  return shape(around([about(a[0], a[1], r0), about(b[0], b[1], r1)]), (x, y) => {
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / l2));
    return r0 + (r1 - r0) * t - long(x - a[0] - dx * t, y - a[1] - dy * t);
  });
}

/** A line of limbs through points, thinning evenly along it. */
export function hoseOf(pts: readonly P[], r0: number, r1: number): Shape {
  const n = pts.length - 1;
  return anyOf(...Array.from({ length: n }, (_, i) => limb(pts[i], pts[i + 1], r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n)));
}

/** What is inside a closed line of corners (its distance to the nearest edge). */
export const plate = (pts: readonly P[]): Shape =>
  shape(around(pts.map((p) => about(p[0], p[1], 0))), (x, y) => {
    let inside = false;
    let best = Infinity;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay, bx, by] = [pts[i][0], pts[i][1], pts[j][0], pts[j][1]];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, long(x - ax - dx * t, y - ay - dy * t));
    }
    return inside ? best : -best;
  });

export const bothOf = (a: Shape, b: Shape): Shape =>
  shape([Math.max(a.box[0], b.box[0]), Math.max(a.box[1], b.box[1]), Math.min(a.box[2], b.box[2]), Math.min(a.box[3], b.box[3])], (x, y) => Math.min(a(x, y), b(x, y)));
export const anyOf = (...s: Shape[]): Shape => shape(around(s.map((f) => f.box)), (x, y) => {
  let most = -Infinity;
  for (const f of s) most = Math.max(most, f(x, y));
  return most;
});
export const without = (a: Shape, b: Shape): Shape => shape(a.box, (x, y) => Math.min(a(x, y), -b(x, y)));

/** Several reliefs in one picture, a texel of each one's edge kept round it; `at`: where each lies. `w` texels across, as high as a power of two takes. */
export function sheetOf<K extends string>(all: Readonly<Record<K, Relief>>, w: number): { w: number; h: number; data: Uint8Array<ArrayBuffer>; at: Record<K, { x: number; y: number; w: number; h: number }> } {
  const PAD = 4; // (so that a coarser copy of it, seen from afar, still takes nothing from its neighbour)
  const names = (Object.keys(all) as K[]).sort((a, b) => all[b].h - all[a].h);
  const at = {} as Record<K, { x: number; y: number; w: number; h: number }>;
  let [x, y, tall] = [0, 0, 0];
  for (const k of names) {
    const r = all[k];
    if (x + r.w + PAD * 2 > w) [x, y, tall] = [0, y + tall, 0];
    at[k] = { x: x + PAD, y: y + PAD, w: r.w, h: r.h };
    x += r.w + PAD * 2;
    tall = Math.max(tall, r.h + PAD * 2);
  }
  const h = 2 ** Math.ceil(Math.log2(y + tall));
  const data = new Uint8Array(w * h);
  for (const k of names) {
    const [r, p] = [all[k], at[k]];
    for (let v = -PAD; v < r.h + PAD; v++) for (let u = -PAD; u < r.w + PAD; u++) {
      const from = Math.min(r.h - 1, Math.max(0, v)) * r.w + Math.min(r.w - 1, Math.max(0, u));
      data[(p.y + v) * w + p.x + u] = Math.round(255 * Math.min(1, Math.max(0, r.at[from])));
    }
  }
  return { w, h, data, at };
}
