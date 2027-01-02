/**
 * Outlines (2026-12-31, docs/CHAMBERS.md §3): every `Shape` an author may write, as a polygon wound one way, and what is asked of polygons after that:
 * whether a point is in one, how far it is from its edge, a line drawn inside or outside it at a distance, one cut to another, and floors with holes in them.
 *
 * **The winding.** A polygon goes clockwise as one looks down on it with +x to the right and -z up the page. In (x, z) its shoelace area is then positive, its
 * inside lies on the right hand of one who walks its edge on that page, and the way out of it across the edge a → b is `(b.z - a.z, a.x - b.x)`, made one long.
 *
 * **Measured to the middle of a side.** A round chamber "of 6 m" is a polygon whose sides, not its corners, are 6 m from the middle, with a side square to each axis: so a
 * doorway put at 6 m on the axis lies in the face of the wall.
 *
 * **Insets and cuts** are Clipper's (`clipper2-ts`), which knows what to do when a gallery is deeper than the apse it goes round, or a deck is drawn over a crooked wall: the
 * places where one's own first idea of an offset turns itself inside out. It counts in whole tenths of a millimetre, so the same plan always gives the same corners.
 *
 * **A cave's line** keeps to the corners its author drew, so that what is drawn beside it stays clear of it (a smooth curve *through* them, as it was at first, swells out between two far corners
 * by metres, and ran the first caves drawn for the game into their neighbours). Its corners are rounded; it is cut into pieces about a metre long, and each piece's end is moved in by a
 * noise that is a function of its place in the chamber alone: the same cave every time. Pure: no Three.js.
 */

import { differenceD, FillRule, inflatePathsD, intersectD, EndType, JoinType, unionD, type PathsD } from 'clipper2-ts';
import type { XZ } from '../../core/geom';
import { valueNoise } from '../../core/noise';
import { CHAMBER, type Shape, type UV } from '../../data/chambers';
import type { Rect } from '../worldMap';

/** A closed line of places in the world, clockwise seen from above (see above). */
export type Poly = readonly XZ[];

/** A floor with holes in it: `holes` are wound as outlines are (clockwise), each wholly inside `outer`. */
export interface Region {
  outer: Poly;
  holes: Poly[];
}

/** Where a frame of its own stands in the world: a chamber's, or a deck's in it. `sin` and `cos` are of its turn, clockwise seen from above. */
export interface Frame {
  x: number;
  z: number;
  sin: number;
  cos: number;
}

const DEG = Math.PI / 180;

export const frameAt = (x: number, z: number, degrees = 0): Frame => ({ x, z, sin: snap(Math.sin(degrees * DEG)), cos: snap(Math.cos(degrees * DEG)) });

/** A quarter turn is a quarter turn: a sine of 6e-17 would put a square wall a hair out of square. */
const snap = (v: number): number => (Math.abs(v) < 1e-12 ? 0 : Math.abs(Math.abs(v) - 1) < 1e-12 ? Math.sign(v) : v);

/** A place in a frame's own measures, in the world. */
export const toWorld = (f: Frame, u: number, v: number): XZ => ({ x: f.x + u * f.cos + v * f.sin, z: f.z + u * f.sin - v * f.cos });

/** A place in the world, in a frame's own measures. */
export function toFrame(f: Frame, x: number, z: number): [u: number, v: number] {
  const [dx, dz] = [x - f.x, z - f.z];
  return [dx * f.cos + dz * f.sin, dx * f.sin - dz * f.cos];
}

/** A frame standing in another: at (u, v) of it, turned `degrees` more. */
export function frameIn(f: Frame, at: UV, degrees = 0): Frame {
  const p = toWorld(f, at[0], at[1]);
  const [s, c] = [snap(Math.sin(degrees * DEG)), snap(Math.cos(degrees * DEG))];
  return { x: p.x, z: p.z, sin: snap(f.sin * c + f.cos * s), cos: snap(f.cos * c - f.sin * s) };
}

/** The game's yaw (0 faces +z) of a direction `degrees` clockwise from a frame's axis. */
export const yawIn = (f: Frame, degrees: number): number => {
  const a = Math.atan2(f.sin, f.cos) + degrees * DEG;
  return Math.atan2(Math.sin(a), -Math.cos(a));
};

/** The place `r` metres from (u, v) at `degrees` clockwise from the axis. */
export const around = (at: UV, r: number, degrees: number): UV => [at[0] + r * Math.sin(degrees * DEG), at[1] + r * Math.cos(degrees * DEG)];

