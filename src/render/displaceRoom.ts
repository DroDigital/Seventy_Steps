/**
 * 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): how far a face may go in before it meets what lies right behind it, and
 * what is buried and never seen. Pure: the meshes the near field's engine has read (render/nearEngine.ts) in, shares and cells out.
 *  - A window's frame two centimetres before the boards, a hoop three before the staves: cut into by five, the boards came through its joints.
 *    A face goes no further in than a share (`share`) of the way to the nearest surface behind it that looks as it does, of its mesh or of
 *    any other. That way is measured at the corners of its patches, so between two faces near level with each other it is exact; at a
 *    point where several faces meet it is the least of theirs, so whichever has the point it goes as far, and no crack opens.
 *  - What crosses a face at more than `turn` degrees does not hold it: only a strip along their crossing is as near.
 *  - Nor does what goes in step with it: a frame two centimetres before a wall of the same bricks, laid by the same uv, has its joints where the
 *    wall has its own, and stays two centimetres before it however far the two go in.
 *  - What is buried is not drawn: a patch the ground lies over whole (the land's end of a wharf's deck, a centimetre under the setts), or a face
 *    of its own mesh, so that what lies over it is as deep there as anywhere; but not where one sees in between the two from the side, as behind a
 *    panel hung clear of its wall. No other mesh buries a thing: it may be hidden, or fade before the lens, and the hole would be seen.
 *  - Two surfaces in one plane say nothing of which is the nearer, and hold nothing; but where one is laid on the other (its material is drawn
 *    nearer at a depth tie) it has no room at all, and lies flat on it, unless they go in step.
 */
import { FACE_CELL, cellKey, type DisplaceAnalysis } from './displaceMesh';
import { layOut } from './displaceTess';

export interface RoomTuning {
  patch: number;
  room: {
    share: number; // of the way to what lies behind it a face goes in at the most
    turn: number; // degrees two faces may be turned from each other for one to hold the other, and
    level: number; // to be taken as near level: measured by the plane behind, not by its nearest point
    over: number; // metres over a patch that what buries it may lie
  };
}

/** What a face's cut needs of what is about it: which of its cells are buried (row by row; null: none), and how much of its form's depth a point of its grid may go in (`where`: 0-3 at that corner, 4-7 on the side that begins there, 8 within; null: all of it). */
export interface FaceRoom {
  buried: Uint8Array | null;
  share: ((x: number, y: number, z: number, where: number) => number) | null;
}

export interface Rooms {
  /** A mesh read (`twoSided`: both sides of its faces are drawn): the keys of those whose cut is no longer right for it. */
  add(key: number, A: DisplaceAnalysis, twoSided: boolean): number[];
  /** A mesh gone: the same. */
  remove(key: number): number[];
  /** Face `f` of a mesh; null: nothing about it matters. */
  of(key: number, f: number): FaceRoom | null;
}

interface Body {
  key: number;
  A: DisplaceAnalysis;
  hides: boolean; // its faces may be left out where they are buried (not what is drawn flat, whole)
  seen: Int32Array; // (when each of its faces was last looked at)
  under: Map<number, Float64Array | null>; // what lies behind each of its faces that has been asked after
  buried: Map<number, Uint8Array | null>;
}

const APART = 0.0005; // metres: two surfaces nearer than this lie in one plane
const AREA = 1e-4; // square metres: what meets a face by less only touches it
const NEAR = 0.75; // metres: over the longest way across a patch, so that whatever lies behind any of it is known to all its corners
const STEP = 1 / 96; // of a tile: what two uv may differ by and still read one form (a texel is 1 / 128 of it)
const HAIR = 0.002; // metres: a gap no one sees into (a pixel of the picture half a metre off)
const DEEP = 12; // times as far as a gap is wide one may look into it from the side: from there on it is seen at less than five degrees
const WAYS = 16; // the ways one may look in from
const HELD = 12; // the numbers of a hold: the plane behind (n, d, each by how it is turned to the face), its least, the box where they face each other, whose it is

// a polygon in a face's own plane (x, y) with its height over it (h), and the one it is cut from
let px = new Float64Array(32), py = new Float64Array(32), ph = new Float64Array(32);
let qx = new Float64Array(32), qy = new Float64Array(32), qh = new Float64Array(32);
let count = 0;
// the plane: a point of it, its two axes and its normal
const O = [0, 0, 0], X = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0];

