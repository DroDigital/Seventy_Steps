/**
 * Cutting what is drawn (docs/IMPACT.md §5): a thing's own triangles, with the very texture, tint and light they are drawn with, sorted into
 * the boards, beams and skins it was modelled of, clipped to a cell, and closed again. What is a hollow skin in the model (a crate, a
 * cask, a jar) is given the thickness of its boards on the way (`shell`); what is solid (a post, a table's top) is cut through and its end
 * closed (`solid`), and where wood was torn and not sawn the end is ragged, and paler: fresh wood. Pure geometry: no scene, no physics.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { hash2 } from '../../core/rng';

/** Floats to a corner of a triangle: place, normal, uv, colour. */
export const CORNER = 11;
const FACE = CORNER * 3;
/** Triangles, `FACE` floats each. */
export type Tris = number[];

/** What lies on one side of a plane: n·p <= d. */
export interface Plane {
  n: readonly [number, number, number];
  d: number;
  /** Metres the wood is torn along the plane's way: absent, it is parted as it was joined. */
  torn?: number;
}
export const flip = (p: Plane): Plane => ({ n: [-p.n[0], -p.n[1], -p.n[2]], d: -p.d, torn: p.torn });

/** A mesh's triangles in the frame of what stands at `at`, turned by `yaw`. */
export function trisOf(geo: THREE.BufferGeometry, at: V3, yaw: number, corners?: ArrayLike<number>): Tris {
  const [pos, nor, uv, col] = [geo.getAttribute('position'), geo.getAttribute('normal'), geo.getAttribute('uv'), geo.getAttribute('color')];
  const [s, c] = [Math.sin(-yaw), Math.cos(-yaw)];
  const out: Tris = [];
  const list = corners ?? geo.index?.array;
  const count = list?.length ?? pos.count;
  for (let k = 0; k < count; k++) {
    const i = list ? list[k] : k;
    const [x, z, nx, nz] = [pos.getX(i) - at.x, pos.getZ(i) - at.z, nor?.getX(i) ?? 0, nor?.getZ(i) ?? 0];
    out.push(x * c + z * s, pos.getY(i) - at.y, -x * s + z * c, nx * c + nz * s, nor?.getY(i) ?? 1, -nx * s + nz * c, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0, col ? col.getX(i) : 1, col ? col.getY(i) : 1, col ? col.getZ(i) : 1);
  }
  return out;
}

const mm = (v: number): number => Math.round(v * 2000); // (half a millimetre)
/** A corner's place as one number: those of two triangles that meet there are the same. */
const keyAt = (t: ArrayLike<number>, k: number): number => ((mm(t[k]) + 16384) * 32768 + mm(t[k + 1]) + 16384) * 32768 + mm(t[k + 2]) + 16384;

/** The pieces it was modelled of: what hangs together by its corners. */
export function components(t: Tris): Tris[] {
  const parent: number[] = [];
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const ids = new Map<number, number>();
  const id = (k: number): number => {
    const key = keyAt(t, k);
    let i = ids.get(key);
    if (i === undefined) {
      ids.set(key, (i = parent.length));
      parent.push(i);
    }
    return i;
  };
  const firsts: number[] = [];
  for (let f = 0; f < t.length; f += FACE) {
    const [a, b, c] = [id(f), id(f + CORNER), id(f + 2 * CORNER)];
    parent[find(b)] = find(a);
    parent[find(c)] = find(a);
    firsts.push(a);
  }
  const out = new Map<number, Tris>();
  firsts.forEach((a, i) => {
    const root = find(a);
    let list = out.get(root);
    if (!list) out.set(root, (list = []));
    for (let k = i * FACE; k < (i + 1) * FACE; k++) list.push(t[k]);
  });
  return [...out.values()];
}

