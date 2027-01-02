/**
 * The face a blade leaves (docs/IMPACT.md §7), built on the ring in which a limb was parted (flesh.ts): the wall of skin and fat, the skin drawn
 * back from it, the muscle in its bundles, each at its own height, the bone standing out of it with its marrow, a few sinews. Its page is fleshPage.ts. Of Three.js only the filling of an outline.
 */

import { ShapeUtils, Vector2 } from 'three';
import type { Matter } from '../../data/impact';
import { CUTAWAY, STUMP } from '../../data/stumpTuning';
import type { V } from '../physics/turns';
import { carriersOf, fourOf, placeOf, planeOf, type Flesh, type Four, type Fresh, type HalfFlesh, type Made, type Ring } from './flesh';
import { bundleAt, onBit, onFace, type Bit, type FaceRow } from './fleshPage';

/** What stands in the middle of a limb. */
export type Inside = 'one' | 'two' | 'spine' | 'none' | 'horn';
export interface Face {
  matter: Matter;
  inside: Inside;
  ragged: number; // 0 a keen edge's work, 1 an axe's
  r: number; // metres, half the limb's breadth there
  seed: number;
}

const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a: V, b: V, k: number): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const hash = (a: number, b: number, c: number): number => {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const ease = (t: number): number => t * t * (3 - 2 * t);
function noise3([x, y, z]: V, seed: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  let out = 0;
  for (let c = 0; c < 8; c++) {
    const [a, b, d] = [c & 1, (c >> 1) & 1, c >> 2];
    out += hash(i + a, j + b, (k + d) * 1.7 + seed) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w);
  }
  return out;
}

/** How a length told for a man's forearm grows with the limb it is on. */
const grown = (r: number): number => (r / STUMP.span) ** STUMP.grows;

/** How far the skin draws back from where the blade went, metres, by the place: in tongues, the further the more it was torn. */
export function drawsBack(face: Face): (p: V) => number {
  const { back } = CUTAWAY[face.matter];
  const by = back * grown(face.r) * (0.7 + 0.6 * face.ragged);
  const size = STUMP.tongues.size * grown(face.r);
  return (p) => by * (0.3 + (STUMP.tongues.most - 0.3) * noise3([p[0] / size, p[1] / size, p[2] / size], face.seed) ** 2.2);
}

/** A piece of raw surface as it is put together: its vertices are laid on the half once their normals are known. */
class Surface {
  private readonly at: { from: Made | Fresh; p: V; uv: [number, number]; ao: number }[] = [];
  private readonly faces: number[] = [];

  constructor(private readonly by: Four) {}

  fresh(p: V, uv: [number, number], ao = 1): number {
    return this.at.push({ from: { p, by: this.by }, p, uv, ao }) - 1;
  }

  edge(from: Made, p: V, uv: [number, number], ao = 1): number {
    return this.at.push({ from, p, uv, ao }) - 1;
  }

  tri(a: number, b: number, c: number): void {
    this.faces.push(a, b, c);
  }

  /** A band between two loops of as many, the inner one further along the way it faces. */
  band(outer: readonly number[], inner: readonly number[]): void {
    outer.forEach((a, k) => {
      const b = outer[(k + 1) % outer.length];
      const [c, d] = [inner[(k + 1) % inner.length], inner[k]];
      this.tri(a, b, c);
      this.tri(a, c, d);
    });
  }

  fan(loop: readonly number[], middle: number): void {
    loop.forEach((a, k) => this.tri(a, loop[(k + 1) % loop.length], middle));
  }

