/**
 * Stains worked into the walls' own faces (2026-12-22). A stain had been an opaque sheet hung a few millimetres before its wall: two that
 * met lay at one depth and showed by turns as the eye moved, the wall's own relief came through at the same depth as others, and one that
 * crossed a niche hung over the opening. Here the panels of the wall it lies on are cut finer and their points coloured, each by all the
 * stains that reach it; nothing is laid before them, so a stain ends where the wall does, runs on through its joints and its relief, and
 * has nothing to fight. A panel beside a cut one takes the same points along the edge they share, so no crack opens between them.
 * `stainWalls` does it for a whole dungeon once every room's builder has said what it stained. Render only.
 */

import * as THREE from 'three';
import { stainAt, type Stain } from './wallWash';

/** Metres before its wall's face a stain may have been laid to be taken for that wall's. */
const REACH = 0.06;
/** Metres between the points of a stained panel, by the half-size of what stains it. */
const cellOf = (r: number): number => (r > 0.55 ? 0.25 : r > 0.22 ? 0.125 : 0.0625);
const EPS = 1e-4;

type Axis = 0 | 1 | 2;
/** A panel: four points square to the axes, `a` and `b` the two it runs along, `c` the one it looks along, its span on each; the stains that reach it and the lines it is cut by. */
interface Panel { q: number; a: Axis; b: Axis; c: Axis; at: number; a0: number; a1: number; b0: number; b1: number; on: Stain[]; as: number[]; bs: number[] }

/** Where a stain's middle lies along axis `a` of its wall, and which way its own breadth runs there. */
const lie = (s: Stain, a: Axis): [middle: number, way: number] => (a === 0 ? [s.x, s.along[0]] : [s.z, s.along[1]]);

/** The lines the stains ask for across (lo, hi), its ends with them. */
function linesOf(spans: readonly (readonly [at: number, r: number])[], lo: number, hi: number): number[] {
  const out = new Set<number>();
  for (const [at, r] of spans) {
    const step = cellOf(r);
    for (let k = Math.ceil(Math.max(at - r, lo) / step); k * step <= Math.min(at + r, hi); k++) out.add(k * step);
  }
  return [lo, ...[...out].filter((v) => v > lo + 0.02 && v < hi - 0.02).sort((x, y) => x - y), hi];
}

/** The straight line an edge lies on: along `axis`, at `u` and `v` of the other two (in x, y, z order). */
const lineKey = (axis: Axis, u: number, v: number): string => `${axis}:${Math.round(u * 1e4)},${Math.round(v * 1e4)}`;
const edgeKey = (p: Panel, along: 'a' | 'b', end: number): string => { // the edge of `p` that runs along its `along`, at `end` of its other
  const [axis, other] = along === 'a' ? [p.a, p.b] : [p.b, p.a];
  return other < p.c ? lineKey(axis, end, p.at) : lineKey(axis, p.at, end);
};

