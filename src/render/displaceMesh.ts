/**
 * 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): what the near field (render/displaceField.ts) must know of a mesh once,
 * before any of it is drawn displaced. Pure: arrays in, arrays out, no Three.js.
 *  - Its vertices welded by what moves them (where they are, the way they face, their uv, their road and border shares): two triangles that
 *    share a welded edge are one smooth surface, a region, and are displaced alike along it.
 *  - Every edge two triangles meet at but do not share is a crease (two faces at an angle, as a wall's corner or a jamb: displaced, they are
 *    joined where their displaced planes cross) or, where the faces are near level with each other or folded back on themselves, a seam;
 *    an edge only one triangle has is open. Seams and open edges are pinned: nothing beside them moves; but for a sheet laid on another
 *    surface (a stain on a wall, an inlay), all of whose rim is open: laid by the same uv it goes in with what it lies on (render/displaceRoom.ts).
 *  - A region too thin for its form to be cut into it (a board's edge, a rod) is still: nothing of it moves, and its creases are pins.
 *  - Its triangles paired into faces of four sides where two make one (render/displaceTess.ts cuts them into rectangles: a long thin strip
 *    cut as two triangles would be as fine across as along); each side of a face says how finely it is cut: as the face, as a ridge (the
 *    edge of a solid, seen against what lies behind it), or not at all (held still from both sides: a straight line).
 *  - Grids of the faces, the creases and the pins, to find what is near a point.
 */

/** A mesh's arrays, as its BufferGeometry holds them; `matrix` (column-major, 16) carries them into the world; `deep`: how far its form sinks at the most (metres); `laid`: it is drawn nearer at a depth tie, as what lies on another surface is. */
export interface DisplaceSource {
  position: ArrayLike<number>;
  normal: ArrayLike<number>;
  uv: ArrayLike<number>;
  color?: ArrayLike<number> | null;
  colorSize?: number;
  splat?: ArrayLike<number> | null;
  edge?: ArrayLike<number> | null;
  /** What the wind bends: each vertex's lean at a gust's height (metres) and its own wind, four bytes (render/windKit.ts). */
  sway?: ArrayLike<number> | null;
  wind?: ArrayLike<number> | null;
  index?: ArrayLike<number> | null;
  matrix?: ArrayLike<number> | null;
  deep?: number;
  laid?: boolean;
  /** The form its uv reads and how it reads it (null: more than one, or none to be told by), and how many of its tiles a uv of one is, each way: two faces of one form go in alike where their uv are alike. */
  form?: string | null;
  tile?: readonly [number, number];
}

/** How a side of a face is cut: as finely as the face, as a ridge, or as one straight line. */
export const SIDE_FACE = 0;
export const SIDE_RIDGE = 1;
export const SIDE_STRAIGHT = 2;

/** A crease's numbers: its ends a (then 1 on a ridge, 0 in a hollow) and b (then 0), each side's normal and texels' density, each side's uv at a and at b. */
export const CREASE_FLOATS = 24;

/** What is found near a point: cells of `size` metres, each a chain of the things that touch it. */
export interface Grid {
  size: number;
  heads: Map<number, number>;
  id: number[];
  next: number[];
}

export interface DisplaceAnalysis {
  /** The source's own word on it: how far its form sinks at the most, whether it is laid on another surface, whether it is the ground (what has roads: `splat`), what its uv reads. */
  deep: number;
  laid: boolean;
  ground: boolean;
  form: string | null;
  tile: readonly [number, number];
  /** Welded vertices: which place each stands at (a number for all that stand there, whatever they look like), world position, normal, uv, road share, border share, uv per metre. */
  place: Int32Array;
  pos: Float32Array;
  nrm: Float32Array;
  uv: Float32Array;
  splat: Float32Array;
  edge: Float32Array;
  dens: Float32Array;
  /** The source's colours (rgb, by its own vertex), or null. */
  color: Float32Array | null;
  /** What the wind does with each of the source's vertices (`packBend`), or null: it stands still. */
  bend: Uint32Array | null;
  /** Faces, four welded vertices each, their front the way the GPU finds it (a triangle's last corner is its first again), and four source vertices (for the colour). */
  count: number;
  faces: Uint32Array;
  orig: Uint32Array;
  /** Each face's region, whether that is still, how much of the form's depth it may go in by how tightly it goes round, how each of its sides 0-1, 1-2, 2-3 and 3-0 is cut. */
  region: Int32Array;
  still: Uint8Array;
  most: Float32Array;
  sides: Uint8Array;
  /** The planes of a face's two triangles, facing its front (n, then how far along n they lie), and the ball it fills (centre, radius). */
  planes: Float32Array;
  ball: Float32Array;
  /** Creases (`CREASE_FLOATS` each) and the two regions each joins; pinned segments, six numbers each. */
  creases: Float32Array;
  creaseRegions: Int32Array;
  pins: Float32Array;
  faceGrid: Grid;
  creaseGrid: Grid;
  pinGrid: Grid;
  /** The world box the mesh fills: min xyz, max xyz. */
  box: Float64Array;
}