  lay(half: HalfFlesh): void {
    const n = this.at.map((): V => [0, 0, 0]);
    for (let t = 0; t < this.faces.length; t += 3) {
      const [a, b, c] = [this.faces[t], this.faces[t + 1], this.faces[t + 2]];
      const f = cross(sub(this.at[b].p, this.at[a].p), sub(this.at[c].p, this.at[a].p));
      for (const v of [a, b, c]) for (let k = 0; k < 3; k++) n[v][k] += f[k];
    }
    const ids = this.at.map(({ from, uv, ao }, v) => {
      const l = Math.hypot(...n[v]) || 1;
      return half.lay(from, { uv, n: [n[v][0] / l, n[v][1] / l, n[v][2] / l], ao });
    });
    for (const v of this.faces) half.raw.push(ids[v]);
  }
}

/** The outline of a ring in the plane square to `out`, seen from its middle: how far it is that way, and how far off the plane it lies there. */
function outlineOf(at: readonly V[], middle: V, ex: V, ey: V, out: V): (angle: number) => [r: number, off: number] {
  const flat = at.map((p) => {
    const d = sub(p, middle);
    return [dot(d, ex), dot(d, ey), dot(d, out)] as const;
  });
  const mean = flat.reduce((s, [x, y]) => s + Math.hypot(x, y), 0) / flat.length;
  return (angle) => {
    const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
    let [far, off] = [0, 0];
    for (let k = 0; k < flat.length; k++) {
      const [a, b] = [flat[k], flat[(k + 1) % flat.length]];
      const [da, db] = [a[1] * cx - a[0] * cy, b[1] * cx - b[0] * cy]; // (either side of the ray)
      if (da > 0 === db > 0) continue;
      const t = da / (da - db);
      const r = (a[0] + (b[0] - a[0]) * t) * cx + (a[1] + (b[1] - a[1]) * t) * cy;
      if (r > far) [far, off] = [r, a[2] + (b[2] - a[2]) * t];
    }
    return [Math.max(far, 0.25 * mean), off];
  };
}

/** Where the bones stand in a face, and how thick: in shares of its radius. */
const BONES: Readonly<Record<Inside, readonly (readonly [x: number, y: number, r: number])[]>> = {
  one: [[0, 0.02, 0.28]], two: [[-0.24, -0.02, 0.21], [0.29, 0, 0.17]], spine: [[0, -0.16, 0.31]], none: [], horn: [],
};

