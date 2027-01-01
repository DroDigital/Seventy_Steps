/**
 * Bodies of four dimensions (2027-01-01; shapes4.ts), worked out and not drawn by hand: their points, the edges between those that are nearest, their faces. The cell of twenty-four, which has no
 * like in three dimensions; the tesseract, whose cells are eight cubes; the cells of sixteen and of five; and the duocylinder, a round within a round, whose two sides meet in a sheet that is flat in
 * four dimensions and a ring in three, here with the sheets that lie within each side of it. Each has its farthest point one from its middle. Also what of a four-dimensional bubble lies in our
 * space: a bubble there is, cut through, a round that swells from nothing and dwindles to nothing as it goes by. Pure: no Three.js.
 */

export type V4 = readonly [number, number, number, number];
/** Four rows of four. */
export type M4 = readonly [V4, V4, V4, V4];

export interface Body4 {
  points: readonly V4[];
  edges: readonly (readonly [number, number])[];
  faces: readonly (readonly number[])[]; // each the way round
}

const away = (a: V4, b: V4): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]);
const dot = (a: V4, b: V4): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];

/** The pairs of points that are nearest one another. */
function edgesOf(points: readonly V4[]): [number, number][] {
  let least = Infinity;
  for (let i = 1; i < points.length; i++) least = Math.min(least, away(points[0]!, points[i]!));
  const out: [number, number][] = [];
  points.forEach((a, i) => points.forEach((b, j) => {
    if (j > i && Math.abs(away(a, b) - least) < 1e-6) out.push([i, j]);
  }));
  return out;
}

/** The threes of points that are all edges to one another. */
function trianglesOf(points: readonly V4[], edges: readonly (readonly [number, number])[]): number[][] {
  const joined = new Set(edges.map(([a, b]) => a * points.length + b));
  const out: number[][] = [];
  for (const [a, b] of edges) for (let c = b + 1; c < points.length; c++) if (joined.has(a * points.length + c) && joined.has(b * points.length + c)) out.push([a, b, c]);
  return out;
}

/** The cell of twenty-four: 24 points, 96 edges, 96 triangles, 24 octahedra. */
export function cell24(): Body4 {
  const k = Math.SQRT1_2;
  const points: V4[] = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (const s of [-k, k]) for (const t of [-k, k]) points.push([0, 1, 2, 3].map((n) => (n === i ? s : n === j ? t : 0)) as unknown as V4);
  const edges = edgesOf(points);
  return { points, edges, faces: trianglesOf(points, edges) };
}

/** The cell of sixteen: 8 points, 24 edges, 32 triangles. */
export function cell16(): Body4 {
  const points: V4[] = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) points.push([0, 1, 2, 3].map((n) => (n === i ? s : 0)) as unknown as V4);
  const edges = edgesOf(points);
  return { points, edges, faces: trianglesOf(points, edges) };
}

/** The tesseract: 16 points, 32 edges, 24 squares, 8 cubes. */
export function cell8(): Body4 {
  const points = Array.from({ length: 16 }, (_, n): V4 => [n & 1 ? 0.5 : -0.5, n & 2 ? 0.5 : -0.5, n & 4 ? 0.5 : -0.5, n & 8 ? 0.5 : -0.5]);
  const faces: number[][] = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (let n = 0; n < 16; n++) {
    const [a, b] = [1 << i, 1 << j];
    if (!(n & a) && !(n & b)) faces.push([n, n | a, n | a | b, n | b]);
  }
  return { points, edges: edgesOf(points), faces };
}

/** The cell of five: 5 points, 10 edges, 10 triangles; the least there is. */
export function cell5(): Body4 {
  const [h, k] = [Math.sqrt(5) / 4, -0.25];
  const points: V4[] = [[h, h, h, k], [h, -h, -h, k], [-h, h, -h, k], [-h, -h, h, k], [0, 0, 0, 1]];
  const edges = edgesOf(points);
  return { points, edges, faces: trianglesOf(points, edges) };
}