/** The cells the grids use (metres). */
export const FACE_CELL = 2;
export const SEG_CELL = 0.5;

const POS_Q = 1e4; // positions weld within a tenth of a millimetre
const N_EPS = 1e-3;
const UV_EPS = 1.5e-5;
const SHARE_EPS = 1e-3;
const CREASE_MIN = Math.cos((30 * Math.PI) / 180); // flatter than this: a seam
const CREASE_MAX = Math.cos((150 * Math.PI) / 180); // folded back further: a seam
const FOLD_MIN = Math.cos((25 * Math.PI) / 180); // two triangles folded further than this are no one face
const STILL_WIDTH = 0.04; // metres: a region less wide than this, or than twice its form's depth, is still
const GIRTH = 0.2; // what goes round (a limb, a post) is cut no deeper than this share of the radius it has there: a bough's bark is thinner than its trunk's
const STILL_DEPTH = 0.005; // metres: and a region that would go in less than this by its radius on the whole, a twig, is still
const STEP = 4096; // vertices or triangles read before the job yields
const KEY = 2 ** 22; // (an edge's number under its length, sorted as one)

// how an edge's triangles meet there (0: open, a seam or more than two)
const SMOOTH = 1;
const CREASED = 2;

/** a before b, by x, then y, then z. */
export function lexLess(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
  return ax < bx || (ax === bx && (ay < by || (ay === by && az < bz)));
}

/** A grid cell's key (cells wrap every 1024: a far collision only finds one more thing to test). */
export function cellKey(ix: number, iy: number, iz: number): number {
  return ((ix + 512) & 1023) * 1048576 + ((iy + 512) & 1023) * 1024 + ((iz + 512) & 1023);
}

/** The most a point's lean may be, as it is packed (metres). */
export const LEAN_MOST = 0.5;

/** What the wind does with a point in 32 bits: its lean at a gust's height (a byte of its square root: near a trunk's foot it is a millimetre), then the bytes of its plant's phase, its bough's reach and its bough's phase (what flutters, a leaf, has no form to be cut by). */
export function packBend(lean: number, plant: number, reach: number, bough: number): number {
  return (Math.round(Math.sqrt(Math.min(Math.max(lean, 0), LEAN_MOST) / LEAN_MOST) * 255) | (plant << 8) | (reach << 16) | (bough << 24)) >>> 0;
}

function bends(sway: ArrayLike<number>, wind: ArrayLike<number> | null, count: number): Uint32Array {
  const out = new Uint32Array(count);
  for (let v = 0; v < count; v++) out[v] = wind ? packBend(sway[v], wind[v * 4], wind[v * 4 + 1], wind[v * 4 + 3]) : packBend(sway[v], 0, 0, 0);
  return out;
}

const newGrid = (size: number): Grid => ({ size, heads: new Map(), id: [], next: [] });

function put(g: Grid, id: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
  const c = g.size;
  const i1 = Math.floor(x1 / c), j1 = Math.floor(y1 / c), k1 = Math.floor(z1 / c);
  for (let i = Math.floor(x0 / c); i <= i1; i++) {
    for (let j = Math.floor(y0 / c); j <= j1; j++) {
      for (let k = Math.floor(z0 / c); k <= k1; k++) {
        const key = cellKey(i, j, k);
        const head = g.heads.get(key) ?? -1;
        if (head >= 0 && g.id[head] === id) continue; // (a long segment put in piece by piece)
        g.heads.set(key, g.id.length);
        g.id.push(id);
        g.next.push(head);
      }
    }
  }
}

/** A segment put in its cells a metre at a time (one long and slanting would fill its whole box). */
function putSegment(g: Grid, id: number, s: Float32Array, a: number, b: number, pad: number): void {
  const dx = s[b] - s[a], dy = s[b + 1] - s[a + 1], dz = s[b + 2] - s[a + 2];
  const n = Math.max(Math.ceil(Math.sqrt(dx * dx + dy * dy + dz * dz)), 1);
  for (let i = 0; i < n; i++) {
    const x0 = s[a] + (dx * i) / n, y0 = s[a + 1] + (dy * i) / n, z0 = s[a + 2] + (dz * i) / n;
    const x1 = s[a] + (dx * (i + 1)) / n, y1 = s[a + 1] + (dy * (i + 1)) / n, z1 = s[a + 2] + (dz * (i + 1)) / n;
    put(g, id, Math.min(x0, x1) - pad, Math.min(y0, y1) - pad, Math.min(z0, z1) - pad, Math.max(x0, x1) + pad, Math.max(y0, y1) + pad, Math.max(z0, z1) + pad);
  }
}

const pow2 = (n: number): number => 2 ** Math.ceil(Math.log2(Math.max(n, 16)));
const nextSide = (h: number): number => (h % 3 === 2 ? h - 2 : h + 1);

function find(parent: Int32Array, i: number): number {
  while (parent[i] !== i) {
    parent[i] = parent[parent[i]];
    i = parent[i];
  }
  return i;
}