export interface Box { min: [number, number, number]; max: [number, number, number]; size: [number, number, number]; mid: [number, number, number] }
export function boxOf(t: Tris): Box {
  const [min, max]: [number, number, number][] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let k = 0; k < t.length; k += CORNER) for (let a = 0; a < 3; a++) {
    min[a] = Math.min(min[a], t[k + a]);
    max[a] = Math.max(max[a], t[k + a]);
  }
  return { min, max, size: [0, 1, 2].map((a) => max[a] - min[a]) as Box['size'], mid: [0, 1, 2].map((a) => (max[a] + min[a]) / 2) as Box['mid'] };
}

/** Calls `f` with each face's middle, its own normal (by its winding) and its area. */
export function eachFace(t: Tris, f: (from: number, mid: readonly [number, number, number], n: readonly [number, number, number], area: number) => void): void {
  for (let k = 0; k < t.length; k += FACE) {
    const [b, c] = [k + CORNER, k + 2 * CORNER];
    const u = [t[b] - t[k], t[b + 1] - t[k + 1], t[b + 2] - t[k + 2]];
    const v = [t[c] - t[k], t[c + 1] - t[k + 1], t[c + 2] - t[k + 2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-10) continue;
    f(k, [(t[k] + t[b] + t[c]) / 3, (t[k + 1] + t[b + 1] + t[c + 1]) / 3, (t[k + 2] + t[b + 2] + t[c + 2]) / 3], [n[0] / l, n[1] / l, n[2] / l], l / 2);
  }
}

export const face = (t: Tris, from: number): Tris => t.slice(from, from + FACE);

/** Metres over a plane. */
const over = (p: Plane, t: ArrayLike<number>, k = 0): number => p.n[0] * t[k] + p.n[1] * t[k + 1] + p.n[2] * t[k + 2] - p.d;

/** Where a point of a torn face lies along the plane's way: the same for both that were torn apart. */
function torn(p: Plane, at: ArrayLike<number>, k = 0): number {
  const [x, y, z] = [mm(at[k]), mm(at[k + 1]), mm(at[k + 2])];
  return (hash2(x + z * 7, y - z * 3, 5) - 0.5) * 2 * p.torn!;
}

/** Copies a corner. */
function put(out: Tris, t: ArrayLike<number>, k: number): void {
  for (let i = k; i < k + CORNER; i++) out.push(t[i]);
}
const near0 = (d: number): number => (d < 1e-5 && d > -1e-5 ? 0 : d);
const [AT, POLY, ON] = [[0, 0, 0], new Float64Array(CORNER * 4), [0, 0]]; // (one triangle's at a time: how far each of its corners is over the plane, what is left of it, and which corners of that lie in the plane)

/** The triangles on the near side of a plane; the edges it cut are pushed on `cut`, the two corners of each one after the other. */
function clip(t: Tris, p: Plane, cut: Tris): Tris {
  const out: Tris = [];
  for (let f = 0; f < t.length; f += FACE) {
    const [a, b, c] = [near0(over(p, t, f)), near0(over(p, t, f + CORNER)), near0(over(p, t, f + 2 * CORNER))];
    if (a <= 0 && b <= 0 && c <= 0) {
      for (let k = f; k < f + FACE; k++) out.push(t[k]);
      const [ab, bc, ca] = [a === 0 && b === 0 && c < 0, b === 0 && c === 0 && a < 0, c === 0 && a === 0 && b < 0]; // (an edge of it lies in the plane)
      if (ab || bc || ca) {
        put(cut, t, f + (ab ? 0 : bc ? CORNER : 2 * CORNER));
        put(cut, t, f + (ab ? CORNER : bc ? 2 * CORNER : 0));
      }
      continue;
    }
    if (a >= 0 && b >= 0 && c >= 0) continue;
    AT[0] = a;
    AT[1] = b;
    AT[2] = c;
    let [n, on] = [0, 0];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      const [k, l] = [f + i * CORNER, f + j * CORNER];
      if (AT[i] <= 0) {
        if (AT[i] === 0 && on < 2) ON[on++] = n;
        for (let q = 0; q < CORNER; q++) POLY[n * CORNER + q] = t[k + q];
        n++;
      }
      if (AT[i] * AT[j] < 0) {
        const [lo, hi, dl, dh] = AT[i] < AT[j] ? [k, l, AT[i], AT[j]] : [l, k, AT[j], AT[i]]; // (always from the same end, so that its neighbour finds the same point)
        const u = dl / (dl - dh);
        if (on < 2) ON[on++] = n;
        for (let q = 0; q < CORNER; q++) POLY[n * CORNER + q] = t[lo + q] + (t[hi + q] - t[lo + q]) * u;
        n++;
      }
    }
    for (let i = 2; i < n; i++) {
      put(out, POLY, 0);
      put(out, POLY, (i - 1) * CORNER);
      put(out, POLY, i * CORNER);
    }
    if (on === 2) { // along the way the face is wound: the one the outline leaves by comes first
      const turned = (ON[0] + 1) % n !== ON[1];
      put(cut, POLY, ON[turned ? 1 : 0] * CORNER);
      put(cut, POLY, ON[turned ? 0 : 1] * CORNER);
    }
  }
  return out;
}

