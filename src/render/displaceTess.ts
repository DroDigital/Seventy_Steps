/**
 * 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): a mesh's faces near the eye cut into patches, each drawn by the GPU as a
 * grid of its own fineness (render/shaders/displace.ts). Pure: a mesh's analysis (displaceMesh.ts) and where the eye is, in; patches out.
 *  - A face is cut once, as it first comes near (`cutFace`), into cells no more than `patch` metres a side, on a grid whose points along each
 *    of its sides are that side's own (so the face beside it, cut on a grid of its own, has the very same points there): the points of a
 *    finer grid on a side are drawn to the nearest of the side's own, and a cell drawn together to a line is none. A cell's corners, and the
 *    creases and pins near it, are written into the table the vertex stage reads and stay there while its mesh is about: each mesh writes in
 *    rows of its own, given back when it goes.
 *  - Then, wherever the eye goes (`choose`), each cell only says how fine a grid it is drawn as: along each of its sides as fine as that
 *    side's nearest point to the eye asks, a ridge finer than a face, a straight side not at all; so two cells meet at the same points
 *    whatever their grids. The grid's own two counts are the greater of its opposite sides'. All counts are of a short ladder (`LADDER`),
 *    so there are few grids to draw.
 *  - A point on a side is taken along it from its lesser end (`lexLess`), so the two cells beside it reach the same numbers.
 */
import { CREASE_FLOATS, SIDE_FACE, SIDE_RIDGE, cellKey, lexLess, type DisplaceAnalysis, type Grid } from './displaceMesh';
import type { FaceRoom } from './displaceRoom';

export interface NearTuning {
  patch: number; // the longest side of a cell
  spacing: readonly [least: number, perMetre: number, most: number]; // a grid's spacing at a distance: perMetre x distance, within [least, most]
  ridge: number; // the same a metre along a ridge
  band: number; // how far from a ridge a point may be held to its neighbour
  pinWidth: number; // how far from a pinned edge a point is still held
  creases: number; // the most creases a cell carries
  pins: number; // and pins
}

/** The counts a side may be cut into. */
export const LADDER: readonly number[] = [1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 32];
const STEPS = LADDER.length;
/** The grids there are: a grid of `LADDER[a]` by `LADDER[b]`, a >= b, is number a x STEPS + b. */
export const SHAPES = STEPS * STEPS;
export const shapeSides = (shape: number): [number, number] => [LADDER[Math.floor(shape / STEPS)], LADDER[shape % STEPS]];
/** From a count to the ladder's first at least as great. */
const UP = Uint8Array.from({ length: 33 }, (_, n) => LADDER.findIndex((x) => x >= Math.max(n, 1)));

/**
 * The table (RGBA32UI, four numbers a texel, a float by its bits). Its first row is the owners': a texel a mesh, how far its faces are sunk
 * (1: whole; 0: it has moved or gone, and none of it is drawn). A cell's block is its head (its owner, how many creases and pins it carries,
 * whether it is still; where its face's own corners stand, for the warp the flat face takes there; then the first two creases and pins), its
 * corners two texels each (where it is and its normal; its uv, colour, shares and how far it may go in), where each of them lies on its face, a number a
 * corner (`packPlace`), then the rest of its creases and pins four a texel, each a crease's or a pin's own first texel, a crease's side in the top bits.
 */
export const TABLE_WIDTH = 2048;
export const HEAD_TEXELS = 1;
export const CORNER_TEXELS = 2;
/** Where in a cell's block its corners' places on the face stand, and where the rest of its creases and pins begin. */
export const PLACE_AT = HEAD_TEXELS + 4 * CORNER_TEXELS;
export const REFS_AT = PLACE_AT + 1;
/** A crease's texels: its ends (a, whether a ridge; b, the two regions it joins), each side's normal and density, each side's uv at a and b. */
export const CREASE_TEXELS = CREASE_FLOATS / 4;
export const PIN_TEXELS = 2;
/** A face's corners, a texel each (where it stands, and what the wind does with it: displaceMesh.ts `packBend`), for the cells it is cut into; a face of one cell that stands still has them in that cell's block (this bit, and every other texel). */
export const FACE_TEXELS = 4;
export const FACE_IN_BLOCK = 0x80000000;
/** A crease beside a cell whose region it does not bound: read only for a point on a crease the two share an end or a side of. */
export const FOREIGN = 2;

export interface NearTable {
  rows: number;
  u: Uint32Array;
  f: Float32Array;
  free: number[]; // the rows no mesh has
  dirty: Set<number>; // the rows written since they were last sent on
}

export function newTable(rows: number): NearTable {
  const u = new Uint32Array(TABLE_WIDTH * rows * 4);
  return { rows, u, f: new Float32Array(u.buffer), free: Array.from({ length: rows - 1 }, (_, i) => rows - 1 - i), dirty: new Set() };
}

/** `n` texels for a mesh's cells, all in one row; -1 where the table has no row left. */
function take(C: NearCells, t: NearTable, n: number): number {
  if (C.at + n > C.end) {
    const row = t.free.pop();
    if (row === undefined) return -1;
    C.rows.push(row);
    C.at = row * TABLE_WIDTH;
    C.end = C.at + TABLE_WIDTH;
  }
  const at = C.at;
  C.at += n;
  t.dirty.add(Math.floor(at / TABLE_WIDTH));
  return at;
}