/** The inverse transpose of a matrix's turn and scale (column-major, nine: what carries a normal into the world under any scale), then its determinant. */
function normalMatrix(m: ArrayLike<number>): number[] {
  const [a, b, c, d, e, f, g, h, i] = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]; // columns (a b c), (d e f), (g h i)
  const det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e) || 1;
  // the cofactors, which are the inverse's transpose times det
  return [(e * i - f * h) / det, (f * g - d * i) / det, (d * h - e * g) / det, (c * h - b * i) / det, (a * i - c * g) / det, (b * g - a * h) / det, (b * f - c * e) / det, (c * d - a * f) / det, (a * e - b * d) / det, det];
}

function carry(src: DisplaceSource, world: Float32Array, wn: Float32Array, nm: number[] | null, from: number, to: number): void {
  const P = src.position, N = src.normal, m = src.matrix;
  for (let o = from * 3; o < to * 3; o += 3) {
    const x = P[o], y = P[o + 1], z = P[o + 2];
    let nx = N[o], ny = N[o + 1], nz = N[o + 2];
    if (m && nm) {
      world[o] = m[0] * x + m[4] * y + m[8] * z + m[12];
      world[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      world[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const ox = nx, oy = ny, oz = nz;
      nx = nm[0] * ox + nm[3] * oy + nm[6] * oz;
      ny = nm[1] * ox + nm[4] * oy + nm[7] * oz;
      nz = nm[2] * ox + nm[5] * oy + nm[8] * oz;
    } else {
      world[o] = x;
      world[o + 1] = y;
      world[o + 2] = z;
    }
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    wn[o] = nx / l;
    wn[o + 1] = ny / l;
    wn[o + 2] = nz / l;
  }
}

/** The weld: a position's number for each vertex, then a shape's (position, normal, uv, shares) within it. */
interface Weld {
  heads: Int32Array; // hash -> position
  posNext: Int32Array;
  posFirst: Int32Array; // position -> the vertex that began it
  posShape: Int32Array; // position -> the last shape begun there
  shapeNext: Int32Array;
  shapeFirst: Int32Array; // shape -> the vertex that began it
  shapePos: Int32Array;
  shapeOf: Int32Array; // vertex -> shape
  positions: number;
  shapes: number;
}

function weld(w: Weld, src: DisplaceSource, world: Float32Array, wn: Float32Array, from: number, to: number): void {
  const { heads, posNext, posFirst, posShape, shapeNext, shapeFirst, shapePos, shapeOf } = w;
  const mask = heads.length - 1;
  const uv = src.uv, splat = src.splat, edge = src.edge;
  for (let v = from; v < to; v++) {
    const qx = Math.round(world[v * 3] * POS_Q), qy = Math.round(world[v * 3 + 1] * POS_Q), qz = Math.round(world[v * 3 + 2] * POS_Q);
    let h = Math.imul(qx, 73856093) ^ Math.imul(qy, 19349663) ^ Math.imul(qz, 83492791);
    h = (h ^ (h >>> 15)) & mask;
    let p = heads[h];
    while (p >= 0) {
      const u = posFirst[p] * 3;
      if (Math.round(world[u] * POS_Q) === qx && Math.round(world[u + 1] * POS_Q) === qy && Math.round(world[u + 2] * POS_Q) === qz) break;
      p = posNext[p];
    }
    if (p < 0) {
      p = w.positions++;
      posFirst[p] = v;
      posShape[p] = -1;
      posNext[p] = heads[h];
      heads[h] = p;
    }
    let s = posShape[p];
    while (s >= 0) {
      const u = shapeFirst[s];
      if (Math.abs(wn[u * 3] - wn[v * 3]) < N_EPS && Math.abs(wn[u * 3 + 1] - wn[v * 3 + 1]) < N_EPS && Math.abs(wn[u * 3 + 2] - wn[v * 3 + 2]) < N_EPS
        && Math.abs(uv[u * 2] - uv[v * 2]) < UV_EPS && Math.abs(uv[u * 2 + 1] - uv[v * 2 + 1]) < UV_EPS
        && (!splat || Math.abs(splat[u] - splat[v]) < SHARE_EPS) && (!edge || Math.abs(edge[u] - edge[v]) < SHARE_EPS)) break;
      s = shapeNext[s];
    }
    if (s < 0) {
      s = w.shapes++;
      shapeFirst[s] = v;
      shapePos[s] = p;
      shapeNext[s] = posShape[p];
      posShape[p] = s;
    }
    shapeOf[v] = s;
  }
}

/** The sides of the triangles gathered by the two positions they join: `heads` hashes an edge to its first side, `mate` chains the rest, `many` counts them at the first. */
function gatherSides(tris: Uint32Array, shapePos: Int32Array, heads: Int32Array, slot: Int32Array, mate: Int32Array, many: Uint8Array, from: number, to: number): void {
  const mask = heads.length - 1;
  for (let h = from; h < to; h++) {
    const p0 = shapePos[tris[h]], p1 = shapePos[tris[nextSide(h)]];
    const lo = p0 < p1 ? p0 : p1, hi = p0 < p1 ? p1 : p0;
    let k = Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca77);
    k = (k ^ (k >>> 15)) & mask;
    let e = heads[k];
    while (e >= 0) {
      const q0 = shapePos[tris[e]], q1 = shapePos[tris[nextSide(e)]];
      if ((q0 < q1 ? q0 : q1) === lo && (q0 < q1 ? q1 : q0) === hi) break;
      e = slot[e];
    }
    if (e < 0) {
      slot[h] = heads[k];
      heads[k] = h;
      many[h] = 1;
    } else {
      mate[h] = mate[e];
      mate[e] = h;
      if (many[e] < 255) many[e]++;
    }
  }
}

/** Whether triangle `g` lies behind the plane through vertex `s` facing `n` (at `o`): beside an edge the two share there, they make a ridge. */
function behind(pos: Float32Array, tris: Uint32Array, g: number, s: number, n: ArrayLike<number>, o: number): boolean {
  let d = 0;
  for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) d += (pos[tris[g * 3 + k] * 3 + c] - pos[s * 3 + c]) * n[o + c];
  return d < 0;
}