/** Where all of a piece lies of a plane: 1 past it, -1 within it, 0 across it or against it. */
function sideOf(t: Tris, p: Plane): number {
  let [lo, hi] = [Infinity, -Infinity];
  for (let k = 0; k < t.length; k += CORNER) {
    const d = over(p, t, k);
    if (d < lo) lo = d;
    if (d > hi) hi = d;
    if (lo <= 1e-5 && hi >= -1e-5) return 0;
  }
  return lo > 1e-5 ? 1 : -1;
}

const PALE = 1.55; // what freshly torn wood is to the weathered face of it
const JOINT = 0.82; // ...and the dark edge of a board that lay against another

/** Moves what lies on a torn plane to where it tore. */
function tear(t: Tris, planes: readonly Plane[]): void {
  for (const p of planes) if (p.torn) for (let k = 0; k < t.length; k += CORNER) {
    if (Math.abs(over(p, t, k)) > 1e-4) continue;
    const by = torn(p, t, k) * (p.n[0] + p.n[1] * 1.7 + p.n[2] * 2.3 > 0 ? 1 : -1); // (the plane's own way, whichever side is asked)
    for (let a = 0; a < 3; a++) t[k + a] += p.n[a] * by;
  }
}

/** What `planes` leave of one face, on `out`: cut as the one polygon it is, so that it comes out in as few triangles as it can. */
function within(t: Tris, f: number, planes: readonly Plane[], out: Tris): void {
  let poly = t.slice(f, f + FACE);
  for (const p of planes) {
    const next: number[] = [];
    const n = poly.length / CORNER;
    for (let i = 0; i < n; i++) {
      const [k, l] = [i * CORNER, ((i + 1) % n) * CORNER];
      const [a, b] = [near0(over(p, poly, k)), near0(over(p, poly, l))];
      if (a <= 0) put(next, poly, k);
      if (a * b >= 0) continue;
      const [lo, hi, dl, dh] = a < b ? [k, l, a, b] : [l, k, b, a]; // (as in `clip`: always from the same end)
      const u = dl / (dl - dh);
      for (let q = 0; q < CORNER; q++) next.push(poly[lo + q] + (poly[hi + q] - poly[lo + q]) * u);
    }
    poly = next;
    if (poly.length < FACE) return;
  }
  for (let i = 2; i < poly.length / CORNER; i++) {
    put(out, poly, 0);
    put(out, poly, (i - 1) * CORNER);
    put(out, poly, i * CORNER);
  }
}

/** The part of a skin within `planes`, and nothing more: a sheet, as thin as it was drawn. */
export function sheet(t: Tris, planes: readonly Plane[]): Tris {
  const out: Tris = [];
  const crossed: Plane[] = [];
  const clean = planes.every((p) => !p.torn);
  for (let f = 0; f < t.length; f += FACE) {
    crossed.length = 0;
    let away = false;
    for (const p of planes) {
      const [a, b, c] = [over(p, t, f), over(p, t, f + CORNER), over(p, t, f + 2 * CORNER)];
      if (Math.min(a, b, c) > -1e-5) {
        away = true;
        break;
      }
      if (Math.max(a, b, c) > 1e-5) crossed.push(p);
    }
    if (away) continue;
    if (!crossed.length) {
      for (let k = f; k < f + FACE; k++) out.push(t[k]);
      continue;
    }
    if (clean) {
      within(t, f, crossed, out);
      continue;
    }
    let now = t.slice(f, f + FACE); // (where it tears, every corner the cuts leave on the way is a splinter's)
    for (const p of crossed) now = clip(now, p, []);
    for (const v of now) out.push(v);
  }
  return out;
}