function frame(p: ArrayLike<number>, a: number, b: number, planes: ArrayLike<number>, n: number): void {
  let l = 0;
  for (let c = 0; c < 3; c++) {
    O[c] = p[a + c];
    Z[c] = planes[n + c];
    X[c] = p[b + c] - p[a + c];
    l += X[c] * Z[c];
  }
  for (let c = 0; c < 3; c++) X[c] -= Z[c] * l;
  l = Math.sqrt(X[0] ** 2 + X[1] ** 2 + X[2] ** 2) || 1;
  for (let c = 0; c < 3; c++) X[c] /= l;
  Y[0] = Z[1] * X[2] - Z[2] * X[1];
  Y[1] = Z[2] * X[0] - Z[0] * X[2];
  Y[2] = Z[0] * X[1] - Z[1] * X[0];
}

/** A corner of the polygon in hand, from the world. */
function corner(p: ArrayLike<number>, o: number): void {
  const x = p[o] - O[0], y = p[o + 1] - O[1], z = p[o + 2] - O[2];
  px[count] = x * X[0] + y * X[1] + z * X[2];
  py[count] = x * Y[0] + y * Y[1] + z * Y[2];
  ph[count++] = x * Z[0] + y * Z[1] + z * Z[2];
}

/** Of the polygon in hand, what has a x + b y + c h + d no less than nothing. */
function keep(a: number, b: number, c: number, d: number): void {
  if (count === 0) return;
  let n = 0;
  let x0 = px[count - 1], y0 = py[count - 1], h0 = ph[count - 1], s0 = a * x0 + b * y0 + c * h0 + d;
  for (let i = 0; i < count; i++) {
    const x1 = px[i], y1 = py[i], h1 = ph[i], s1 = a * x1 + b * y1 + c * h1 + d;
    if (s0 >= 0 !== s1 >= 0) {
      const t = s0 / (s0 - s1);
      qx[n] = x0 + (x1 - x0) * t;
      qy[n] = y0 + (y1 - y0) * t;
      qh[n++] = h0 + (h1 - h0) * t;
    }
    if (s1 >= 0) {
      qx[n] = x1;
      qy[n] = y1;
      qh[n++] = h1;
    }
    [x0, y0, h0, s0] = [x1, y1, h1, s1];
  }
  [px, qx, py, qy, ph, qh] = [qx, px, qy, py, qh, ph];
  count = n < 3 ? 0 : n;
}

function area(): number {
  let s = 0;
  for (let i = 0, j = count - 1; i < count; j = i++) s += px[j] * py[i] - px[i] * py[j];
  return s / 2;
}

// how a triangle's uv runs over the plane in hand: for u, then v, its value at the middle and how it grows along x and y
const U0 = new Float64Array(6), U1 = new Float64Array(6);

function spread(A: DisplaceAnalysis, a: number, b: number, c: number, out: Float64Array): void {
  const [x, y] = [a, b, c].map((s) => [A.pos[s * 3] - O[0], A.pos[s * 3 + 1] - O[1], A.pos[s * 3 + 2] - O[2]]).reduce<[number[], number[]]>((o, p) => {
    o[0].push(p[0] * X[0] + p[1] * X[1] + p[2] * X[2]);
    o[1].push(p[0] * Y[0] + p[1] * Y[1] + p[2] * Y[2]);
    return o;
  }, [[], []]);
  const [x1, y1, x2, y2] = [x[1] - x[0], y[1] - y[0], x[2] - x[0], y[2] - y[0]];
  const d = x1 * y2 - x2 * y1;
  for (let k = 0; k < 2; k++) {
    const u = A.uv[a * 2 + k], u1 = A.uv[b * 2 + k] - u, u2 = A.uv[c * 2 + k] - u;
    const gx = (u1 * y2 - u2 * y1) / d, gy = (u2 * x1 - u1 * x2) / d;
    out[k * 3] = (u - gx * x[0] - gy * y[0]) * A.tile[k];
    out[k * 3 + 1] = gx * A.tile[k];
    out[k * 3 + 2] = gy * A.tile[k];
  }
}