/** Closes one ring of a half with its face. */
export function capRing(half: HalfFlesh, ring: Ring, face: Face): void {
  const { whole, off } = half;
  const m = CUTAWAY[face.matter];
  const out: V = off ? [-ring.out[0], -ring.out[1], -ring.out[2]] : ring.out;
  const points = off ? [...ring.points].reverse() : ring.points; // (turned as a right hand has it about the way this half's face looks)
  const at = points.map((p) => placeOf(whole, p));
  const middle = ring.middle;
  const [ex, ey] = planeOf(out);
  const outline = outlineOf(at, middle, ex, ey, out);
  const row: FaceRow = face.inside === 'spine' ? 'neck' : face.inside === 'none' ? 'soft' : 'limb';
  // the page is turned so that a neck's windpipe lies at its front; a limb's as chance has it, alike on both halves
  const front = Math.atan2(ey[2], ex[2]);
  const turn = face.inside === 'spine' ? front - Math.PI / 2 : hash(face.seed, 5, 1) * 6.28 * (off ? -1 : 1);
  const r = Math.sqrt(ring.area / Math.PI);
  const g = grown(r);

  const share = new Map<number, number>(); // the whole face goes with the bones that carry its edge
  for (const p of points) {
    const [bones, weights] = carriersOf(whole, p);
    for (let k = 0; k < 4; k++) if (weights[k] > 0) share.set(bones[k], (share.get(bones[k]) ?? 0) + weights[k]);
  }
  const s = new Surface(fourOf(share));

  const place = (angle: number, k: number, up: number): V => {
    const [far, lies] = outline(angle);
    return plus(plus(plus(middle, ex, Math.cos(angle) * far * k), ey, Math.sin(angle) * far * k), out, up + lies * k * k);
  };
  const page = (angle: number, k: number): [number, number] => onFace(row, Math.cos(angle - turn) * k, Math.sin(angle - turn) * k);
  const rise = (angle: number, k: number): number => { // how high its muscle stands there
    const [which, seam] = bundleAt(row, Math.cos(angle - turn) * k, Math.sin(angle - turn) * k);
    const own = row === 'soft' ? 0.4 * Math.sin((angle - turn) * 9) : 1.5 * hash(which, face.seed, 2) - 0.6;
    const torn = (0.35 + 0.5 * face.ragged) * (2 * hash(Math.round(angle * 40), Math.round(k * 40), face.seed) - 1);
    return m.lumps * g * (own * (1 + face.ragged * 0.4) + torn - (seam < 0.12 ? 0.45 : 0)) + m.dome * r * (1 - k * k);
  };

  const spokes = clamp(Math.round((r * 2 * Math.PI) / (0.014 * g)), STUMP.spokes[0], STUMP.spokes[1]);
  const loop = (k: number, up: (angle: number) => number, ao: number): number[] => Array.from({ length: spokes }, (_, i) => {
    const angle = (i / spokes) * Math.PI * 2;
    return s.fresh(place(angle, k, up(angle)), page(angle, k), ao);
  });
  const fat = (angle: number): number => m.bulge * g * (0.5 + hash(Math.round(angle * 3), face.seed, 7));
  const inner = 1 - m.rind;
  const loops = face.inside === 'horn' ? [loop(0.97, () => 0, 1), loop(0.55, () => -0.002 * g, 0.8)] : [
    loop(1 - m.rind * 0.12, (a) => 0.3 * fat(a), 0.9),
    loop(1 - m.rind * 0.5, fat, 1),
    loop(inner, (a) => Math.min(0, rise(a, inner)) - 0.15 * m.lumps * g, 0.72),
    loop(inner * 0.86, (a) => rise(a, inner * 0.86), 0.95),
    loop(inner * 0.55, (a) => rise(a, inner * 0.55), 0.95),
    loop(inner * 0.3, (a) => rise(a, inner * 0.3) * 0.6 - 0.3 * m.lumps * g, 0.7),
  ];
  if (face.inside === 'horn') loops.push([]);
  for (let k = 1; k < loops.length; k++) if (loops[k].length) s.band(loops[k - 1], loops[k]);
  const last = loops[loops.length - 1].length ? loops[loops.length - 1] : loops[loops.length - 2];
  s.fan(last, s.fresh(place(0, 0, m.dome * r - (m.bone ? 0.3 * m.lumps * g : 0)), page(0, 0), 0.8));

  // the wall of skin and fat, from where the skin now ends to the outermost loop: two loops of other lengths, walked together by their angles
  const rim = points.map((p, k) => {
    const d = sub(at[k], middle);
    const angle = Math.atan2(dot(d, ey), dot(d, ex));
    const drawn = half.rim(p);
    return { angle, v: s.edge(drawn, placeOf(whole, drawn), page(angle, 1), 0.85) };
  });
  zip(s, rim, loops[0]);
  if (at.some((p) => Math.abs(dot(sub(p, middle), out)) > UNEVEN * r)) backing(s, rim.map(({ v }) => v), at.map((p) => [dot(sub(p, middle), ex), dot(sub(p, middle), ey)] as const));

  if (m.bone || face.inside === 'spine') for (const [k, [x, y, wide]] of BONES[face.inside].entries()) {
    const angle = Math.atan2(y, x) + turn;
    shaft(s, place(angle, Math.hypot(x, y), 0), ex, ey, out, wide * r, m.proud * g * (0.75 + 0.6 * hash(face.seed, k, 3)), g, face, k);
  }
  const strings = Math.round(m.strings * (0.4 + face.ragged));
  for (let k = 0; k < strings; k++) { // sinews drawn out over it, and flaps of its skin turned back over the edge
    const angle = hash(face.seed, k, 4) * 6.28;
    const flap = k % 2 === 1;
    const k0 = flap ? 0.93 : 0.35 + 0.35 * hash(face.seed, k, 6);
    const way = angle + (flap ? 0 : (hash(face.seed, k, 8) - 0.5) * 2.4);
    const along = plus(plus([0, 0, 0], ex, Math.cos(way)), ey, Math.sin(way));
    const long = (flap ? 0.011 : 0.026) * (0.7 + 0.8 * hash(face.seed, k, 9)) * g;
    strip(s, place(angle, k0, flap ? 0 : rise(angle, k0) - 0.001 * g), along, out, long, (flap ? 0.013 : 0.0026) * g, 0.0016 * g, flap);
  }
  s.lay(half);
}