/** `g`, a wall's geometry, with those of `stains` that lie on it worked into its panels; `g` itself where none does. The ones it took are put in `taken`. */
export function stainWall(g: THREE.BufferGeometry, stains: readonly Stain[], taken?: Set<Stain>): THREE.BufferGeometry {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const near = stains.filter((s) => {
    const [rx, rz] = [Math.abs(s.along[0]) * s.rx + REACH, Math.abs(s.along[1]) * s.rx + REACH];
    return s.y + s.ry > min.y && s.y - s.ry < max.y && s.x + rx > min.x && s.x - rx < max.x && s.z + rz > min.z && s.z - rz < max.z;
  });
  if (!near.length) return g;
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
  const index = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i);
  const panels: Panel[] = [];
  const kept: number[] = []; // what is no panel, or is left as it is: by its first index, six at a time
  for (let q = 0; q + 5 < index.length; q += 6) {
    const f = panelAt(q, p, index);
    if (!f) { kept.push(q); continue; }
    const out = n.getComponent(index[q]!, f.c);
    if (f.c !== 1) f.on = near.filter((s) => {
      const off = ((f.c === 0 ? s.x : s.z) - f.at) * out;
      if (!((f.c === 0 ? s.out[0] : s.out[1]) * out > 0.999 && off > -0.002 && off < REACH)) return false;
      const [u, v] = [lie(s, f.a)[0], s.y];
      return Math.hypot((Math.min(Math.max(u, f.a0), f.a1) - u) / s.rx, (Math.min(Math.max(v, f.b0), f.b1) - v) / s.ry) < 1;
    });
    for (const s of f.on) taken?.add(s);
    panels.push(f);
  }
  const met = new Map<string, Set<number>>(); // the points of the cut panels along each line their edges lie on
  for (const f of panels) {
    f.as = linesOf(f.on.map((s) => [lie(s, f.a)[0], s.rx] as const), f.a0, f.a1);
    f.bs = linesOf(f.on.map((s) => [s.y, s.ry] as const), f.b0, f.b1);
    const put = (key: string, list: number[]): void => { if (list.length > 2) { const l = met.get(key) ?? met.set(key, new Set()).get(key)!; for (const v of list) l.add(v); } };
    for (const end of [f.b0, f.b1]) put(edgeKey(f, 'a', end), f.as);
    for (const end of [f.a0, f.a1]) put(edgeKey(f, 'b', end), f.bs);
  }
  if (!panels.some((f) => f.on.length)) return g;

  const names = Object.keys(g.attributes);
  const data = names.map((a) => g.getAttribute(a) as THREE.BufferAttribute);
  const w = new Weave(data, names.indexOf('color'));
  for (const f of panels) {
    const beside = (key: string, own: number[], lo: number, hi: number): number[] =>
      [...(met.get(key) ?? [])].filter((v) => v > lo + EPS && v < hi - EPS && !own.some((o) => Math.abs(o - v) < EPS)).sort((x, y) => x - y);
    const more = { // what those beside it have on each of its edges and it has not
      b0: beside(edgeKey(f, 'a', f.b0), f.as, f.a0, f.a1), b1: beside(edgeKey(f, 'a', f.b1), f.as, f.a0, f.a1),
      a0: beside(edgeKey(f, 'b', f.a0), f.bs, f.b0, f.b1), a1: beside(edgeKey(f, 'b', f.a1), f.bs, f.b0, f.b1),
    };
    if (!f.on.length && !Object.values(more).some((l) => l.length)) kept.push(f.q);
    else w.panel(f, more, p, index);
  }
  w.keep(kept, index);
  const made = new THREE.BufferGeometry();
  names.forEach((a, m) => made.setAttribute(a, new THREE.BufferAttribute(new (data[m]!.array.constructor as Float32ArrayConstructor)(w.out[m]!), data[m]!.itemSize, data[m]!.normalized)));
  made.setIndex(w.tris);
  made.userData = g.userData;
  return made;
}

/** The panel the two triangles at `q` make, if they make one square to the axes. */
function panelAt(q: number, p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, index: ArrayLike<number>): Panel | null {
  const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let k = 0; k < 6; k++) for (let e = 0; e < 3; e++) {
    const v = p.getComponent(index[q + k]!, e);
    [lo[e], hi[e]] = [Math.min(lo[e]!, v), Math.max(hi[e]!, v)];
  }
  const thin = ([0, 1, 2] as Axis[]).filter((e) => hi[e]! - lo[e]! < EPS);
  if (thin.length !== 1) return null;
  const c = thin[0]!;
  const [a, b]: [Axis, Axis] = c === 1 ? [0, 2] : c === 0 ? [2, 1] : [0, 1];
  let met = 0; // each point at a corner, and every corner met
  for (let k = 0; k < 6; k++) {
    const [u, v] = [p.getComponent(index[q + k]!, a), p.getComponent(index[q + k]!, b)];
    const [i, j] = [Math.abs(u - lo[a]!) < EPS ? 0 : Math.abs(u - hi[a]!) < EPS ? 1 : -1, Math.abs(v - lo[b]!) < EPS ? 0 : Math.abs(v - hi[b]!) < EPS ? 1 : -1];
    if (i < 0 || j < 0) return null;
    met |= 1 << (i + 2 * j);
  }
  return met === 15 ? { q, a, b, c, at: lo[c]!, a0: lo[a]!, a1: hi[a]!, b0: lo[b]!, b1: hi[b]!, on: [], as: [], bs: [] } : null;
}

type Edges = Record<'a0' | 'a1' | 'b0' | 'b1', number[]>;

/** The points and triangles of the wall made again. */
class Weave {
  readonly out: number[][];
  readonly tris: number[] = [];
  private count = 0;

  constructor(private readonly data: readonly THREE.BufferAttribute[], private readonly colour: number) {
    this.out = data.map(() => []);
  }

  /** What is left as it is, its shared points shared still. */
  keep(kept: readonly number[], index: ArrayLike<number>): void {
    const same = new Map<number, number>();
    for (const q of kept) for (let k = 0; k < 6; k++) {
      const i = index[q + k]!;
      let v = same.get(i);
      if (v === undefined) {
        same.set(i, v = this.count++);
        this.data.forEach((a, m) => { for (let e = 0; e < a.itemSize; e++) this.out[m]!.push(a.getComponent(i, e)); });
      }
      this.tris.push(v);
    }
  }