/** Whether both triangles' uv (U0, U1) read the same texel all over the polygon in hand, or one whole tiles from it. */
function inStep(): boolean {
  for (let k = 0; k < 6; k += 3) {
    let whole = 0;
    for (let i = 0; i < count; i++) {
      const d = U0[k] - U1[k] + (U0[k + 1] - U1[k + 1]) * px[i] + (U0[k + 2] - U1[k + 2]) * py[i];
      if (i === 0) whole = Math.round(d);
      if (!(Math.abs(d - whole) < STEP)) return false;
    }
  }
  return true;
}

/** A convex outline in the plane in hand, its corners about it from the face's front. */
const rim = { n: 0, x: new Float64Array(4), y: new Float64Array(4) };

function outline(p: ArrayLike<number>, ...at: number[]): void {
  rim.n = 0;
  for (const o of at) {
    const x = p[o] - O[0], y = p[o + 1] - O[1], z = p[o + 2] - O[2];
    rim.x[rim.n] = x * X[0] + y * X[1] + z * X[2];
    rim.y[rim.n++] = x * Y[0] + y * Y[1] + z * Y[2];
  }
}

/** Of the polygon in hand, what lies over or under the outline. */
function within(): void {
  for (let j = rim.n - 1, i = 0; i < rim.n; j = i++) {
    const a = rim.y[j] - rim.y[i], b = rim.x[i] - rim.x[j];
    if (a !== 0 || b !== 0) keep(a, b, 0, -(a * rim.x[j] + b * rim.y[j]));
  }
}

const apart = (a: ArrayLike<number>, b: ArrayLike<number>, by: number): boolean =>
  a[0] > b[3] + by || a[1] > b[4] + by || a[2] > b[5] + by || b[0] > a[3] + by || b[1] > a[4] + by || b[2] > a[5] + by;

const touching = new WeakMap<DisplaceAnalysis, { from: Int32Array; face: Int32Array }>();

/** The faces of a mesh by the places their corners stand at. */
function facesAt(A: DisplaceAnalysis): { from: Int32Array; face: Int32Array } {
  let t = touching.get(A);
  if (t) return t;
  let places = 0;
  for (const p of A.place) places = Math.max(places, p + 1);
  const from = new Int32Array(places + 1);
  const each = (f: number, does: (place: number) => void): void => {
    for (let k = 0; k < 4; k++) if (k < 3 || A.faces[f * 4 + 3] !== A.faces[f * 4]) does(A.place[A.faces[f * 4 + k]]);
  };
  for (let f = 0; f < A.count; f++) each(f, (p) => from[p + 1]++);
  for (let p = 0; p < places; p++) from[p + 1] += from[p];
  const at = from.slice(), face = new Int32Array(from[places]);
  for (let f = 0; f < A.count; f++) each(f, (p) => (face[at[p]++] = f));
  touching.set(A, (t = { from, face }));
  return t;
}

// what lies over a face, as polygons in its plane: their corners (x, y, h), where each ends among them, whose it is, how near the face it must be to be reached by its own form, its box
const lid = { at: [] as number[], end: [] as number[], id: [] as number[], reach: [] as number[], box: [] as number[] };

/** The polygon in hand kept as one of the lids'. */
function putLid(id: number, reach: number): void {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i++) {
    lid.at.push(px[i], py[i], ph[i]);
    x0 = Math.min(x0, px[i]);
    y0 = Math.min(y0, py[i]);
    x1 = Math.max(x1, px[i]);
    y1 = Math.max(y1, py[i]);
  }
  lid.end.push(lid.at.length);
  lid.id.push(id);
  lid.reach.push(reach);
  lid.box.push(x0, y0, x1, y1);
}

// a line of sight into a gap from the side: how high over the face in hand it runs, a hair or half way up the gap; what of the face's mesh stands in its
// way, as lines in the face's plane (x0, y0, x1, y1); and what is over it, however it is turned, as polygons there (x, y), and where each ends among them
interface Sight { h: number; shut: number[]; over: number[]; end: number[] }
const sights: Sight[] = [HAIR, 0].map((h) => ({ h, shut: [], over: [], end: [] }));