/** Whether triangles t (sides h, h1, h2) and u, which share side h (x to y), make one convex face of four x, d, y, c with one uv mapping (h2, g2: the sides that begin at c and at d). */
function convexPair(pos: Float32Array, uv: Float32Array, tris: Uint32Array, tn: Float32Array, h: number, t: number, u: number, h2: number, g2: number): boolean {
  if (tn[t * 3] * tn[u * 3] + tn[t * 3 + 1] * tn[u * 3 + 1] + tn[t * 3 + 2] * tn[u * 3 + 2] < FOLD_MIN) return false;
  const nx = tn[t * 3] + tn[u * 3], ny = tn[t * 3 + 1] + tn[u * 3 + 1], nz = tn[t * 3 + 2] + tn[u * 3 + 2];
  const x = tris[h], y = tris[nextSide(h)], c = tris[h2], d = tris[g2];
  // at x and at y the two triangles' corners together turn less than about 170 degrees
  const turns = (o: number, p: number, q: number): boolean => { // from o, p to q about the normal
    const ax = pos[p * 3] - pos[o * 3], ay = pos[p * 3 + 1] - pos[o * 3 + 1], az = pos[p * 3 + 2] - pos[o * 3 + 2];
    const bx = pos[q * 3] - pos[o * 3], by = pos[q * 3 + 1] - pos[o * 3 + 1], bz = pos[q * 3 + 2] - pos[o * 3 + 2];
    const s = (ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz;
    return s > 0.34 * Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz));
  };
  if (!turns(x, d, c) || !turns(y, c, d)) return false;
  // d's uv as t's own mapping would have it there
  const ex = pos[y * 3] - pos[x * 3], ey = pos[y * 3 + 1] - pos[x * 3 + 1], ez = pos[y * 3 + 2] - pos[x * 3 + 2];
  const fx = pos[c * 3] - pos[x * 3], fy = pos[c * 3 + 1] - pos[x * 3 + 1], fz = pos[c * 3 + 2] - pos[x * 3 + 2];
  const wx = pos[d * 3] - pos[x * 3], wy = pos[d * 3 + 1] - pos[x * 3 + 1], wz = pos[d * 3 + 2] - pos[x * 3 + 2];
  const ee = ex * ex + ey * ey + ez * ez, ef = ex * fx + ey * fy + ez * fz, ff = fx * fx + fy * fy + fz * fz;
  const we = wx * ex + wy * ey + wz * ez, wf = wx * fx + wy * fy + wz * fz;
  const det = ee * ff - ef * ef;
  if (det <= 0) return false;
  const p = (we * ff - wf * ef) / det, q = (wf * ee - we * ef) / det;
  const du = uv[x * 2] + p * (uv[y * 2] - uv[x * 2]) + q * (uv[c * 2] - uv[x * 2]) - uv[d * 2];
  const dv = uv[x * 2 + 1] + p * (uv[y * 2 + 1] - uv[x * 2 + 1]) + q * (uv[c * 2 + 1] - uv[x * 2 + 1]) - uv[d * 2 + 1];
  return Math.abs(du) < 1 / 48 && Math.abs(dv) < 1 / 48; // (a texel and a third)
}

/** Metres: a triangle no wider faces whichever way the rounding of its corners has it, over on its back as soon as not (2026-12-29). */
export const SLIVER = 2e-4;

/** The way a sliver faces, by what its corners' own normals say, into `tn` from `o` on (nothing, where they say nothing). */
function facing(nrm: Float32Array, a: number, b: number, c: number, tn: Float32Array, o: number): void {
  const x = nrm[a * 3] + nrm[b * 3] + nrm[c * 3], y = nrm[a * 3 + 1] + nrm[b * 3 + 1] + nrm[c * 3 + 1], z = nrm[a * 3 + 2] + nrm[b * 3 + 2] + nrm[c * 3 + 2];
  const l = Math.sqrt(x * x + y * y + z * z);
  if (l < 1e-6) return;
  tn[o] = x / l;
  tn[o + 1] = y / l;
  tn[o + 2] = z / l;
}