/** A mesh's rows given back to the table (once nothing drawn reads them). */
export function release(C: NearCells, t: NearTable): void {
  t.free.push(...C.rows);
  C.rows = [];
  C.at = C.end = 0;
}

/** A mesh's cells: what the table holds of them, and what `choose` reads. */
export interface NearCells {
  A: DisplaceAnalysis;
  owner: number; // the texel of the table's first row that says how far the mesh's faces are sunk
  rows: number[]; // the table's rows it writes in, and where in the last of them
  at: number;
  end: number;
  first: Int32Array; // each face's first cell (-1: not yet cut) and how many
  many: Int32Array;
  count: number;
  block: Uint32Array; // each cell's block in the table
  kinds: Uint8Array; // how each of its sides is cut (two bits each)
  lod: Float32Array; // each side's middle and half its length
  ball: Float32Array; // the ball it fills
  creaseAt: Int32Array; // each crease's and pin's texel in the table (-1: not there)
  pinAt: Int32Array;
  short: number; // cells that had more creases or pins near them than they may carry
}

export function newCells(A: DisplaceAnalysis, owner: number): NearCells {
  return {
    A, owner, rows: [], at: 0, end: 0, first: new Int32Array(A.count).fill(-1), many: new Int32Array(A.count), count: 0, block: new Uint32Array(64), kinds: new Uint8Array(64), lod: new Float32Array(64 * 16), ball: new Float32Array(64 * 4),
    creaseAt: new Int32Array(A.creases.length / CREASE_FLOATS).fill(-1), pinAt: new Int32Array(A.pins.length / 6).fill(-1), short: 0,
  };
}

function grow(C: NearCells): void {
  const n = C.block.length * 2;
  const wide = <T extends Uint32Array | Uint8Array | Float32Array>(a: T, size: number): T => {
    const b = new (a.constructor as new (n: number) => T)(n * size);
    b.set(a);
    return b;
  };
  C.block = wide(C.block, 1);
  C.kinds = wide(C.kinds, 1);
  C.lod = wide(C.lod, 16);
  C.ball = wide(C.ball, 4);
}

/** What of the field the eye can come to see before it is cut again: a cone about the way it looks, its apex behind the eye so that it holds
 * everything near the eye too (render/displaceField.ts), and how far behind both a face's planes the eye must stand for the face to be left. */
export interface NearView {
  apex: readonly [number, number, number];
  axis: readonly [number, number, number]; // (a unit)
  half: number; // the cone's half angle (radians)
  back: number | null; // metres; null: both sides of a face are drawn
}

/** How far point p is from the triangle a, b, c (three numbers each in `t`, at the given offsets). */
export function triDist(px: number, py: number, pz: number, t: ArrayLike<number>, a = 0, b = 3, c = 6): number {
  // Ericson, Real-Time Collision Detection 5.1.5: the closest point by the region p lies in
  const ax = t[a], ay = t[a + 1], az = t[a + 2];
  const abx = t[b] - ax, aby = t[b + 1] - ay, abz = t[b + 2] - az, acx = t[c] - ax, acy = t[c + 1] - ay, acz = t[c + 2] - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  let v = 0, w = 0;
  if (!(d1 <= 0 && d2 <= 0)) {
    const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz;
    const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz;
    const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
    const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d3 >= 0 && d4 <= d3) v = 1;
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3);
    else if (d6 >= 0 && d5 <= d6) w = 1;
    else if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6);
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
      w = (d4 - d3) / (d4 - d3 + (d5 - d6));
      v = 1 - w;
    } else {
      const s = 1 / (va + vb + vc);
      v = vb * s;
      w = vc * s;
    }
  }
  const x = apx - abx * v - acx * w, y = apy - aby * v - acy * w, z = apz - abz * v - acz * w;
  return Math.sqrt(x * x + y * y + z * z);
}

/** How near segments p-q (of `s`) and a-b (of `t`) come (Ericson 5.1.9). */
function segSegDist(s: ArrayLike<number>, p: number, q: number, t: ArrayLike<number>, a: number, b: number): number {
  const d1x = s[q] - s[p], d1y = s[q + 1] - s[p + 1], d1z = s[q + 2] - s[p + 2];
  const d2x = t[b] - t[a], d2y = t[b + 1] - t[a + 1], d2z = t[b + 2] - t[a + 2];
  const rx = s[p] - t[a], ry = s[p + 1] - t[a + 1], rz = s[p + 2] - t[a + 2];
  const A = d1x * d1x + d1y * d1y + d1z * d1z, E = d2x * d2x + d2y * d2y + d2z * d2z;
  const F = d2x * rx + d2y * ry + d2z * rz, C = d1x * rx + d1y * ry + d1z * rz;
  const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
  let u = 0, v = 0;
  if (A <= 1e-12) v = E <= 1e-12 ? 0 : clamp(F / E);
  else if (E <= 1e-12) u = clamp(-C / A);
  else {
    const B = d1x * d2x + d1y * d2y + d1z * d2z;
    const den = A * E - B * B;
    u = den > 1e-12 * A * E ? clamp((B * F - C * E) / den) : 0;
    v = (B * u + F) / E;
    if (v < 0) {
      v = 0;
      u = clamp(-C / A);
    } else if (v > 1) {
      v = 1;
      u = clamp((B - C) / A);
    }
  }
  const x = rx + d1x * u - d2x * v, y = ry + d1y * u - d2y * v, z = rz + d1z * u - d2z * v;
  return Math.sqrt(x * x + y * y + z * z);
}