/** The duocylinder: the sheet its two sides meet in, and one within each side, `many` by `many` squares each. It has no edge. */
export function duocylinder(many = 40, within = 0.42): Body4 {
  const points: V4[] = [];
  const faces: number[][] = [];
  for (const way of [Math.PI / 4, Math.PI / 4 - within, Math.PI / 4 + within]) {
    const first = points.length;
    const at = (a: number, b: number): number => first + (a % many) * many + (b % many);
    for (let a = 0; a < many; a++) for (let b = 0; b < many; b++) {
      const [u, v] = [(a / many) * Math.PI * 2, (b / many) * Math.PI * 2];
      points.push([Math.cos(way) * Math.cos(u), Math.cos(way) * Math.sin(u), Math.sin(way) * Math.cos(v), Math.sin(way) * Math.sin(v)]);
      faces.push([at(a, b), at(a + 1, b), at(a + 1, b + 1), at(a, b + 1)]);
    }
  }
  return { points, edges: [], faces };
}

/** Turned by `a` in the plane of the axes i and j. */
export function turn(i: number, j: number, a: number): M4 {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((k) => (r === k ? (r === i || r === j ? c : 1) : r === i && k === j ? -s : r === j && k === i ? s : 0))) as unknown as M4;
}
/** `a` after `b`. */
export const after = (a: M4, b: M4): M4 => a.map((row) => [0, 1, 2, 3].map((k) => row[0] * b[0][k]! + row[1] * b[1][k]! + row[2] * b[2][k]! + row[3] * b[3][k]!)) as unknown as M4;
export const turned = (m: M4, v: V4): V4 => [dot(m[0], v), dot(m[1], v), dot(m[2], v), dot(m[3], v)];

/** Where a point is seen in our space from `eye` away along the fourth way: what is nearer along that is larger. */
export function seenFrom(v: V4, eye: number): [number, number, number] {
  const k = eye / (eye - v[3]);
  return [v[0] * k, v[1] * k, v[2] * k];
}

/** A bubble of four dimensions: where its middle is, its four half axes, and the way it lies. */
export interface Bubble4 { at: V4; half: V4; lies: M4 }

/**
 * What of it lies in our space (where the fourth is 0) once all is turned by `m`: the middle of that ellipsoid, and the three columns that make it of a unit ball; or null where none of it does.
 * The bubble is the y with |D^-1 L^T (y - c)| <= 1; in our space that is a quadric of three, whose own middle and breadth are its square completed.
 */
export function sliceOf(b: Bubble4, m: M4): { at: [number, number, number]; cols: [number, number, number][]; share: number } | null {
  const c = turned(m, b.at);
  const r = after(m, b.lies); // its axes as columns
  const q = (i: number, j: number): number => [0, 1, 2, 3].reduce((sum, k) => sum + (r[i]![k]! * r[j]![k]!) / (b.half[k]! * b.half[k]!), 0);
  const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => q(i, j)));
  const side = [q(0, 3), q(1, 3), q(2, 3)];
  // A = G G^T
  const G = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) {
    let s = A[i]![j]!;
    for (let k = 0; k < j; k++) s -= G[i]![k]! * G[j]![k]!;
    G[i]![j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / G[j]![j]!;
  }
  // A^-1 side, by G and then by G^T
  const f = [0, 0, 0];
  for (let i = 0; i < 3; i++) f[i] = (side[i]! - (i > 0 ? G[i]![0]! * f[0]! : 0) - (i > 1 ? G[i]![1]! * f[1]! : 0)) / G[i]![i]!;
  const back = (v: readonly number[]): [number, number, number] => {
    const z = v[2]! / G[2]![2]!;
    const y = (v[1]! - G[2]![1]! * z) / G[1]![1]!;
    return [(v[0]! - G[1]![0]! * y - G[2]![0]! * z) / G[0]![0]!, y, z];
  };
  const w = -c[3];
  const left = 1 - w * w * (q(3, 3) - (f[0]! ** 2 + f[1]! ** 2 + f[2]! ** 2));
  if (left <= 1e-4) return null;
  const off = back(f);
  const big = Math.sqrt(left);
  const cols = [[big, 0, 0], [0, big, 0], [0, 0, big]].map(back); // (G^-T of each axis)
  return { at: [c[0] - w * off[0], c[1] - w * off[1], c[2] - w * off[2]], cols, share: big };
}