/** Whether one sees in from the side as far as (x, y): out from there nothing stands in the way, and what is over it ends, within `far` metres. */
function seenInto(x: number, y: number, far: number, { shut, over, end: ends }: Sight): boolean {
  for (let w = 0; w < WAYS; w++) {
    const a = ((w + 0.3) * 2 * Math.PI) / WAYS, dx = Math.cos(a), dy = Math.sin(a); // (turned a little: along no wall)
    let end = far;
    for (let i = 0; i < shut.length; i += 4) {
      const ex = shut[i + 2] - shut[i], ey = shut[i + 3] - shut[i + 1], ox = shut[i] - x, oy = shut[i + 1] - y;
      const d = dx * ey - dy * ex;
      if (Math.abs(d) < 1e-12) continue;
      const along = (ox * ey - oy * ex) / d, at = (ox * dy - oy * dx) / d;
      if (along >= 0 && along < end && at >= -1e-6 && at <= 1 + 1e-6) end = along;
    }
    // how far what is over it goes on that way without a gap
    let under = 0;
    for (let on = true; on && under < end - HAIR;) {
      on = false;
      for (let l = 0, from = 0; l < ends.length; from = ends[l++]) {
        let [t0, t1] = [0, end];
        for (let i = ends[l] - 2, j = from; j < ends[l] && t0 < t1; i = j, j += 2) {
          const nx = over[i + 1] - over[j + 1], ny = over[j] - over[i]; // (inward: its corners go about it from the face's front)
          const s = nx * (x - over[i]) + ny * (y - over[i + 1]), v = nx * dx + ny * dy;
          if (Math.abs(v) < 1e-12) {
            if (s < 0) t1 = -1;
          } else if (v > 0) t0 = Math.max(t0, -s / v);
          else t1 = Math.min(t1, -s / v);
        }
        if (t0 <= under + HAIR && t1 > under + 1e-6) {
          under = t1;
          on = true;
        }
      }
    }
    if (under < end - HAIR) return true;
  }
  return false;
}