// a face's grid of points: where, normal, uv, road share, border share, density, colour, how much of its form's depth it may go in, where on the face
const PT = 17;
/** Where a face's corners lie on it, as a square's: a triangle's fourth is its first. */
const PLACE_X = [0, 1, 1, 0], PLACE_Y = [0, 0, 1, 1];
let points = new Float32Array(64 * PT);
let others = new Float32Array(64 * PT); // and that of a face laid out for whoever asks (`layOut`)
const corners = new Float64Array(12); // the cell in hand
const at4 = new Int32Array(4);

/** `t` of the way along a side cut into `ne`: the point nearest its k-th of `n`, counted from its lesser end. */
const drawn = (k: number, n: number, ne: number): number => Math.floor((2 * k * ne + n) / (2 * n)) / ne;

/** The k-th of n points along the side from corner `a` to `b` of face `f`, which has `ne` of its own: written at points[o]. */
function sidePoint(A: DisplaceAnalysis, f: number, a: number, b: number, k: number, n: number, ne: number, o: number): void {
  const s0 = A.faces[f * 4 + a], s1 = A.faces[f * 4 + b];
  const p = A.pos;
  const less = lexLess(p[s0 * 3], p[s0 * 3 + 1], p[s0 * 3 + 2], p[s1 * 3], p[s1 * 3 + 1], p[s1 * 3 + 2]);
  const t = drawn(less ? k : n - k, n, ne);
  if (less) blend(A, f, a, b, t, o);
  else blend(A, f, b, a, t, o);
}

/** Corner a of face f, `t` of the way to its corner b. */
function blend(A: DisplaceAnalysis, f: number, a: number, b: number, t: number, o: number): void {
  const u = 1 - t;
  weigh(A, f, o, a, u, b, t, b, 0);
}

/** Three corners of a face weighed together (weights of 1 in all; all three of one of its two triangles, 0 1 2 or 0 2 3). */
function weigh(A: DisplaceAnalysis, f: number, o: number, a: number, wa: number, b: number, wb: number, c: number, wc: number): void {
  const sa = A.faces[f * 4 + a], sb = A.faces[f * 4 + b], sc = A.faces[f * 4 + c];
  const { pos, nrm, uv, color } = A;
  const q = points;
  let nx = 0, ny = 0, nz = 0;
  if (sa === sb && sb === sc) { // (all about one corner: as it is)
    nx = nrm[sa * 3];
    ny = nrm[sa * 3 + 1];
    nz = nrm[sa * 3 + 2];
  } else {
    nx = nrm[sa * 3] * wa + nrm[sb * 3] * wb + nrm[sc * 3] * wc;
    ny = nrm[sa * 3 + 1] * wa + nrm[sb * 3 + 1] * wb + nrm[sc * 3 + 1] * wc;
    nz = nrm[sa * 3 + 2] * wa + nrm[sb * 3 + 2] * wb + nrm[sc * 3 + 2] * wc;
  }
  const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  for (let k = 0; k < 3; k++) q[o + k] = pos[sa * 3 + k] * wa + pos[sb * 3 + k] * wb + pos[sc * 3 + k] * wc;
  q[o + 3] = nx / l;
  q[o + 4] = ny / l;
  q[o + 5] = nz / l;
  q[o + 6] = uv[sa * 2] * wa + uv[sb * 2] * wb + uv[sc * 2] * wc;
  q[o + 7] = uv[sa * 2 + 1] * wa + uv[sb * 2 + 1] * wb + uv[sc * 2 + 1] * wc;
  q[o + 8] = A.splat[sa] * wa + A.splat[sb] * wb + A.splat[sc] * wc;
  q[o + 9] = A.edge[sa] * wa + A.edge[sb] * wb + A.edge[sc] * wc;
  q[o + 10] = A.dens[sa] * wa + A.dens[sb] * wb + A.dens[sc] * wc;
  const oa = A.orig[f * 4 + a] * 3, ob = A.orig[f * 4 + b] * 3, oc = A.orig[f * 4 + c] * 3;
  for (let k = 0; k < 3; k++) q[o + 11 + k] = color ? color[oa + k] * wa + color[ob + k] * wb + color[oc + k] * wc : 1;
  const last = A.faces[f * 4 + 3] === A.faces[f * 4] ? 0 : 3;
  const ka = a === 3 ? last : a, kb = b === 3 ? last : b, kc = c === 3 ? last : c;
  q[o + 15] = PLACE_X[ka] * wa + PLACE_X[kb] * wb + PLACE_X[kc] * wc;
  q[o + 16] = PLACE_Y[ka] * wa + PLACE_Y[kb] * wb + PLACE_Y[kc] * wc;
}