/** A solid's part within `planes`, its cut ends closed. Null where nothing of it is there. */
export function solid(t: Tris, planes: readonly Plane[]): Tris | null {
  let now = t;
  const crossed: Plane[] = [];
  for (const p of planes) {
    const side = sideOf(t, p);
    if (side > 0) return null;
    if (side === 0) crossed.push(p);
  }
  for (const p of crossed) {
    const cut: Tris = [];
    now = clip(now, p, cut);
    if (!now.length) return null;
    if (cut.length) cap(cut, p, now);
  }
  if (now === t) return t.slice();
  tear(now, planes);
  return now;
}

/** The outlines a plane cut through a solid: each a round of corners (places in `cut`). Null where they do not close. */
function outlines(cut: Tris): number[][] | null {
  const from = new Map<number, number[]>();
  const edges = cut.length / (2 * CORNER);
  for (let e = 0; e < edges; e++) {
    const a = keyAt(cut, e * 2 * CORNER);
    if (a === keyAt(cut, (e * 2 + 1) * CORNER)) continue;
    from.get(a)?.push(e) ?? from.set(a, [e]);
  }
  const loops: number[][] = [];
  for (const start of from.keys()) for (let first = from.get(start)!.pop(); first !== undefined; first = from.get(start)!.pop()) {
    const loop = [first * 2 * CORNER];
    let at = keyAt(cut, (first * 2 + 1) * CORNER);
    while (at !== start) {
      const e = from.get(at)?.pop();
      if (e === undefined) return null;
      loop.push(e * 2 * CORNER);
      at = keyAt(cut, (e * 2 + 1) * CORNER);
    }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}

/** The end of a solid where a plane went through it, on `out`: within its outline (a frame's, a chest's, have a hollow in them); where it is torn, from its middle to each edge. */
function cap(cut: Tris, p: Plane, out: Tris): void {
  const edges = cut.length / (2 * CORNER);
  const mid = new Array<number>(CORNER).fill(0);
  for (let k = 0; k < cut.length; k++) mid[k % CORNER] += cut[k] / (2 * edges);
  const tint = p.torn ? PALE : JOINT;
  const [u, v] = axes(p.n);
  const grain = uvScale(cut);
  const light = [8, 9, 10].map((q) => Math.min(1, mid[q] * tint));
  const corner = (c: ArrayLike<number>, k = 0): void => {
    const [x, y, z] = [c[k] - mid[0], c[k + 1] - mid[1], c[k + 2] - mid[2]];
    out.push(
      c[k], c[k + 1], c[k + 2], p.n[0], p.n[1], p.n[2],
      mid[6] + (x * u[0] + y * u[1] + z * u[2]) * grain, mid[7] + (x * v[0] + y * v[1] + z * v[2]) * grain,
      light[0], light[1], light[2],
    );
  };
  const loops = p.torn ? null : outlines(cut);
  if (!loops) {
    for (let e = 0; e < cut.length; e += 2 * CORNER) {
      corner(mid);
      corner(cut, e + CORNER);
      corner(cut, e);
    }
    return;
  }
  const flat = loops.map((l) => l.map((k) => new THREE.Vector2(cut[k] * u[0] + cut[k + 1] * u[1] + cut[k + 2] * u[2], cut[k] * v[0] + cut[k + 1] * v[1] + cut[k + 2] * v[2])));
  const within = (i: number): number[] => flat.flatMap((f, j) => (i !== j && inside(flat[i][0], f) ? [j] : []));
  const deep = flat.map((_, i) => within(i));
  flat.forEach((contour, i) => {
    if (deep[i].length % 2) return; // (a hollow)
    const holes = flat.flatMap((_, j) => (deep[j].length === deep[i].length + 1 && deep[j].includes(i) ? [j] : []));
    const all = [...loops[i], ...holes.flatMap((j) => loops[j])];
    const at = [...contour, ...holes.flatMap((j) => flat[j])];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour.slice(), holes.map((j) => flat[j].slice()))) {
      const turn = (at[b].x - at[a].x) * (at[c].y - at[a].y) - (at[b].y - at[a].y) * (at[c].x - at[a].x); // (u, v and the plane's own way are a right hand)
      for (const k of turn > 0 ? [a, b, c] : [a, c, b]) corner(cut, all[k]);
    }
  });
}