/** How far off one plane a ring may lie, in shares of its radius, before the face laid over it may leave a gap somewhere, and is backed. */
const UNEVEN = 0.12;

/** Closes a ring from edge to edge, whatever its outline, under the face that is laid over it: a limb that no plane parts by itself (a spine out of a web, the root of a wing) is cut along a line that winds. */
function backing(s: Surface, rim: readonly number[], flat: readonly (readonly [number, number])[]): void {
  for (const [a, b, c] of ShapeUtils.triangulateShape(flat.map(([x, y]) => new Vector2(x, y)), [])) s.tri(rim[a], rim[b], rim[c]);
}

/** Closes the band between a rim and a loop of another number of points, both turned the same way. */
function zip(s: Surface, rim: readonly { angle: number; v: number }[], loop: readonly number[]): void {
  const n = rim.length;
  const first = rim.reduce((best, { angle }, k) => (((angle + 7) % 6.2832) < ((rim[best].angle + 7) % 6.2832) ? k : best), 0); // (from the one next past the loop's own beginning)
  const start = ((rim[first].angle % 6.2832) + 6.2832) % 6.2832;
  const way: number[] = [0];
  for (let k = 1; k <= n; k++) {
    let step = rim[(first + k) % n].angle - rim[(first + k - 1) % n].angle;
    if (step < -Math.PI) step += Math.PI * 2;
    if (step > Math.PI) step -= Math.PI * 2;
    way.push(Math.max(way[k - 1], way[k - 1] + step)); // (a dent in the outline is not walked back over)
  }
  const all = way[n] || 1;
  const m = loop.length;
  const from = Math.round((start / (Math.PI * 2)) * m);
  for (let i = 0, j = 0; i < n || j < m;) {
    const [a, b] = [rim[(first + i) % n].v, loop[(from + j) % m]];
    if (j >= m || (i < n && way[i + 1] / all <= (j + 1) / m)) s.tri(a, rim[(first + ++i) % n].v, b);
    else s.tri(a, loop[(from + ++j) % m], b);
  }
}

/** A bone cut through: its shaft standing out of the flesh, its end, and its marrow. */
function shaft(s: Surface, foot: V, ex: V, ey: V, out: V, r: number, proud: number, g: number, face: Face, which: number): void {
  const sides = 9;
  const ring = (wide: number, up: (k: number) => number, uv: (k: number) => [number, number], ao: number): number[] => Array.from({ length: sides }, (_, k) => {
    const a = (k / sides) * Math.PI * 2;
    const own = wide * (0.9 + 0.2 * hash(k, which, face.seed)); // (no bone is round)
    return s.fresh(plus(plus(plus(foot, ex, Math.cos(a) * own), ey, Math.sin(a) * own), out, up(k)), uv(k), ao);
  });
  const jag = (k: number): number => proud + g * (0.0012 + 0.0065 * face.ragged) * (hash(k, face.seed, which + 11) * 2 - 1) + (face.ragged > 0.6 && k === Math.floor(hash(face.seed, which, 12) * sides) ? 0.008 * g : 0); // (an axe leaves a splinter)
  const side = (bit: Bit, y: number) => (k: number): [number, number] => onBit(bit, Math.abs(1 - (2 * k) / sides), y);
  const round = (k0: number) => (k: number): [number, number] => onBit('end', 0.5 + 0.5 * k0 * Math.cos((k / sides) * 6.28), 0.5 + 0.5 * k0 * Math.sin((k / sides) * 6.28));
  s.band(ring(r * 1.04, () => -0.009 * g, side('shaft', 0), 0.55), ring(r, jag, side('shaft', 1), 1));
  const end = ring(r, jag, round(1), 1);
  const hollow = ring(r * 0.58, (k) => jag(k) - 0.0016 * g, round(0.6), 0.9);
  s.band(end, hollow);
  s.fan(hollow, s.fresh(plus(foot, out, proud - 0.005 * g), onBit('end', 0.5, 0.5), 0.6));
}