/** A normal in 32 bits: its octahedron unfolded, 16 bits each way, each axis exact. */
export function packNormal(x: number, y: number, z: number): number {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let ox = x / l, oy = y / l;
  if (z < 0) {
    const px = ox;
    ox = (1 - Math.abs(oy)) * (px < 0 ? -1 : 1);
    oy = (1 - Math.abs(px)) * (oy < 0 ? -1 : 1);
  }
  return (Math.round((ox * 0.5 + 0.5) * 65534) | (Math.round((oy * 0.5 + 0.5) * 65534) << 16)) >>> 0;
}

/** A colour in 32 bits: nine a channel under one exponent (brighter than white is kept). */
export function packColour(r: number, g: number, b: number): number {
  const m = Math.max(r, g, b, 1e-4);
  let e = Math.max(Math.floor(Math.log2(m)) + 1, -15);
  if (Math.round((m * 512) / 2 ** e) > 511) e++;
  const s = 512 / 2 ** e;
  return (Math.round(Math.max(r, 0) * s) | (Math.round(Math.max(g, 0) * s) << 9) | (Math.round(Math.max(b, 0) * s) << 18) | ((e + 16) << 27)) >>> 0;
}

/** What a place on a face counts to: a whole number of it for each of a side's points, into up to sixteen parts and most counts beyond, so that a point has the same shares from either end. */
export const PLACE_ONE = 65520;
/**
 * Where on its face a point lies, x along the first side and y along the second, sixteen bits each: its corners' shares of it are 1 - x, x - y, y
 * and 0 where x is the greater, else 1 - y, 0, x and y - x. (2026-12-29: written down as the face is cut, for the vertex stage to carry the point
 * with the face's corners in a wind and in a failing mind's warp. It used to be worked out there from where the point stands, by a division by the
 * face's area: a sliver of a stone a hundredth of a millimetre wide came out thousands of times its corners' shares, and was thrown across the sky.)
 */
export function packPlace(x: number, y: number): number {
  const whole = (v: number): number => Math.round(Math.min(Math.max(v, 0), 1) * PLACE_ONE);
  return (whole(x) | (whole(y) << 16)) >>> 0;
}

/** The road's and the border's shares, the density (by its logarithm) and how much of its form's depth the point may go in (never more than it is told), a byte each. */
export function packShares(splat: number, edge: number, dens: number, room = 1): number {
  const c = (x: number): number => Math.min(Math.max(x, 0), 1) * 255;
  return (Math.round(c(splat)) | (Math.round(c(edge)) << 8) | (Math.round(c((Math.log2(Math.max(dens, 1e-6)) + 6) / 12)) << 16) | (Math.floor(c(room) + 1e-6) << 24)) >>> 0;
}

/** The last of them. */
export const roomOf = (shares: number): number => (shares >>> 24) / 255;

const stamps = { crease: new Int32Array(0), pin: new Int32Array(0), now: 0 };
interface Found { id: number; d: number; side: number }
const near: number[] = []; // the segments about the cell in hand
const across: number[] = []; // the regions over the creases it touches

/** The segments of a grid that touch the cell in hand's box (their own boxes were padded as they were put in), into `near`. */
function gather(g: Grid, box: readonly number[], seen: Int32Array): void {
  const c = g.size;
  near.length = 0;
  for (let i = Math.floor(box[0] / c); i <= Math.floor(box[3] / c); i++) {
    for (let j = Math.floor(box[1] / c); j <= Math.floor(box[4] / c); j++) {
      for (let k = Math.floor(box[2] / c); k <= Math.floor(box[5] / c); k++) {
        for (let e = g.heads.get(cellKey(i, j, k)) ?? -1; e >= 0; e = g.next[e]) {
          const id = g.id[e];
          if (seen[id] === stamps.now) continue;
          seen[id] = stamps.now;
          near.push(id);
        }
      }
    }
  }
}

/** How near a segment comes to the cell in hand. */
function cellDist(s: Float32Array, a: number, b: number): number {
  let d = Infinity;
  for (let k = 0; k < 4; k++) d = Math.min(d, segSegDist(s, a, b, corners, k * 3, ((k + 1) % 4) * 3));
  if (d === 0) return 0;
  for (const e of [a, b]) d = Math.min(d, triDist(s[e], s[e + 1], s[e + 2], corners, 0, 3, 6), triDist(s[e], s[e + 1], s[e + 2], corners, 0, 6, 9));
  return d;
}

const TOUCH = 0.002; // metres: a crease this near a cell passes through its rim
const nearest = (list: Found[], most: number): Found[] => (list.length > most ? list.sort((p, q) => p.d - q.d).slice(0, most) : list).sort((p, q) => p.id - q.id); // (in an order of their own, so two cells beside each other take them in the same)