/** Corners of a polygon of `n` sides whose sides' middles are at `first`, `first` + 360/n ... degrees, a unit from the middle. */
function sided(n: number, first: number): UV[] {
  const step = 360 / n;
  const r = 1 / Math.cos((step / 2) * DEG);
  return Array.from({ length: n }, (_, k) => around([0, 0], r, first + (k + 0.5) * step));
}

/** Twice the area of a line of (u, v), positive if it goes anticlockwise with v up the page. */
function turning(p: readonly UV[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [q, r] = [p[i]!, p[(i + 1) % p.length]!];
    a += q[0] * r[1] - r[0] * q[1];
  }
  return a;
}

const ROUND = { out: 3, in: 0.8 }; // metres on either side of a corner of a cave's line that its curve takes: where the rock goes back, and where it stands forward

/** A closed line along `points` with its corners rounded, cut into pieces of about `piece` metres. It leaves them nowhere, but for a hand's breadth about a corner that stands forward. */
function smooth(points: readonly UV[], piece: number): UV[] {
  const out: UV[] = [];
  const n = points.length;
  const hand = Math.sign(turning(points)) || 1;
  const corner = points.map((p, i) => {
    const [o, q] = [points[(i + n - 1) % n]!, points[(i + 1) % n]!];
    const forward = ((p[0] - o[0]) * (q[1] - p[1]) - (p[1] - o[1]) * (q[0] - p[0])) * hand < 0;
    const far = (to: UV): number => Math.hypot(to[0] - p[0], to[1] - p[1]) || 1;
    const d = Math.min(far(o) * 0.45, far(q) * 0.45, forward ? ROUND.in : ROUND.out);
    const toward = (to: UV): UV => [p[0] + ((to[0] - p[0]) * d) / far(to), p[1] + ((to[1] - p[1]) * d) / far(to)];
    return { from: toward(o), to: toward(q) };
  });
  for (let i = 0; i < n; i++) {
    const [p, c, next] = [points[i]!, corner[i]!, corner[(i + 1) % n]!];
    const bend = Math.max(2, Math.round((Math.hypot(c.from[0] - p[0], c.from[1] - p[1]) + Math.hypot(c.to[0] - p[0], c.to[1] - p[1])) / piece));
    for (let k = 0; k < bend; k++) {
      const [t, s] = [k / bend, 1 - k / bend];
      out.push([s * s * c.from[0] + 2 * s * t * p[0] + t * t * c.to[0], s * s * c.from[1] + 2 * s * t * p[1] + t * t * c.to[1]]);
    }
    const cuts = Math.max(1, Math.round(Math.hypot(next.from[0] - c.to[0], next.from[1] - c.to[1]) / piece));
    for (let k = 0; k < cuts; k++) out.push([c.to[0] + ((next.from[0] - c.to[0]) * k) / cuts, c.to[1] + ((next.from[1] - c.to[1]) * k) / cuts]);
  }
  return out;
}

/** The line moved in by up to twice `by` metres, each point against its own way out, by a noise of its place; less in a cave so narrow that it would close it. */
function roughen(line: readonly UV[], by: number): UV[] {
  const n = line.length;
  const turn = turning(line);
  const out = Math.sign(turn) || 1;
  const round = line.reduce((l, p, i) => l + Math.hypot(line[(i + 1) % n]![0] - p[0], line[(i + 1) % n]![1] - p[1]), 0);
  const most = Math.min(by, (0.07 * Math.abs(turn)) / round); // (twice an outline's area by its round: its breadth, if it is a long one)
  return line.map((p, i) => {
    const [a, b] = [line[(i + n - 1) % n]!, line[(i + 1) % n]!];
    const [du, dv] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(du, dv) || 1;
    const d = most * Math.min(0, valueNoise(p[0] * 0.43 + 71.3, p[1] * 0.43 - 12.9, 1931) * 1.3 + valueNoise(p[0] * 1.1, p[1] * 1.1, 407) * 0.7 - 2);
    return [p[0] + (dv / l) * out * d, p[1] - (du / l) * out * d];
  });
}

/** A cave's line. Where its rock would run into itself (the tail of a narrow one) it is hewn smoother. */
function hewn(points: readonly UV[], rough: number): UV[] {
  const line = smooth(points, CHAMBER.cavePiece);
  for (const by of [rough, rough / 2, rough / 4]) {
    const own = roughen(line, by);
    if (!crossing(own.map(([x, z]) => ({ x, z })))) return own;
  }
  return line;
}