/** How a strip lies along its length: how far on, how far out of the face, how broad. A sinew arches over the flesh and lies down on it again; a flap of skin turns back over the edge. */
const LIES = { sinew: [[0, 0, 1], [0.3, 0.24, 0.8], [0.7, 0.2, 0.65], [1, 0.02, 0.3]], flap: [[0, 0, 1], [0.4, 0.14, 0.95], [0.78, -0.16, 0.8], [0.9, -0.85, 0.4]] } as const;

/** A sinew or a flap of skin still hanging on it. */
function strip(s: Surface, foot: V, along: V, out: V, long: number, wide: number, thick: number, flap: boolean): void {
  const across = cross(out, along);
  const bit: Bit = flap ? 'inside' : 'sinew';
  const lies = LIES[flap ? 'flap' : 'sinew'];
  const rings = lies.map(([on, up, broad], k) => {
    const at = plus(plus(foot, along, on * long), out, up * long);
    const y = k / (lies.length - 1);
    return ([[-1, 1, 0], [-1, -1, 0.1], [1, -1, 0.9], [1, 1, 1]] as const).map(([x, z, u]) => s.fresh(plus(plus(at, across, (x * wide * broad) / 2), out, (z * thick) / 2), onBit(bit, u, y), 1));
  });
  for (let k = 1; k < rings.length; k++) s.band(rings[k - 1], rings[k]);
  s.fan(rings[rings.length - 1], s.fresh(plus(plus(foot, along, lies[3][0] * long * 1.06), out, lies[3][1] * long * 1.06), onBit(bit, 0.5, 1), 1));
}

/** Whether `inner` lies within `outer`, both in one plane: what is under a sleeve is hidden with it. */
export function within(whole: Flesh, inner: Ring, outer: Ring): boolean {
  if (dot(inner.out, outer.out) < 0.98 || Math.abs(dot(sub(inner.middle, outer.middle), outer.out)) > 0.01) return false;
  const [ex, ey] = planeOf(outer.out);
  const outline = outlineOf(outer.points.map((p) => placeOf(whole, p)), outer.middle, ex, ey, outer.out);
  const d = sub(inner.middle, outer.middle);
  return Math.hypot(dot(d, ex), dot(d, ey)) < outline(Math.atan2(dot(d, ey), dot(d, ex)))[0];
}

/** Half how thick a ring is, metres: of a round one its radius; of a lock of hair, a strap or a hem next to nothing, however long it is. */
export function stout(whole: Flesh, ring: Ring): number {
  const at = ring.points.map((p) => placeOf(whole, p));
  const round = at.reduce((sum, p, k) => sum + Math.hypot(...sub(p, at[(k + 1) % at.length])), 0);
  return (2 * ring.area) / (round || 1);
}

/** Closes a ring that has no flesh in it with its own surface, from one side of it to the other. */
export function closeRing(half: HalfFlesh, ring: Ring): void {
  const points = half.off ? [...ring.points].reverse() : ring.points;
  const v = points.map(({ i, j, t }) => half.between(i, j, t));
  let [a, b] = [0, v.length - 1];
  while (b - a > 1) {
    half.skin.push(v[a], v[a + 1], v[b]);
    a++;
    if (b - a > 1) half.skin.push(v[a], v[b - 1], v[b--]);
  }
}