/** Face `f`'s grid of points, into `points`: how many cells it has along its first side and along its second. */
function lay(A: DisplaceAnalysis, f: number, patch: number): [number, number] {
  const p = A.pos;
  const triangle = A.faces[f * 4 + 3] === A.faces[f * 4];
  // how many pieces each side is cut into, by its own length alone
  const pieces = (a: number, b: number): number => {
    const s0 = A.faces[f * 4 + a] * 3, s1 = A.faces[f * 4 + b] * 3;
    return Math.max(Math.ceil(Math.sqrt((p[s0] - p[s1]) ** 2 + (p[s0 + 1] - p[s1 + 1]) ** 2 + (p[s0 + 2] - p[s1 + 2]) ** 2) / patch - 1e-4), 1);
  };
  const m = [pieces(0, 1), pieces(1, 2), pieces(2, 3), pieces(3, 0)];
  const [U, V] = [Math.max(m[0], m[2]), Math.max(m[1], m[3])];
  if ((U + 1) * (V + 1) * PT > points.length) points = new Float32Array((U + 1) * (V + 1) * PT * 2);
  for (let j = 0; j <= V; j++) {
    for (let i = 0; i <= U; i++) {
      const o = (j * (U + 1) + i) * PT;
      if (j === 0) sidePoint(A, f, 0, 1, i, U, m[0], o);
      else if (i === U) sidePoint(A, f, 1, 2, j, V, m[1], o);
      else if (j === V) sidePoint(A, f, 3, 2, i, U, m[2], o);
      else if (i === 0) sidePoint(A, f, 0, 3, j, V, m[3], o);
      else {
        const u = i / U, v = j / V;
        if (triangle) weigh(A, f, o, 0, 1 - u, 1, u * (1 - v), 2, u * v); // (its rows run out from its first corner)
        else if (u >= v) weigh(A, f, o, 0, 1 - u, 1, u - v, 2, v); // the triangle the source had there, so the surface is the flat face's own
        else weigh(A, f, o, 0, 1 - v, 2, u, 3, v - u);
      }
      points[o + 14] = 1;
    }
  }
  return [U, V];
}

/**
 * Where the corners of a face's cells stand, row by row, three numbers each: for whoever must know before it is cut (displaceRoom.ts). It is
 * asked for in the midst of another face's cut too, of what lies behind that one, so it is laid out in a scratch of its own (2026-12-22: in the
 * same one, the face being cut went on with the other's points, and was drawn as shreds or not at all).
 */
export function layOut(A: DisplaceAnalysis, f: number, t: { patch: number }): { U: number; V: number; at: Float32Array } {
  [points, others] = [others, points];
  const [U, V] = lay(A, f, t.patch);
  const at = new Float32Array((U + 1) * (V + 1) * 3);
  for (let k = 0; k < at.length / 3; k++) for (let c = 0; c < 3; c++) at[k * 3 + c] = points[k * PT + c];
  [points, others] = [others, points];
  return { U, V, at };
}

/** Face `f` cut into its cells, written into the table and kept in `C`, as far as what is about it lets it (`room`; null: as if nothing were); false where the table has no room. */
export function cutFace(C: NearCells, f: number, table: NearTable, t: NearTuning, room: FaceRoom | null = null): boolean {
  const A = C.A;
  const p = A.pos;
  const still = A.still[f] === 1;
  const [U, V] = lay(A, f, t.patch);
  const buried = room?.buried ?? null;
  if (buried?.every((x) => x === 1)) {
    C.first[f] = C.count;
    C.many[f] = 0;
    return true;
  }
  if (room?.share) {
    for (let j = 0; j <= V; j++) {
      for (let i = 0; i <= U; i++) {
        const o = (j * (U + 1) + i) * PT;
        let where = j === 0 ? 4 : i === U ? 5 : j === V ? 6 : i === 0 ? 7 : 8;
        if (where < 8) for (let k = 0; k < 4; k++) { // (a point of a finer side drawn to the end of a coarser is the corner itself)
          const s = A.faces[f * 4 + k] * 3;
          if (points[o] === p[s] && points[o + 1] === p[s + 1] && points[o + 2] === p[s + 2]) where = k;
        }
        points[o + 14] = room.share(points[o], points[o + 1], points[o + 2], where);
      }
    }
  }
  let face = -1;
  if (U * V > 1 || A.bend) {
    face = take(C, table, FACE_TEXELS);
    if (face < 0) return false;
    for (let k = 0; k < 4; k++) {
      for (let c = 0; c < 3; c++) table.f[(face + k) * 4 + c] = p[A.faces[f * 4 + k] * 3 + c];
      table.u[(face + k) * 4 + 3] = A.bend ? A.bend[A.orig[f * 4 + k]] : 0;
    }
  }
  C.first[f] = C.count;
  C.many[f] = 0;
  for (let j = 0; j < V; j++) {
    for (let i = 0; i < U; i++) {
      if (buried?.[j * U + i]) continue;
      at4[0] = (j * (U + 1) + i) * PT;
      at4[1] = at4[0] + PT;
      at4[2] = at4[1] + (U + 1) * PT;
      at4[3] = at4[0] + (U + 1) * PT;
      const kinds = still ? 0xaa : (j === 0 ? A.sides[f * 4] : SIDE_FACE) | ((i === U - 1 ? A.sides[f * 4 + 1] : SIDE_FACE) << 2) | ((j === V - 1 ? A.sides[f * 4 + 2] : SIDE_FACE) << 4) | ((i === 0 ? A.sides[f * 4 + 3] : SIDE_FACE) << 6);
      if (!cutCell(C, f, face, kinds, still, table, t)) {
        C.first[f] = -1; // (its cells so far are left, read by nothing, until its mesh's rows are given back)
        return false;
      }
    }
  }
  return true;
}