export function createRooms(t: RoomTuning): Rooms {
  const bodies = new Map<number, Body>();
  const { share, over } = t.room;
  const turned = Math.cos((t.room.turn * Math.PI) / 180), level = Math.cos((t.room.level * Math.PI) / 180);
  let looked = 0;

  /** The faces of `c` that may lie behind face `f` of `b` by no more than `behind` metres, or before it by no more than `before`: near it, and turned as it is; how many, into `out`. */
  function about(b: Body, f: number, c: Body, behind: number, before: number, out: number[]): number {
    const A = b.A, box = c.A.box, by = Math.max(behind, before);
    const o = f * 4, q = f * 8;
    // the box of its corners, not its ball: a long wall's would hold the whole of a street
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < 4; k++) {
      const s = A.faces[o + k] * 3;
      const x = A.pos[s], y = A.pos[s + 1], z = A.pos[s + 2];
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (z < z0) z0 = z;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
      if (z > z1) z1 = z;
    }
    if (x0 - by > box[3] || y0 - by > box[4] || z0 - by > box[5] || x1 + by < box[0] || y1 + by < box[1] || z1 + by < box[2]) return 0;
    const { ball, region, planes: m, faceGrid: { heads, id, next } } = c.A;
    const n = A.planes, seen = c.seen;
    const [r, now, own] = [A.ball[o + 3], ++looked, b === c ? A.region[f] : -1];
    const [i1, j1, k1] = [Math.floor(Math.min(x1 + by, box[3]) / FACE_CELL), Math.floor(Math.min(y1 + by, box[4]) / FACE_CELL), Math.floor(Math.min(z1 + by, box[5]) / FACE_CELL)];
    let many = 0;
    for (let i = Math.floor(Math.max(x0 - by, box[0]) / FACE_CELL); i <= i1; i++) {
      for (let j = Math.floor(Math.max(y0 - by, box[1]) / FACE_CELL); j <= j1; j++) {
        for (let k = Math.floor(Math.max(z0 - by, box[2]) / FACE_CELL); k <= k1; k++) {
          for (let e = heads.get(cellKey(i, j, k)) ?? -1; e >= 0; e = next[e]) {
            const h = id[e];
            if (seen[h] === now) continue;
            seen[h] = now;
            const x = ball[h * 4], y = ball[h * 4 + 1], z = ball[h * 4 + 2], w = ball[h * 4 + 3];
            const dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0, dy = y < y0 ? y0 - y : y > y1 ? y - y1 : 0, dz = z < z0 ? z0 - z : z > z1 ? z - z1 : 0;
            if (dx * dx + dy * dy + dz * dz > (w + by) * (w + by)) continue;
            if (region[h] === own) continue; // (one smooth surface: it does not lie behind itself)
            const a = h * 8;
            if (n[q] * m[a] + n[q + 1] * m[a + 1] + n[q + 2] * m[a + 2] < 0.8 && n[q + 4] * m[a + 4] + n[q + 5] * m[a + 5] + n[q + 6] * m[a + 6] < 0.8) continue;
            const s = n[q] * x + n[q + 1] * y + n[q + 2] * z - n[q + 3];
            const slack = 0.65 * w + 0.45 * r; // (as far as the two may be turned or folded)
            if (s < -behind - slack || s > before + slack) continue;
            out[many++] = h;
          }
        }
      }
    }
    return many;
  }

  const backs: number[] = [], bare: (Uint8Array | null)[] = [];
  /** What of `c` lies behind face `f` of `b`, as holds; null: nothing. */
  function behind(b: Body, f: number, c: Body): number[] | null {
    const A = b.A, C = c.A, N = C.planes;
    if (A.still[f] || A.deep <= 0) return null;
    const most = A.deep / share;
    const many = about(b, f, c, most, 0, backs);
    if (many === 0) return null;
    for (let i = 0; i < many; i++) bare[i] = buried(c, backs[i]); // (before the frame is this face's: it takes one of its own)
    const alike = A.form !== null && A.form === C.form;
    const flush = A.laid && !C.laid ? APART : -APART;
    let out: number[] | null = null;
    for (let k = 0; k < (A.faces[f * 4 + 3] === A.faces[f * 4] ? 1 : 2); k++) { // its triangles 0, 1, 2 and 0, 2, 3
      const p0 = A.faces[f * 4] * 3, p1 = A.faces[f * 4 + 1 + k] * 3, p2 = A.faces[f * 4 + 2 + k] * 3;
      const n = f * 8 + k * 4;
      frame(A.pos, p0, p1, A.planes, n);
      outline(A.pos, p0, p1, p2);
      if (alike) spread(A, p0 / 3, p1 / 3, p2 / 3, U0);
      /** The corners at `o0` to `o3` of `p` (`o3` -1: three), of the triangle of `c` with plane `m` and corners a, b and d. */
      const hold = (m: number, p: ArrayLike<number>, o0: number, o1: number, o2: number, o3: number, a: number, b: number, d: number): void => {
        const dot = N[m] * Z[0] + N[m + 1] * Z[1] + N[m + 2] * Z[2];
        if (dot < turned) return;
        count = 0;
        corner(p, o0);
        corner(p, o1);
        corner(p, o2);
        if (o3 >= 0) corner(p, o3);
        keep(0, 0, -1, flush);
        keep(0, 0, 1, most);
        within();
        if (count === 0 || area() < AREA) return;
        if (alike) {
          spread(C, a, b, d, U1);
          if (inStep()) return;
        }
        let least = Infinity;
        const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        for (let i = 0; i < count; i++) {
          least = Math.min(least, -ph[i]);
          for (let x = 0; x < 3; x++) {
            const w = O[x] + px[i] * X[x] + py[i] * Y[x];
            box[x] = Math.min(box[x], w);
            box[x + 3] = Math.max(box[x + 3], w);
          }
        }
        (out ??= []).push(N[m] / dot, N[m + 1] / dot, N[m + 2] / dot, N[m + 3] / dot, dot > level ? 0 : least, ...box, c.key);
      };
      for (let i = 0; i < many; i++) {
        const h = backs[i];
        const v0 = C.faces[h * 4], v1 = C.faces[h * 4 + 1], v2 = C.faces[h * 4 + 2], v3 = C.faces[h * 4 + 3];
        const gone = bare[i];
        if (!gone) {
          hold(h * 8, C.pos, v0 * 3, v1 * 3, v2 * 3, -1, v0, v1, v2);
          if (v3 !== v0) hold(h * 8 + 4, C.pos, v0 * 3, v2 * 3, v3 * 3, -1, v0, v2, v3);
          continue;
        }
        const { U, V, at } = layOut(C, h, t); // (what is buried of it holds nothing: it is not drawn)
        for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
          const o = (j * (U + 1) + i) * 3;
          if (!gone[j * U + i]) hold(h * 8, at, o, o + 3, o + (U + 2) * 3, o + (U + 1) * 3, v0, v1, v2);
        }
      }
    }
    return out;
  }

  function under(b: Body, f: number): Float64Array | null {
    let u = b.under.get(f);
    if (u !== undefined) return u;
    const all: number[] = [];
    for (const c of bodies.values()) {
      const more = behind(b, f, c);
      if (more) all.push(...more);
    }
    u = all.length > 0 ? Float64Array.from(all) : null;
    b.under.set(f, u);
    return u;
  }

  /** What of a mesh stands on the plane in hand and what is over it, within `far` metres of its point (x, y), into `sights`: a hair over it, and at `half`. */
  function stands(b: Body, x: number, y: number, far: number, half: number): void {
    const { ball, faces, pos, faceGrid: { heads, id, next } } = b.A;
    const now = ++looked, c = [0, 1, 2].map((k) => O[k] + X[k] * x + Y[k] * y);
    sights[1].h = half;
    for (const l of sights) l.shut.length = l.over.length = l.end.length = 0;
    const lo = c.map((v, k) => Math.floor(Math.max(v - far, b.A.box[k]) / FACE_CELL)), hi = c.map((v, k) => Math.floor(Math.min(v + far, b.A.box[k + 3]) / FACE_CELL));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
      for (let e = heads.get(cellKey(i, j, k)) ?? -1; e >= 0; e = next[e]) {
        const h = id[e];
        if (b.seen[h] === now) continue;
        b.seen[h] = now;
        const dx = ball[h * 4] - c[0], dy = ball[h * 4 + 1] - c[1], dz = ball[h * 4 + 2] - c[2], r = ball[h * 4 + 3];
        const up = dx * Z[0] + dy * Z[1] + dz * Z[2];
        if (up < HAIR - r || up > over + r || dx * dx + dy * dy + dz * dz - up * up > (far + r) ** 2) continue;
        for (let q = 0; q < (faces[h * 4 + 3] === faces[h * 4] ? 1 : 2); q++) {
          count = 0;
          corner(pos, faces[h * 4] * 3);
          corner(pos, faces[h * 4 + 1 + q] * 3);
          corner(pos, faces[h * 4 + 2 + q] * 3);
          for (const l of sights) for (let u = 2, v = 0; v < 3; u = v++) {
            if (ph[u] >= l.h === ph[v] >= l.h) continue;
            const s = (l.h - ph[u]) / (ph[v] - ph[u]);
            l.shut.push(px[u] + (px[v] - px[u]) * s, py[u] + (py[v] - py[u]) * s);
          }
          keep(0, 0, -1, over);
          for (const l of sights) { // (the higher last: it is cut from what the lower left)
            keep(0, 0, 1, -l.h);
            if (count === 0 || area() < 1e-8) break; // (its back, or its edge)
            for (let u = 0; u < count; u++) l.over.push(px[u], py[u]);
            l.end.push(l.over.length);
          }
        }
      }
    }
  }

  const lids: number[] = [];
  const lies = (b: Body, c: Body): boolean => (c === b || c.A.ground) && !c.A.laid;
  /**
   * Which cells of face `g` of `b` one smooth surface, the ground's or another of its own mesh, lies over whole, near enough that they would be
   * seen through its joints. One of its own mesh hides none that is seen from the side, in the gap between the two (2026-12-22: a wall four
   * centimetres behind a panel of its mesh was not drawn, nor its flat face): it touches it, or stands on it closed all round.
   */
  function covered(b: Body, g: number): Uint8Array | null {
    const A = b.A;
    if (!b.hides || A.laid) return null;
    const n = A.planes, q = g * 8;
    if (n[q] * n[q + 4] + n[q + 1] * n[q + 5] + n[q + 2] * n[q + 6] < 0.9999) return null; // (folded: no plane to measure from)
    lid.at.length = lid.end.length = lid.id.length = lid.reach.length = lid.box.length = 0;
    frame(A.pos, A.faces[g * 4] * 3, A.faces[g * 4 + 1] * 3, n, q);
    for (const c of bodies.values()) {
      if (!lies(b, c)) continue;
      const C = c.A;
      for (let i = about(b, g, c, 0, over, lids) - 1; i >= 0; i--) {
        const h = lids[i];
        if (C.still[h]) continue;
        for (let k = 0; k < (C.faces[h * 4 + 3] === C.faces[h * 4] ? 1 : 2); k++) {
          const m = h * 8 + k * 4;
          if (C.planes[m] * Z[0] + C.planes[m + 1] * Z[1] + C.planes[m + 2] * Z[2] < turned) continue;
          count = 0;
          corner(C.pos, C.faces[h * 4] * 3);
          corner(C.pos, C.faces[h * 4 + 1 + k] * 3);
          corner(C.pos, C.faces[h * 4 + 2 + k] * 3);
          keep(0, 0, 1, -APART);
          keep(0, 0, -1, over);
          if (count > 0) putLid(C.region[h] * 2 + (c === b ? 0 : 1), C.deep / share); // (one ground at a place: a chunk's)
        }
      }
    }
    if (lid.end.length === 0) return null;
    const { U, V, at } = layOut(A, g, t);
    const out = new Uint8Array(U * V);
    let any = false;
    const sums = new Map<number, number>(), tops = new Map<number, [least: number, most: number]>();
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
      const o = (j * (U + 1) + i) * 3;
      outline(at, o, o + 3, o + (U + 2) * 3, o + (U + 1) * 3);
      count = 0;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let s = 0; s < 4; s++) {
        px[count] = rim.x[s];
        py[count++] = rim.y[s];
        x0 = Math.min(x0, rim.x[s]);
        y0 = Math.min(y0, rim.y[s]);
        x1 = Math.max(x1, rim.x[s]);
        y1 = Math.max(y1, rim.y[s]);
      }
      const whole = area();
      if (whole <= 0) continue; // (drawn together to a line: none)
      sums.clear();
      tops.clear();
      let near = false;
      for (let l = 0, from = 0; l < lid.end.length; from = lid.end[l++]) {
        const w = l * 4;
        if (lid.box[w] >= x1 || lid.box[w + 1] >= y1 || lid.box[w + 2] <= x0 || lid.box[w + 3] <= y0) continue;
        count = 0;
        for (let s = from; s < lid.end[l]; s += 3) {
          px[count] = lid.at[s];
          py[count] = lid.at[s + 1];
          ph[count++] = lid.at[s + 2];
        }
        within();
        if (count === 0) continue;
        let [low, high] = tops.get(lid.id[l]) ?? [Infinity, 0];
        for (let s = 0; s < count; s++) {
          if (ph[s] < lid.reach[l]) near = true;
          low = Math.min(low, ph[s]);
          high = Math.max(high, ph[s]);
        }
        tops.set(lid.id[l], [low, high]);
        sums.set(lid.id[l], (sums.get(lid.id[l]) ?? 0) + area());
      }
      if (!near) continue;
      for (const [id, s] of sums) {
        if (s <= whole * 0.999) continue;
        const [low, high] = tops.get(id)!;
        if (id % 2 === 0 && high > HAIR) {
          const x = (rim.x[0] + rim.x[1] + rim.x[2] + rim.x[3]) / 4, y = (rim.y[0] + rim.y[1] + rim.y[2] + rim.y[3]) / 4, far = DEEP * high + Math.hypot(x1 - x0, y1 - y0) / 2;
          stands(b, x, y, far, Math.max((low + high) / 4, HAIR)); // (half way up to the lid over its middle)
          if (sights.some((l) => seenInto(x, y, far, l))) continue;
        }
        out[j * U + i] = 1;
      }
      any ||= out[j * U + i] === 1;
    }
    return any ? out : null;
  }

  function buried(b: Body, g: number): Uint8Array | null {
    let u = b.buried.get(g);
    if (u === undefined) b.buried.set(g, (u = covered(b, g)));
    return u;
  }

  const same = (a: Uint8Array | null, b: Uint8Array | null): boolean => a === b || (!!a && !!b && a.every((x, i) => x === b[i]));

  return {
    add(key, A, twoSided) {
      const b: Body = { key, A, hides: !twoSided && A.deep > 0, seen: new Int32Array(A.count), under: new Map(), buried: new Map() };
      bodies.set(key, b);
      const changed: number[] = [];
      for (const o of bodies.values()) {
        if (o === b || apart(o.A.box, A.box, over)) continue;
        let other = false;
        if (lies(o, b)) for (const [g, was] of o.buried) {
          if (about(o, g, b, 0, over, lids) === 0) continue;
          const now = covered(o, g);
          if (same(was, now)) continue;
          o.buried.set(g, now);
          other = true;
        }
        for (const [f, was] of o.under) {
          const more = behind(o, f, b);
          if (!more) continue;
          o.under.set(f, Float64Array.from([...(was ?? []), ...more]));
          other = true;
        }
        if (other) changed.push(o.key);
      }
      return changed;
    },
    remove(key) {
      const b = bodies.get(key);
      if (!b) return [];
      bodies.delete(key);
      const changed = new Set<number>();
      for (const o of bodies.values()) {
        if (apart(o.A.box, b.A.box, over)) continue;
        if (b.A.ground && [...o.buried.values()].some((x) => x)) { // what it buried is seen again, and holds what lies over it
          o.buried.clear();
          for (const x of bodies.values()) if (!apart(x.A.box, o.A.box, over)) {
            x.under.clear();
            changed.add(x.key);
          }
        }
        for (const [f, was] of o.under) {
          if (!was) continue;
          const left: number[] = [];
          for (let i = 0; i < was.length; i += HELD) if (was[i + HELD - 1] !== key) left.push(...was.subarray(i, i + HELD));
          if (left.length === was.length) continue;
          o.under.set(f, left.length > 0 ? Float64Array.from(left) : null);
          changed.add(o.key); // (what it held goes in as far as it may now: a face once cut is not cut again of itself)
        }
      }
      return [...changed];
    },
    of(key, f) {
      const b = bodies.get(key);
      if (!b) return null;
      const A = b.A;
      const gone = buried(b, f);
      if (A.still[f]) return gone && { buried: gone, share: null };
      // what holds the faces that meet at each of its corners
      const { from, face } = facesAt(A);
      const places = [0, 1, 2, 3].map((k) => A.place[A.faces[f * 4 + k]]);
      const at = places.map((p) => face.subarray(from[p], from[p + 1]));
      let any = false;
      for (const list of at) for (const x of list) if (A.most[x] < 1 || under(b, x)) any = true;
      if (!any) return gone && { buried: gone, share: null };
      const holds: ({ most: number; by: Float64Array[] } | undefined)[] = []; // (the least their girths let them go in, and what lies behind them)
      const held = (where: number): { most: number; by: Float64Array[] } => {
        if (holds[where]) return holds[where];
        const those = where === 8 ? [f] : where < 4 ? [...at[where]] : [...at[where - 4]].filter((x) => at[(where - 3) % 4].includes(x));
        return (holds[where] = { most: Math.min(...those.map((x) => A.most[x])), by: those.map((x) => under(b, x)).filter((x) => x !== null) });
      };
      return {
        buried: gone,
        share(x, y, z, where) {
          const { most, by } = held(where);
          let room = Infinity;
          for (const u of by) for (let i = 0; i < u.length; i += HELD) {
            const dx = Math.max(u[i + 5] - x, 0, x - u[i + 8]), dy = Math.max(u[i + 6] - y, 0, y - u[i + 9]), dz = Math.max(u[i + 7] - z, 0, z - u[i + 10]);
            if (dx * dx + dy * dy + dz * dz > NEAR * NEAR) continue;
            room = Math.min(room, Math.max(u[i + 4], u[i] * x + u[i + 1] * y + u[i + 2] * z - u[i + 3], 0));
          }
          return Math.min((share * room) / A.deep, most);
        },
      };
    },
  };
}