/** The mesh read, welded, its edges sorted and its faces made, a few thousand vertices or triangles a step (a sliced job: core/slicer.ts). */
export function* analyseMesh(src: DisplaceSource, segPad = 0.12): Generator<void, DisplaceAnalysis> {
  const count = Math.floor(src.position.length / 3);
  const deep = src.deep ?? 0.03;
  const nm = src.matrix ? normalMatrix(src.matrix) : null;
  const mirrored = !!nm && nm[9] < 0; // (three draws such a mesh the other way round: its triangles are turned over as they are read)
  const world = new Float32Array(count * 3);
  const wn = new Float32Array(count * 3);
  for (let v = 0; v < count; v += STEP) {
    carry(src, world, wn, nm, v, Math.min(v + STEP, count));
    yield;
  }
  const ints = (n: number, fill = 0): Int32Array => (fill ? new Int32Array(n).fill(fill) : new Int32Array(n));
  const w: Weld = {
    heads: ints(pow2(count * 1.5), -1), posNext: ints(count), posFirst: ints(count), posShape: ints(count), shapeNext: ints(count), shapeFirst: ints(count), shapePos: ints(count), shapeOf: ints(count), positions: 0, shapes: 0,
  };
  for (let v = 0; v < count; v += STEP) {
    weld(w, src, world, wn, v, Math.min(v + STEP, count));
    yield;
  }
  const shapes = w.shapes;
  const { shapeFirst, shapeOf } = w;
  const shapePos = w.shapePos.subarray(0, shapes);
  const pos = new Float32Array(shapes * 3);
  const nrm = new Float32Array(shapes * 3);
  const uv = new Float32Array(shapes * 2);
  const splat = new Float32Array(shapes);
  const edgeShare = new Float32Array(shapes);
  for (let s = 0; s < shapes; s++) {
    const v = shapeFirst[s], r = w.posFirst[shapePos[s]] * 3; // every shape at a position stands at the very same numbers: the faces of a corner meet exactly
    for (let c = 0; c < 3; c++) {
      pos[s * 3 + c] = world[r + c];
      nrm[s * 3 + c] = wn[v * 3 + c];
    }
    uv[s * 2] = src.uv[v * 2];
    uv[s * 2 + 1] = src.uv[v * 2 + 1];
    if (src.splat) splat[s] = src.splat[v];
    if (src.edge) edgeShare[s] = src.edge[v];
  }
  yield;

  // the triangles that have an area: the way they face, their size, and their texels a metre (the uv's area to the face's)
  const index = src.index;
  const total = Math.floor((index ? index.length : count) / 3);
  const tris = new Uint32Array(total * 3);
  const from = new Uint32Array(total * 3);
  const tn = new Float32Array(total * 3);
  const size = new Float32Array(total);
  const densSum = new Float32Array(shapes);
  const densCount = new Float32Array(shapes);
  let nt = 0;
  for (let t = 0; t < total; t++) {
    if ((t & (STEP - 1)) === STEP - 1) yield;
    const [i1, i2] = mirrored ? [t * 3 + 2, t * 3 + 1] : [t * 3 + 1, t * 3 + 2];
    const va = index ? index[t * 3] : t * 3, vb = index ? index[i1] : i1, vc = index ? index[i2] : i2;
    const a = shapeOf[va], b = shapeOf[vb], c = shapeOf[vc];
    if (shapePos[a] === shapePos[b] || shapePos[b] === shapePos[c] || shapePos[a] === shapePos[c]) continue;
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const area = Math.sqrt(cx * cx + cy * cy + cz * cz);
    if (area < 1e-9) continue;
    const o = nt * 3;
    tris[o] = a;
    tris[o + 1] = b;
    tris[o + 2] = c;
    from[o] = va;
    from[o + 1] = vb;
    from[o + 2] = vc;
    tn[o] = cx / area;
    tn[o + 1] = cy / area;
    tn[o + 2] = cz / area;
    if (area < SLIVER * Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz))) facing(nrm, a, b, c, tn, o);
    size[nt] = area / 2;
    const uvArea = Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1]));
    const d = Math.sqrt(uvArea / area);
    densSum[a] += d;
    densSum[b] += d;
    densSum[c] += d;
    densCount[a]++;
    densCount[b]++;
    densCount[c]++;
    nt++;
  }
  const dens = new Float32Array(shapes);
  for (let s = 0; s < shapes; s++) dens[s] = densCount[s] > 0 ? densSum[s] / densCount[s] : 0;
  yield;

  // the edges, and what the triangles make of each: one surface, a crease, or neither
  const half = nt * 3;
  const edgeHeads = ints(pow2(half), -1);
  const slot = ints(half);
  const mate = ints(half, -1);
  const many = new Uint8Array(half);
  for (let h = 0; h < half; h += STEP) {
    gatherSides(tris, shapePos, edgeHeads, slot, mate, many, h, Math.min(h + STEP, half));
    yield;
  }
  const len = (a: number, b: number): number => Math.sqrt((pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2);
  const parent = ints(nt);
  for (let t = 0; t < nt; t++) parent[t] = t;
  const meets = new Uint8Array(half); // by an edge's first side
  const mean = (s0: number, s1: number, out: number[]): void => { // the way a face looks along an edge
    const x = nrm[s0 * 3] + nrm[s1 * 3], y = nrm[s0 * 3 + 1] + nrm[s1 * 3 + 1], z = nrm[s0 * 3 + 2] + nrm[s1 * 3 + 2];
    const l = Math.sqrt(x * x + y * y + z * z) || 1;
    out[0] = x / l;
    out[1] = y / l;
    out[2] = z / l;
  };
  const na = [0, 0, 0], nb = [0, 0, 0];
  let joins = 0;
  for (let h = 0; h < half; h++) {
    if ((h & (STEP - 1)) === STEP - 1) yield;
    if (many[h] !== 2) continue;
    const g = mate[h];
    const a0 = tris[h], a1 = tris[nextSide(h)], b0 = tris[g], b1 = tris[nextSide(g)];
    if ((a0 === b1 && a1 === b0) || (a0 === b0 && a1 === b1)) {
      meets[h] = SMOOTH;
      joins++;
      const ra = find(parent, (h / 3) | 0), rb = find(parent, (g / 3) | 0);
      if (ra !== rb) parent[ra] = rb;
      continue;
    }
    mean(a0, a1, na);
    mean(b0, b1, nb);
    const c = na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2];
    if (c < CREASE_MIN && c > CREASE_MAX) meets[h] = CREASED;
  }
  const regionOf = ints(nt);
  for (let t = 0; t < nt; t++) regionOf[t] = find(parent, t);
  yield;

  // each region's width (twice its area to its rim) and how tightly it rounds (its ridges' turns to its area)
  const area = new Float64Array(nt), rim = new Float64Array(nt), round = new Float64Array(nt);
  const joined = new Uint8Array(nt); // regions something else of the mesh meets
  for (let t = 0; t < nt; t++) area[regionOf[t]] += size[t];
  for (let h = 0; h < half; h++) {
    if ((h & (STEP - 1)) === STEP - 1) yield;
    if (!many[h]) continue;
    const t = (h / 3) | 0;
    const l = len(tris[h], tris[nextSide(h)]);
    if (meets[h] === SMOOTH) {
      const g = (mate[h] / 3) | 0;
      const dot = tn[t * 3] * tn[g * 3] + tn[t * 3 + 1] * tn[g * 3 + 1] + tn[t * 3 + 2] * tn[g * 3 + 2];
      if (dot < 0.9999 && behind(pos, tris, g, tris[h], tn, t * 3)) round[regionOf[t]] += Math.acos(Math.max(dot, -1)) * l;
      continue;
    }
    for (let e = h; e >= 0; e = mate[e]) {
      const r = regionOf[(e / 3) | 0];
      rim[r] += l;
      if (many[h] > 1) joined[r] = 1;
    }
  }
  const stillRegion = new Uint8Array(nt);
  const thin = Math.max(STILL_WIDTH, 2 * deep);
  const girth = (t: number): number => (round[t] > 0 ? (GIRTH * area[t]) / round[t] : Infinity); // (metres it might go in, by its radius on the whole)
  for (let t = 0; t < nt; t++) if (regionOf[t] === t && (2 * area[t] < thin * rim[t] || girth(t) < Math.min(STILL_DEPTH, 2 * GIRTH * deep))) stillRegion[t] = 1;
  yield;

  // the creases and the pins, how each side is cut, and the edges two triangles may be paired over
  const cut = new Uint8Array(half);
  const creases: number[] = [];
  const creaseRegions: number[] = [];
  const pins: number[] = [];
  const pairs = new Float64Array(joins);
  let np = 0;
  for (let h = 0; h < half; h++) {
    if ((h & (STEP - 1)) === STEP - 1) yield;
    if (!many[h]) continue;
    const t = (h / 3) | 0;
    const s0 = tris[h], s1 = tris[nextSide(h)];
    if (meets[h] === SMOOTH) {
      if (stillRegion[regionOf[t]]) cut[h] = cut[mate[h]] = SIDE_STRAIGHT;
      pairs[np++] = (2 ** 30 - Math.round(Math.min(len(s0, s1), 1e5) * 1e3)) * KEY + (h % KEY); // (sorted: the longest first)
      continue;
    }
    if (meets[h] === CREASED) {
      const g = mate[h];
      const u = (g / 3) | 0;
      if (!stillRegion[regionOf[t]] && !stillRegion[regionOf[u]]) {
        const flip = !lexLess(pos[s0 * 3], pos[s0 * 3 + 1], pos[s0 * 3 + 2], pos[s1 * 3], pos[s1 * 3 + 1], pos[s1 * 3 + 2]); // (from its lesser end)
        const a0 = flip ? s1 : s0, a1 = flip ? s0 : s1;
        const g0 = tris[g], g1 = tris[nextSide(g)];
        const same = shapePos[g0] === shapePos[a0];
        const b0 = same ? g0 : g1, b1 = same ? g1 : g0;
        mean(a0, a1, na);
        mean(b0, b1, nb);
        const convex = behind(pos, tris, u, s0, na, 0);
        creases.push(
          pos[a0 * 3], pos[a0 * 3 + 1], pos[a0 * 3 + 2], convex ? 1 : 0, pos[a1 * 3], pos[a1 * 3 + 1], pos[a1 * 3 + 2], 0,
          na[0], na[1], na[2], 0.5 * (dens[a0] + dens[a1]), nb[0], nb[1], nb[2], 0.5 * (dens[b0] + dens[b1]),
          uv[a0 * 2], uv[a0 * 2 + 1], uv[a1 * 2], uv[a1 * 2 + 1], uv[b0 * 2], uv[b0 * 2 + 1], uv[b1 * 2], uv[b1 * 2 + 1],
        );
        creaseRegions.push(regionOf[t], regionOf[u]);
        cut[h] = cut[g] = convex ? SIDE_RIDGE : SIDE_FACE;
        continue;
      }
    }
    if (many[h] === 1 && src.laid && !joined[regionOf[t]] && !stillRegion[regionOf[t]]) continue; // (the rim of a sheet laid on another surface)
    let moves = false; // open, a seam, more than two faces, or beside a still one: a pin, where anything there would move
    for (let e = h; e >= 0; e = mate[e]) {
      cut[e] = SIDE_STRAIGHT;
      if (!stillRegion[regionOf[(e / 3) | 0]]) moves = true;
    }
    if (moves) pins.push(pos[s0 * 3], pos[s0 * 3 + 1], pos[s0 * 3 + 2], pos[s1 * 3], pos[s1 * 3 + 1], pos[s1 * 3 + 2]);
  }
  yield;

  // the faces: two triangles paired over the longest edge they share where together they are one convex face of four, near enough level, their
  // uv one mapping and their colours one at that edge; then what is left, each its own, its first corner opposite its shortest side
  const color = src.color ?? null;
  const cs = src.colorSize ?? 3;
  const sameColour = (a: number, b: number): boolean => !color || a === b || (Math.abs(color[a * cs] - color[b * cs]) < 0.02 && Math.abs(color[a * cs + 1] - color[b * cs + 1]) < 0.02 && Math.abs(color[a * cs + 2] - color[b * cs + 2]) < 0.02);
  const bend = src.sway ? bends(src.sway, src.wind ?? null, count) : null;
  const sameBend = (a: number, b: number): boolean => !bend || bend[a] === bend[b];
  const used = new Uint8Array(nt);
  const faces = new Uint32Array(nt * 4);
  const orig = new Uint32Array(nt * 4);
  const region = ints(nt);
  const still = new Uint8Array(nt);
  const most = new Float32Array(nt);
  const sides = new Uint8Array(nt * 4);
  const planes = new Float32Array(nt * 8);
  const ball = new Float32Array(nt * 4);
  const box = new Float64Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  const faceGrid = newGrid(FACE_CELL);
  let nf = 0;
  const plane = (t: number, o: number): void => {
    const a = tris[t * 3] * 3;
    planes[o] = tn[t * 3];
    planes[o + 1] = tn[t * 3 + 1];
    planes[o + 2] = tn[t * 3 + 2];
    planes[o + 3] = tn[t * 3] * pos[a] + tn[t * 3 + 1] * pos[a + 1] + tn[t * 3 + 2] * pos[a + 2];
  };
  /** How tightly face `f` goes round: one over its radius, the tightest its normals part along any of its sides (none: it is flat, or hollow). */
  const tightness = (f: number): number => {
    let most = 0;
    for (let k = 0; k < 4; k++) {
      const a = faces[f * 4 + k] * 3, b = faces[f * 4 + ((k + 1) & 3)] * 3;
      const x = pos[b] - pos[a], y = pos[b + 1] - pos[a + 1], z = pos[b + 2] - pos[a + 2];
      if (a !== b) most = Math.max(most, ((nrm[b] - nrm[a]) * x + (nrm[b + 1] - nrm[a + 1]) * y + (nrm[b + 2] - nrm[a + 2]) * z) / (x * x + y * y + z * z));
    }
    return most;
  };
  const hs = [0, 0, 0, 0];
  const addFace = (h0: number, h1: number, h2: number, h3: number, t0: number, t1: number): void => { // the sides that begin at its corners (h3 < 0: a triangle)
    const f = nf++;
    hs[0] = h0;
    hs[1] = h1;
    hs[2] = h2;
    hs[3] = h3 < 0 ? h0 : h3;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < 4; k++) {
      const s = tris[hs[k]];
      faces[f * 4 + k] = s;
      orig[f * 4 + k] = from[hs[k]];
      sides[f * 4 + k] = cut[hs[k]];
      const x = pos[s * 3], y = pos[s * 3 + 1], z = pos[s * 3 + 2];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    if (h3 < 0) sides[f * 4 + 3] = SIDE_STRAIGHT; // (a triangle's last side is a point)
    region[f] = regionOf[t0];
    still[f] = stillRegion[region[f]];
    most[f] = Math.min(GIRTH / (tightness(f) * deep), 1);
    plane(t0, f * 8);
    plane(t1, f * 8 + 4);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    let r = 0;
    for (let k = 0; k < 4; k++) {
      const s = faces[f * 4 + k] * 3;
      r = Math.max(r, (pos[s] - cx) ** 2 + (pos[s + 1] - cy) ** 2 + (pos[s + 2] - cz) ** 2);
    }
    ball[f * 4] = cx;
    ball[f * 4 + 1] = cy;
    ball[f * 4 + 2] = cz;
    ball[f * 4 + 3] = Math.sqrt(r) + 1e-3;
    box[0] = Math.min(box[0], x0);
    box[1] = Math.min(box[1], y0);
    box[2] = Math.min(box[2], z0);
    box[3] = Math.max(box[3], x1);
    box[4] = Math.max(box[4], y1);
    box[5] = Math.max(box[5], z1);
    put(faceGrid, f, x0, y0, z0, x1, y1, z1);
  };
  const sorted = pairs.subarray(0, np).sort();
  yield;
  for (let i = 0; i < np; i++) {
    if ((i & 1023) === 1023) yield;
    const h = sorted[i] % KEY, g = mate[h];
    const t = (h / 3) | 0, u = (g / 3) | 0;
    if (used[t] || used[u] || t === u || tris[h] !== tris[nextSide(g)]) continue; // (the two wound one way about: their sides run against each other)
    const h1 = nextSide(h), h2 = nextSide(h1), g1 = nextSide(g), g2 = nextSide(g1);
    if (convexPair(pos, uv, tris, tn, h, t, u, h2, g2) && sameColour(from[h], from[g1]) && sameColour(from[h1], from[g]) && sameBend(from[h], from[g1]) && sameBend(from[h1], from[g])) {
      used[t] = used[u] = 1;
      addFace(g1, g2, h1, h2, u, t); // x, u's far corner, y, t's far corner
    }
  }
  for (let t = 0; t < nt; t++) {
    if (used[t]) continue;
    if ((t & 1023) === 1023) yield;
    const l0 = len(tris[t * 3], tris[t * 3 + 1]), l1 = len(tris[t * 3 + 1], tris[t * 3 + 2]), l2 = len(tris[t * 3 + 2], tris[t * 3]);
    const least = l0 <= l1 && l0 <= l2 ? 0 : l1 <= l2 ? 1 : 2; // its shortest side, then its corners from the one opposite
    const h0 = t * 3 + ((least + 2) % 3);
    addFace(h0, nextSide(h0), nextSide(nextSide(h0)), -1, t, t);
  }
  yield;

  const creaseData = Float32Array.from(creases);
  const pinData = Float32Array.from(pins);
  const creaseGrid = newGrid(SEG_CELL);
  const pinGrid = newGrid(SEG_CELL);
  for (let i = 0; i < creaseData.length / CREASE_FLOATS; i++) {
    putSegment(creaseGrid, i, creaseData, i * CREASE_FLOATS, i * CREASE_FLOATS + 4, segPad);
    if ((i & 1023) === 1023) yield;
  }
  for (let i = 0; i < pinData.length / 6; i++) {
    putSegment(pinGrid, i, pinData, i * 6, i * 6 + 3, segPad);
    if ((i & 1023) === 1023) yield;
  }
  let rgb: Float32Array | null = null;
  if (color) {
    rgb = new Float32Array(count * 3);
    for (let v = 0; v < count; v++) {
      rgb[v * 3] = color[v * cs];
      rgb[v * 3 + 1] = color[v * cs + 1];
      rgb[v * 3 + 2] = color[v * cs + 2];
    }
  }
  return {
    deep, laid: !!src.laid, ground: !!src.splat, form: src.form ?? null, tile: src.tile ?? [1, 1], place: shapePos.slice(),
    pos, nrm, uv, splat, edge: edgeShare, dens, color: rgb, bend, count: nf, faces: faces.slice(0, nf * 4), orig: orig.slice(0, nf * 4), region: region.slice(0, nf), still: still.slice(0, nf), most: most.slice(0, nf), sides: sides.slice(0, nf * 4),
    planes: planes.slice(0, nf * 8), ball: ball.slice(0, nf * 4), creases: creaseData, creaseRegions: Int32Array.from(creaseRegions), pins: pinData, faceGrid, creaseGrid, pinGrid, box,
  };
}