/** The cell of face `f` whose corners are the points at `at4`; `face`: where the table has the face's own (-1: they are the cell's). */
function cutCell(C: NearCells, f: number, face: number, kinds: number, still: boolean, table: NearTable, t: NearTuning): boolean {
  const A = C.A;
  const q = points;
  for (let k = 0; k < 4; k++) for (let c = 0; c < 3; c++) corners[k * 3 + c] = q[at4[k] + c];
  const same = (a: number, b: number): boolean => corners[a * 3] === corners[b * 3] && corners[a * 3 + 1] === corners[b * 3 + 1] && corners[a * 3 + 2] === corners[b * 3 + 2];
  const [s01, s12, s23, s30] = [same(0, 1), same(1, 2), same(2, 3), same(3, 0)];
  if ((s01 && s23) || (s12 && s30) || +s01 + +s12 + +s23 + +s30 > 1) return true; // drawn together to a line on a side: none
  stamps.now++;
  const box = [Math.min(corners[0], corners[3], corners[6], corners[9]), Math.min(corners[1], corners[4], corners[7], corners[10]), Math.min(corners[2], corners[5], corners[8], corners[11]),
    Math.max(corners[0], corners[3], corners[6], corners[9]), Math.max(corners[1], corners[4], corners[7], corners[10]), Math.max(corners[2], corners[5], corners[8], corners[11])];
  let creases: Found[] = [], pins: Found[] = [];
  if (!still) {
    if (stamps.crease.length < C.creaseAt.length) stamps.crease = new Int32Array(C.creaseAt.length * 2).fill(-1);
    if (stamps.pin.length < C.pinAt.length) stamps.pin = new Int32Array(C.pinAt.length * 2).fill(-1);
    const own = A.region[f];
    gather(A.creaseGrid, box, stamps.crease);
    across.length = 0;
    for (const id of near) {
      const d = cellDist(A.creases, id * CREASE_FLOATS, id * CREASE_FLOATS + 4);
      if (d > t.band + 0.005) continue;
      const r0 = A.creaseRegions[id * 2], r1 = A.creaseRegions[id * 2 + 1];
      let side = r0 === own ? 0 : r1 === own ? 1 : FOREIGN;
      if (r0 === own && r1 === own) { // (one region folded back upon itself: the side that faces as this face does)
        const n = (o: number): number => A.creases[id * CREASE_FLOATS + o] * A.planes[f * 8] + A.creases[id * CREASE_FLOATS + o + 1] * A.planes[f * 8 + 1] + A.creases[id * CREASE_FLOATS + o + 2] * A.planes[f * 8 + 2];
        side = n(8) >= n(12) ? 0 : 1;
      }
      if (side !== FOREIGN && d <= TOUCH) across.push(side === 0 ? r1 : r0);
      creases.push({ id, d, side });
    }
    // another two regions' crease: where it touches the cell (its planes meet there too), or where it is a ridge of a region over a crease the
    // cell touches (the points on that crease are held to it from either side)
    creases = creases.filter((c) => c.side !== FOREIGN || c.d <= TOUCH || (A.creases[c.id * CREASE_FLOATS + 3] > 0.5 && (across.includes(A.creaseRegions[c.id * 2]) || across.includes(A.creaseRegions[c.id * 2 + 1]))));
    gather(A.pinGrid, box, stamps.pin);
    for (const id of near) {
      const d = cellDist(A.pins, id * 6, id * 6 + 3);
      if (d <= t.pinWidth + 0.002) pins.push({ id, d, side: 0 });
    }
    if (creases.length > t.creases || pins.length > t.pins) C.short++;
    creases = nearest(creases, t.creases);
    pins = nearest(pins, t.pins);
    // the creases and pins it is the first to carry
    for (const c of creases) if (C.creaseAt[c.id] < 0) {
      const at = take(C, table, CREASE_TEXELS);
      if (at < 0) return false;
      table.f.set(A.creases.subarray(c.id * CREASE_FLOATS, (c.id + 1) * CREASE_FLOATS), at * 4);
      table.u[at * 4 + 7] = ((A.creaseRegions[c.id * 2] & 0xffff) | ((A.creaseRegions[c.id * 2 + 1] & 0xffff) << 16)) >>> 0;
      C.creaseAt[c.id] = at;
    }
    for (const c of pins) if (C.pinAt[c.id] < 0) {
      const at = take(C, table, PIN_TEXELS);
      if (at < 0) return false;
      table.f.set(A.pins.subarray(c.id * 6, c.id * 6 + 3), at * 4);
      table.f.set(A.pins.subarray(c.id * 6 + 3, c.id * 6 + 6), at * 4 + 4);
      C.pinAt[c.id] = at;
    }
  }
  const refs = creases.length + pins.length;
  const at = take(C, table, REFS_AT + Math.ceil(Math.max(refs - 2, 0) / 4));
  if (at < 0) return false;
  const { u, f: w } = table;
  u[at * 4] = (C.owner | (creases.length << 16) | (pins.length << 22) | (still ? 1 << 28 : 0)) >>> 0;
  u[at * 4 + 1] = face < 0 ? (FACE_IN_BLOCK | (at + HEAD_TEXELS)) >>> 0 : face;
  for (let k = 0; k < refs; k++) {
    const ref = k < creases.length ? (C.creaseAt[creases[k].id] | (creases[k].side << 30)) >>> 0 : C.pinAt[pins[k - creases.length].id];
    u[k < 2 ? at * 4 + 2 + k : (at + REFS_AT) * 4 + k - 2] = ref;
  }
  for (let k = 0; k < 4; k++) {
    const o = at4[k], e = (at + HEAD_TEXELS + k * CORNER_TEXELS) * 4;
    w[e] = q[o];
    w[e + 1] = q[o + 1];
    w[e + 2] = q[o + 2];
    u[e + 3] = packNormal(q[o + 3], q[o + 4], q[o + 5]);
    w[e + 4] = q[o + 6];
    w[e + 5] = q[o + 7];
    u[e + 6] = packColour(q[o + 11], q[o + 12], q[o + 13]);
    u[e + 7] = packShares(q[o + 8], q[o + 9], q[o + 10], q[o + 14]);
    u[(at + PLACE_AT) * 4 + k] = packPlace(q[o + 15], q[o + 16]);
  }
  if (C.count === C.block.length) grow(C);
  const c = C.count++;
  C.many[f]++;
  C.block[c] = at;
  C.kinds[c] = kinds;
  let [cx, cy, cz, r] = [0, 0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const a = k * 3, b = ((k + 1) % 4) * 3, o = c * 16 + k * 4;
    C.lod[o] = (corners[a] + corners[b]) / 2;
    C.lod[o + 1] = (corners[a + 1] + corners[b + 1]) / 2;
    C.lod[o + 2] = (corners[a + 2] + corners[b + 2]) / 2;
    C.lod[o + 3] = Math.sqrt((corners[a] - corners[b]) ** 2 + (corners[a + 1] - corners[b + 1]) ** 2 + (corners[a + 2] - corners[b + 2]) ** 2) / 2;
    cx += corners[a] / 4;
    cy += corners[a + 1] / 4;
    cz += corners[a + 2] / 4;
  }
  for (let k = 0; k < 12; k += 3) r = Math.max(r, (corners[k] - cx) ** 2 + (corners[k + 1] - cy) ** 2 + (corners[k + 2] - cz) ** 2);
  C.ball[c * 4] = cx;
  C.ball[c * 4 + 1] = cy;
  C.ball[c * 4 + 2] = cz;
  C.ball[c * 4 + 3] = Math.sqrt(r) + 1e-3;
  return true;
}