function inside(q: THREE.Vector2, loop: readonly THREE.Vector2[]): boolean {
  let odd = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [a, b] = [loop[i], loop[j]];
    if (a.y > q.y !== b.y > q.y && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x) odd = !odd;
  }
  return odd;
}

function axes(n: readonly number[]): [readonly number[], readonly number[]] {
  const a = Math.abs(n[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0];
  const u = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]];
  const l = Math.hypot(u[0], u[1], u[2]);
  const w = u.map((x) => x / l);
  return [w, [n[1] * w[2] - n[2] * w[1], n[2] * w[0] - n[0] * w[2], n[0] * w[1] - n[1] * w[0]]];
}

/** Repeats of the texture to a metre, along the edges given two corners at a time. */
function uvScale(edges: Tris): number {
  let [uv, long] = [0, 0];
  for (let e = 0; e < edges.length; e += 2 * CORNER) {
    const b = e + CORNER;
    uv += Math.hypot(edges[b + 6] - edges[e + 6], edges[b + 7] - edges[e + 7]);
    long += Math.hypot(edges[b] - edges[e], edges[b + 1] - edges[e + 1], edges[b + 2] - edges[e + 2]);
  }
  return long > 1e-6 ? uv / long : 1;
}

/** Which way is into a piece at a place on its skin (a unit vector). */
export type Inward = readonly [number, number, number] | ((x: number, y: number, z: number) => readonly [number, number, number]);

/**
 * A skin's part within `planes`, made into the board, stave or shard it is the face of: a second face `thick` metres within it, and its edges
 * closed all round. `inward`: which way is in; absent, against the way the piece faces.
 */
export function shell(t: Tris, planes: readonly Plane[], thick: number, inward?: Inward): Tris | null {
  const now = sheet(t, planes);
  if (!now.length) return null;
  let into = inward;
  if (!into) {
    const n = [0, 0, 0];
    eachFace(now, (_, __, m, area) => m.forEach((v, a) => (n[a] += v * area)));
    const l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-9) return null;
    into = [-n[0] / l, -n[1] / l, -n[2] / l];
  }
  const way = typeof into === 'function' ? into : undefined;
  const one = way ? ([0, 0, 0] as const) : (into as readonly [number, number, number]);
  const deep = (c: ArrayLike<number>, k = 0): readonly [number, number, number] => way?.(c[k], c[k + 1], c[k + 2]) ?? one;
  const rims = rimOf(now).map(([a, b]) => {
    const isTorn = planes.some((p) => p.torn && Math.abs(over(p, now, a)) < 1e-4 && Math.abs(over(p, now, b)) < 1e-4);
    return { a: now.slice(a, a + CORNER), b: now.slice(b, b + CORNER), tint: isTorn ? PALE : JOINT };
  });
  const out = now.slice();
  // The face within, turned about.
  for (let f = 0; f < now.length; f += FACE) for (const i of [0, 2, 1]) {
    const k = f + i * CORNER;
    const d = deep(now, k);
    out.push(now[k] + d[0] * thick, now[k + 1] + d[1] * thick, now[k + 2] + d[2] * thick, -now[k + 3], -now[k + 4], -now[k + 5], now[k + 6], now[k + 7], now[k + 8] * 0.86, now[k + 9] * 0.86, now[k + 10] * 0.86);
  }
  for (const { a, b, tint } of rims) {
    const along = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [da, db] = [deep(a), deep(b)];
    const n = [along[2] * da[1] - along[1] * da[2], along[0] * da[2] - along[2] * da[0], along[1] * da[0] - along[0] * da[1]]; // (out of the piece)
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    const long = Math.hypot(along[0], along[1], along[2]) || 1;
    const [du, dv] = [(-(b[7] - a[7]) / long) * thick, ((b[6] - a[6]) / long) * thick];
    const c = (from: Tris, d?: readonly number[]): number[] => [
      from[0] + (d ? d[0] * thick : 0), from[1] + (d ? d[1] * thick : 0), from[2] + (d ? d[2] * thick : 0),
      n[0] / l, n[1] / l, n[2] / l, from[6] + (d ? du : 0), from[7] + (d ? dv : 0), Math.min(1, from[8] * tint), Math.min(1, from[9] * tint), Math.min(1, from[10] * tint),
    ];
    out.push(...c(b), ...c(a), ...c(a, da), ...c(b), ...c(a, da), ...c(b, db));
  }
  if (!way && planes.some((p) => p.torn)) tearShell(out, planes, one, thick);
  return out;
}