/** How many sides a round wall has: so many that none is longer than a man and a half lying down, and a middle of one toward each quarter, where doorways are. */
const sidesFor = (r: number): number => Math.max(CHAMBER.sides, 4 * Math.ceil((2 * Math.PI * r) / CHAMBER.side / 4));

/** A shape's corners in its own frame, clockwise seen from above. */
export function shapePoints(s: Shape): UV[] {
  switch (s.kind) {
    case 'rect': {
      const [w, l] = [s.wide / 2, s.long / 2];
      const c = Math.min(s.cut ?? 0, w * 0.98, l * 0.98);
      if (c <= 0) return [[-w, l], [w, l], [w, -l], [-w, -l]];
      return [[-w + c, l], [w - c, l], [w, l - c], [w, -l + c], [w - c, -l], [-w + c, -l], [-w, -l + c], [-w, l - c]];
    }
    case 'round':
      return sided(s.sides ?? sidesFor(s.r), 0).map(([u, v]) => [u * s.r, v * s.r]);
    case 'oval':
      return sided(s.sides ?? sidesFor(Math.max(s.wide, s.long) / 2), 0).map(([u, v]) => [(u * s.wide) / 2, (v * s.long) / 2]);
    case 'ngon':
      return sided(s.n, 180).map(([u, v]) => [u * s.r, v * s.r]);
    case 'apse': {
      const n = s.sides ?? 11;
      const step = 180 / (n + 1);
      const [w, l] = [s.wide / 2, s.long / 2];
      const r = w / Math.cos((step / 2) * DEG);
      const far = Array.from({ length: n + 1 }, (_, k) => around([0, l - w], r, -90 + (k + 0.5) * step));
      if (s.at === 'both') return [...far, ...far.map(([u, v]): UV => [-u, -v])];
      return [...far, [w, -l], [-w, -l]];
    }
    case 'poly':
    case 'cave': {
      const own = s.kind === 'cave' ? hewn(s.points, s.rough ?? CHAMBER.rough) : [...s.points];
      return turning(own) > 0 ? own.reverse() : own;
    }
  }
}

/** A shape as an outline in the world, standing in the frame `f`. */
export const outlineOf = (s: Shape, f: Frame): Poly => shapePoints(s).map(([u, v]) => toWorld(f, u, v));

// What is asked of polygons.

export function areaOf(p: Poly): number {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j]!.x * p[i]!.z - p[i]!.x * p[j]!.z;
  return a / 2;
}

/** The same outline, clockwise whichever way it came. */
export const wound = (p: Poly): Poly => (areaOf(p) < 0 ? [...p].reverse() : p);

export function boxOf(p: Poly): Rect {
  const b: Rect = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
  for (const q of p) {
    b.x0 = Math.min(b.x0, q.x);
    b.z0 = Math.min(b.z0, q.z);
    b.x1 = Math.max(b.x1, q.x);
    b.z1 = Math.max(b.z1, q.z);
  }
  return b;
}

export const inBox = (b: Rect, x: number, z: number, by = 0): boolean => x >= b.x0 - by && x <= b.x1 + by && z >= b.z0 - by && z <= b.z1 + by;

export const boxesMeet = (a: Rect, b: Rect, by = 0): boolean => a.x0 - by < b.x1 && a.x1 + by > b.x0 && a.z0 - by < b.z1 && a.z1 + by > b.z0;

export function inside(p: Poly, x: number, z: number): boolean {
  let within = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = [p[i]!, p[j]!];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) within = !within;
  }
  return within;
}

export const insideRegion = (r: Region, x: number, z: number): boolean => inside(r.outer, x, z) && !r.holes.some((h) => inside(h, x, z));

/** The place on a polygon's edge nearest to a point. */
export interface OnEdge {
  edge: number; // from its corner `edge` to the next
  s: number; // metres along that edge
  x: number;
  z: number;
  d: number; // metres from the point
}

export function nearestOn(p: Poly, x: number, z: number): OnEdge {
  const best: OnEdge = { edge: 0, s: 0, x: 0, z: 0, d: Infinity };
  for (let i = 0; i < p.length; i++) {
    const [a, b] = [p[i]!, p[(i + 1) % p.length]!];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / l2)) : 0;
    const [qx, qz] = [a.x + dx * t, a.z + dz * t];
    const d = Math.hypot(x - qx, z - qz);
    if (d < best.d) Object.assign(best, { edge: i, s: t * Math.sqrt(l2), x: qx, z: qz, d });
  }
  return best;
}