let faceSeen = new Int32Array(0);
let faceStamp = 0;

/** How far face `f` is from a point, by the ball it fills. */
export function faceDist(A: DisplaceAnalysis, f: number, x: number, y: number, z: number): number {
  const b = A.ball, o = f * 4;
  return Math.max(Math.sqrt((b[o] - x) ** 2 + (b[o + 1] - y) ** 2 + (b[o + 2] - z) ** 2) - b[o + 3], 0);
}

/** The faces of `A` that come within `r` metres of a point, the nearest first. */
export function facesNear(A: DisplaceAnalysis, x: number, y: number, z: number, r: number): Uint32Array {
  const keys: number[] = []; // (a face's distance in millimetres, then its number: sorted as one)
  const b = A.box;
  const [x0, y0, z0, x1, y1, z1] = [Math.max(x - r, b[0]), Math.max(y - r, b[1]), Math.max(z - r, b[2]), Math.min(x + r, b[3]), Math.min(y + r, b[4]), Math.min(z + r, b[5])];
  if (x0 > x1 || y0 > y1 || z0 > z1) return new Uint32Array(0);
  if (faceSeen.length < A.count) faceSeen = new Int32Array(A.count * 2).fill(-1);
  faceStamp++;
  const { size, heads, id, next } = A.faceGrid;
  for (let i = Math.floor(x0 / size); i <= Math.floor(x1 / size); i++) {
    for (let j = Math.floor(y0 / size); j <= Math.floor(y1 / size); j++) {
      for (let k = Math.floor(z0 / size); k <= Math.floor(z1 / size); k++) {
        for (let e = heads.get(cellKey(i, j, k)) ?? -1; e >= 0; e = next[e]) {
          const f = id[e];
          if (faceSeen[f] === faceStamp) continue;
          faceSeen[f] = faceStamp;
          const d = faceDist(A, f, x, y, z);
          if (d <= r) keys.push(Math.round(d * 1000) * 2 ** 32 + f);
        }
      }
    }
  }
  return Uint32Array.from(Float64Array.from(keys).sort(), (key) => key % 2 ** 32);
}

/** The patches gathered for one material: each a cell's block, how it is drawn (its sides' counts, four bits each, and whether its grid is turned a quarter), and its grid. */
export interface NearList {
  count: number;
  block: Uint32Array;
  code: Uint32Array;
  shape: Uint8Array;
  shapes: Int32Array; // how many of each grid
}

export const newList = (): NearList => ({ count: 0, block: new Uint32Array(1024), code: new Uint32Array(1024), shape: new Uint8Array(1024), shapes: new Int32Array(SHAPES) });