  /** A panel cut by its lines, with the points its neighbours have on its edges (`more`), and stained. */
  panel(f: Panel, more: Edges, p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, index: ArrayLike<number>): void {
    const at = (i: number): [number, number] => [p.getComponent(i, f.a), p.getComponent(i, f.b)];
    const corners = [[f.a0, f.b0], [f.a1, f.b0], [f.a0, f.b1], [f.a1, f.b1]].map(([u, v]) => {
      for (let k = 0; k < 6; k++) { const [x, y] = at(index[f.q + k]!); if (Math.abs(x - u!) < EPS && Math.abs(y - v!) < EPS) return index[f.q + k]!; }
      return index[f.q]!;
    });
    const [o, s, t] = [at(index[f.q]!), at(index[f.q + 1]!), at(index[f.q + 2]!)];
    const wound = (s[0] - o[0]) * (t[1] - o[1]) - (s[1] - o[1]) * (t[0] - o[0]) > 0;
    const made = new Map<string, number>();
    const point = (u: number, v: number): number => {
      const key = `${u},${v}`;
      let i = made.get(key);
      if (i !== undefined) return i;
      const [x, y] = [(u - f.a0) / (f.a1 - f.a0), (v - f.b0) / (f.b1 - f.b0)];
      const share = [(1 - x) * (1 - y), x * (1 - y), (1 - x) * y, x * y];
      this.data.forEach((d, m) => { for (let e = 0; e < d.itemSize; e++) this.out[m]!.push(corners.reduce((sum, k, j) => sum + d.getComponent(k, e) * share[j]!, 0)); });
      if (this.colour >= 0) this.stain(f, u, v);
      made.set(key, i = this.count++);
      return i;
    };
    const tri = (i: number, j: number, k: number): void => void this.tris.push(...(wound ? [i, j, k] : [i, k, j]));
    const [as, bs] = [f.as, f.bs];
    for (let r = 0; r + 1 < bs.length; r++) for (let c = 0; c + 1 < as.length; c++) {
      const [u0, u1, v0, v1] = [as[c]!, as[c + 1]!, bs[r]!, bs[r + 1]!];
      const within = (list: number[], lo: number, hi: number): number[] => list.filter((x) => x > lo && x < hi);
      const rim: [number, number][] = [ // its outline, round from its least corner, with what its neighbours have on it
        [u0, v0], ...(r === 0 ? within(more.b0, u0, u1) : []).map((u): [number, number] => [u, v0]),
        [u1, v0], ...(c + 2 === as.length ? within(more.a1, v0, v1) : []).map((v): [number, number] => [u1, v]),
        [u1, v1], ...(r + 2 === bs.length ? within(more.b1, u0, u1) : []).reverse().map((u): [number, number] => [u, v1]),
        [u0, v1], ...(c === 0 ? within(more.a0, v0, v1) : []).reverse().map((v): [number, number] => [u0, v]),
      ];
      const ids = rim.map(([u, v]) => point(u, v));
      if (ids.length === 4) { tri(ids[0]!, ids[1]!, ids[2]!); tri(ids[0]!, ids[2]!, ids[3]!); continue; }
      const mid = point((u0 + u1) / 2, (v0 + v1) / 2);
      ids.forEach((i, k) => tri(mid, i, ids[(k + 1) % ids.length]!));
    }
  }

  /** Colours the last point made, at (u, v) of its panel, by every stain that reaches it. */
  private stain(f: Panel, u: number, v: number): void {
    let [bare, sum, r, g, b] = [1, 0, 0, 0, 0];
    for (const s of f.on) {
      const [middle, way] = lie(s, f.a);
      const k = stainAt(s, ((u - middle) * way) / s.rx, (v - s.y) / s.ry);
      if (k <= 0) continue;
      bare *= 1 - k;
      sum += k;
      [r, g, b] = [r + s.stain[0] * k, g + s.stain[1] * k, b + s.stain[2] * k];
    }
    if (sum <= 0) return;
    const col = this.out[this.colour]!;
    const at = col.length - this.data[this.colour]!.itemSize;
    [r, g, b].forEach((c, m) => (col[at + m] = col[at + m]! * bare + (c / sum) * (1 - bare)));
  }
}

/** Works `stains` into the geometries of `walls` (each list's own replaced in place), a wall at a time; what no wall took is returned. */
export function* stainWalls(walls: THREE.BufferGeometry[][], stains: readonly Stain[]): Generator<void, Stain[]> {
  const taken = new Set<Stain>();
  if (stains.length) for (const list of walls) for (let i = 0; i < list.length; i++) {
    const g = list[i]!;
    const made = stainWall(g, stains, taken);
    if (made === g) continue;
    list[i] = made;
    yield;
  }
  return stains.filter((s) => !taken.has(s));
}