/** Metres from a point to a polygon's edge: under 0 inside it, over 0 outside, as a fight's bound asks (data/arena.ts `ArenaCircle.gap`). */
export function gapTo(p: Poly, x: number, z: number): number {
  const { d } = nearestOn(p, x, z);
  return inside(p, x, z) ? -d : d;
}

/** The way out across an edge, one long. */
export function wayOut(p: Poly, edge: number): XZ {
  const [a, b] = [p[edge]!, p[(edge + 1) % p.length]!];
  const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: (b.z - a.z) / l, z: (a.x - b.x) / l };
}

/** Where a polygon crosses itself, if it does, or comes back on its own corner. */
export function crossing(p: Poly): XZ | null {
  const n = p.length;
  for (let i = 0; i < n; i++) {
    const [a, b] = [p[i]!, p[(i + 1) % n]!];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const hit = meet(a, b, p[j]!, p[(j + 1) % n]!);
      if (hit) return hit;
    }
  }
  return null;
}

/** Where two stretches of line meet, ends included; null if they do not, or lie along one another. */
export function meet(a: XZ, b: XZ, c: XZ, d: XZ): XZ | null {
  const [rx, rz, sx, sz] = [b.x - a.x, b.z - a.z, d.x - c.x, d.z - c.z];
  const k = rx * sz - rz * sx;
  if (Math.abs(k) < 1e-12) return null;
  const t = ((c.x - a.x) * sz - (c.z - a.z) * sx) / k;
  const u = ((c.x - a.x) * rz - (c.z - a.z) * rx) / k;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: a.x + rx * t, z: a.z + rz * t } : null;
}

/** The nearest that two polygons come to one another; 0 where they meet or lie one in the other. */
export function between(a: Poly, b: Poly): number {
  if (inside(a, b[0]!.x, b[0]!.z) || inside(b, a[0]!.x, a[0]!.z)) return 0;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) if (meet(a[i]!, a[(i + 1) % a.length]!, b[j]!, b[(j + 1) % b.length]!)) return 0;
  return Math.min(...a.map((p) => nearestOn(b, p.x, p.z).d), ...b.map((p) => nearestOn(a, p.x, p.z).d));
}

// Insets, unions and cuts.

const DIGITS = 4;
const path = (p: Poly): PathsD[number] => p.map((q) => ({ x: q.x, y: q.z }));
const line = (p: PathsD[number]): Poly => p.map((q) => ({ x: q.x, z: q.y }));

/** Clipper's answer as floors with holes: its outer lines go one way, its holes the other. Slivers under `least` square metres are dropped. */
function regions(paths: PathsD, least = 0.01): Region[] {
  const lines = paths.map(line);
  const out: Region[] = lines.filter((p) => areaOf(p) > least).map((outer) => ({ outer, holes: [] }));
  for (const h of lines) {
    if (areaOf(h) > -least) continue;
    const mine = out.filter((r) => r.outer.length && (inside(r.outer, h[0]!.x, h[0]!.z) || nearestOn(r.outer, h[0]!.x, h[0]!.z).d < 1e-3)).sort((a, b) => areaOf(a.outer) - areaOf(b.outer))[0];
    mine?.holes.push([...h].reverse());
  }
  return out;
}

/** An outline drawn `by` metres outside itself, or inside if `by` is under 0; its corners stay corners. Nothing where nothing is left. */
export const inset = (p: Poly, by: number): Region[] => regions(inflatePathsD([path(p)], by, JoinType.Miter, EndType.Polygon, 6, DIGITS));

/** What of `a` lies within `b`. */
export const within = (a: readonly Poly[], b: readonly Poly[]): Region[] => regions(intersectD(a.map(path), b.map(path), FillRule.NonZero, DIGITS));

/** What is left of `a` when `b` is taken from it. */
export const without = (a: readonly Poly[], b: readonly Poly[]): Region[] => regions(b.length ? differenceD(a.map(path), b.map(path), FillRule.NonZero, DIGITS) : unionD(a.map(path), FillRule.NonZero, DIGITS));

/** Regions as the lines Clipper takes back: the outer ones clockwise, the holes against it. */
export const linesOf = (r: readonly Region[]): Poly[] => r.flatMap((q) => [q.outer, ...q.holes.map((h) => [...h].reverse())]);