/** Of `faces` (all cut), the cells the eye can come to see within `reach`, into `list`: faces[from..to). */
export function choose(C: NearCells, faces: ArrayLike<number>, from: number, to: number, eye: ArrayLike<number>, reach: number, t: NearTuning, view: NearView | null, list: NearList): void {
  const A = C.A;
  const ex = eye[0], ey = eye[1], ez = eye[2];
  const [least, metre, most] = t.spacing;
  const [px, py, pz] = view ? view.apex : [0, 0, 0];
  const [ax, ay, az] = view ? view.axis : [0, 0, 0];
  const sin = view ? Math.sin(view.half) : 0, cos = view ? Math.cos(view.half) : 0;
  const back = view?.back ?? null;
  const outside = (b: Float32Array, o: number): boolean => { // of reach or of the cone
    const r = b[o + 3];
    const dx = b[o] - ex, dy = b[o + 1] - ey, dz = b[o + 2] - ez;
    const far = reach + r;
    if (dx * dx + dy * dy + dz * dz > far * far) return true;
    if (!view) return false;
    const vx = b[o] - px, vy = b[o + 1] - py, vz = b[o + 2] - pz;
    const along = vx * ax + vy * ay + vz * az;
    return Math.sqrt(Math.max(vx * vx + vy * vy + vz * vz - along * along, 0)) * cos - along * sin > r;
  };
  for (let i = from; i < to; i++) {
    const f = faces[i];
    if (outside(A.ball, f * 4)) continue;
    if (back !== null) {
      const q = A.planes, o = f * 8;
      if (q[o] * ex + q[o + 1] * ey + q[o + 2] * ez - q[o + 3] < -back && q[o + 4] * ex + q[o + 5] * ey + q[o + 6] * ez - q[o + 7] < -back) continue;
    }
    const still = A.still[f] === 1;
    const last = C.first[f] + C.many[f];
    for (let c = C.first[f]; c < last; c++) {
      if (C.many[f] > 1 && outside(C.ball, c * 4)) continue;
      let code = 0, a = 0, b = 0;
      if (!still) {
        const kinds = C.kinds[c];
        for (let k = 0; k < 4; k++) {
          const o = c * 16 + k * 4;
          const half = C.lod[o + 3];
          if (half === 0) continue; // (a side that is a point)
          const dx = C.lod[o] - ex, dy = C.lod[o + 1] - ey, dz = C.lod[o + 2] - ez;
          const d = Math.max(Math.sqrt(dx * dx + dy * dy + dz * dz) - half, 0);
          let s = metre * d;
          s = s < least ? least : s > most ? most : s;
          let g = UP[Math.min(Math.ceil((2 * half) / s - 1e-4), 32)];
          const kind = (kinds >> (2 * k)) & 3;
          if (kind === SIDE_FACE) code |= g << (4 * k);
          else if (kind === SIDE_RIDGE) {
            s = t.ridge * d;
            s = s < least ? least : s > most ? most : s;
            g = Math.max(g, UP[Math.min(Math.ceil((2 * half) / s - 1e-4), 32)]);
            code |= g << (4 * k);
          }
          if (k & 1) b = Math.max(b, g);
          else a = Math.max(a, g);
        }
      }
      let shape = a * STEPS + b;
      if (b > a) {
        shape = b * STEPS + a;
        code |= 1 << 16;
      }
      if (list.count === list.block.length) {
        const n = list.count * 2;
        const [bl, co, sh] = [new Uint32Array(n), new Uint32Array(n), new Uint8Array(n)];
        bl.set(list.block);
        co.set(list.code);
        sh.set(list.shape);
        [list.block, list.code, list.shape] = [bl, co, sh];
      }
      list.block[list.count] = C.block[c];
      list.code[list.count] = code >>> 0;
      list.shape[list.count++] = shape;
      list.shapes[shape]++;
    }
  }
}

/**
 * Which grid each is drawn with, so that few are: a grid few patches ask for is drawn with one as fine or finer both ways that is drawn
 * anyway, where the triangles that adds are fewer than `worth` (what a draw of its own would cost).
 */
export function mergeShapes(shapes: Int32Array, worth: number): Uint8Array {
  const to = Uint8Array.from({ length: SHAPES }, (_, i) => i);
  const size = (s: number): number => {
    const [a, b] = shapeSides(s);
    return 2 * a * b;
  };
  const count = Array.from(shapes);
  const order = count.map((_, s) => s).filter((s) => count[s] > 0).sort((p, q) => count[p] * size(p) - count[q] * size(q));
  for (const s of order) {
    let [best, least] = [-1, worth];
    for (const g of order) {
      if (g === s || count[g] === 0 || Math.floor(g / STEPS) < Math.floor(s / STEPS) || g % STEPS < s % STEPS) continue;
      const more = (size(g) - size(s)) * count[s];
      if (more < least) [best, least] = [g, more];
    }
    if (best < 0) continue;
    count[best] += count[s];
    count[s] = 0;
    to[s] = best;
  }
  for (const s of order) while (to[to[s]] !== to[s]) to[s] = to[to[s]];
  return to;
}