/** The edges of a sheet that one face alone has: its own rim, the two corners of each as that face is wound. */
function rimOf(t: Tris): [number, number][] {
  const ids = new Map<number, number>();
  const at = new Int32Array(t.length / CORNER);
  for (let k = 0; k < at.length; k++) {
    const key = keyAt(t, k * CORNER);
    let id = ids.get(key);
    if (id === undefined) ids.set(key, (id = ids.size));
    at[k] = id;
  }
  const open = new Map<number, [number, number] | null>();
  for (let c = 0; c < at.length; c++) {
    const next = c % 3 === 2 ? c - 2 : c + 1;
    if (at[c] === at[next]) continue;
    const key = Math.min(at[c], at[next]) * at.length + Math.max(at[c], at[next]);
    open.set(key, open.has(key) ? null : [c * CORNER, next * CORNER]);
  }
  return [...open.values()].filter((e): e is [number, number] => !!e);
}

/** As `tear`, for a shell: what lies on the plane over its thickness goes together. */
function tearShell(t: Tris, planes: readonly Plane[], into: readonly number[], thick: number): void {
  for (const p of planes) if (p.torn) {
    const lean = p.n[0] * into[0] + p.n[1] * into[1] + p.n[2] * into[2];
    for (let k = 0; k < t.length; k += CORNER) {
      const d = over(p, t, k);
      const deep = Math.abs(d) > 1e-4;
      if (deep && Math.abs(d - lean * thick) > 1e-4) continue;
      const at = deep ? [t[k] - into[0] * thick, t[k + 1] - into[1] * thick, t[k + 2] - into[2] * thick] : t;
      const by = torn(p, at, deep ? 0 : k) * (p.n[0] + p.n[1] * 1.7 + p.n[2] * 2.3 > 0 ? 1 : -1);
      for (let a = 0; a < 3; a++) t[k + a] += p.n[a] * by;
    }
  }
}

/** The room a closed piece takes up, cubic metres. */
export function volume(t: Tris): number {
  let v = 0;
  for (let f = 0; f < t.length; f += FACE) {
    const [b, c] = [f + CORNER, f + 2 * CORNER];
    v += t[f] * (t[b + 1] * t[c + 2] - t[b + 2] * t[c + 1]) - t[f + 1] * (t[b] * t[c + 2] - t[b + 2] * t[c]) + t[f + 2] * (t[b] * t[c + 1] - t[b + 1] * t[c]);
  }
  return v / 6;
}

/** The corners of a piece, each once, three floats each. */
export function points(t: Tris): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (let k = 0; k < t.length; k += CORNER) {
    const key = keyAt(t, k);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t[k], t[k + 1], t[k + 2]);
  }
  return out;
}
