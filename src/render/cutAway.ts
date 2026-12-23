/**
 * Geometry cut by boxes (2026-12-22, out of doorClear.ts): a triangle split at a box's faces and what lies within it left out, every
 * attribute of the new points mixed from the old. `cutAway` takes out of a geometry all that lies in any of the boxes: what a house's
 * roofs and dressings would show inside its rooms (render/dungeonShell.ts). A solid cut so is open at the cut: only for one whose cut is
 * buried. Render only.
 */

import * as THREE from 'three';

export interface CutBox { min: readonly [number, number, number]; max: readonly [number, number, number] }

export type Vert = number[]; // every attribute's components, end to end

/** Splits `poly` by the plane `axis` = `at`: the part on the side `keepAbove` (true: greater) and the rest. */
function split(poly: Vert[], axis: number, at: number, above: boolean): [Vert[], Vert[]] {
  const [kept, rest]: [Vert[], Vert[]] = [[], []];
  const side = (v: Vert): number => (above ? v[axis]! - at : at - v[axis]!);
  for (let i = 0; i < poly.length; i++) {
    const [a, b] = [poly[i]!, poly[(i + 1) % poly.length]!];
    const [sa, sb] = [side(a), side(b)];
    (sa > 0 ? kept : rest).push(a);
    if ((sa > 0) !== (sb > 0) && sa !== sb) {
      const t = sa / (sa - sb);
      const v = a.map((x, k) => x + (b[k]! - x) * t);
      v[axis] = at;
      kept.push(v);
      rest.push(v.slice());
    }
  }
  return [kept.length >= 3 ? kept : [], rest.length >= 3 ? rest : []];
}

/** The parts of triangle `tri` outside box `p`, as polygons. */
export function outside(tri: Vert[], p: CutBox): Vert[][] {
  const out: Vert[][] = [];
  let left = tri;
  for (let axis = 0; axis < 3 && left.length; axis++) {
    for (const above of [false, true]) {
      if (!left.length) break;
      const [beyond, within] = split(left, axis, above ? p.max[axis]! : p.min[axis]!, above);
      if (beyond.length) out.push(beyond);
      left = within;
    }
  }
  return out; // (what is left, within every plane, is in the box: dropped)
}

export const touches = (tri: Vert[], p: CutBox): boolean => [0, 1, 2].every((k) => tri.some((v) => v[k]! > p.min[k]!) && tri.some((v) => v[k]! < p.max[k]!));

/** The same of a triangle whose nine numbers begin at `i` of an array of points. */
function reaches(at: ArrayLike<number>, i: number, p: CutBox): boolean {
  for (let k = 0; k < 3; k++) {
    const [a, b, c, lo, hi] = [at[i + k]!, at[i + 3 + k]!, at[i + 6 + k]!, p.min[k]!, p.max[k]!];
    if (!((a > lo || b > lo || c > lo) && (a < hi || b < hi || c < hi))) return false;
  }
  return true;
}

const areaOf = (poly: Vert[]): number => {
  let [x, y, z] = [0, 0, 0];
  for (let k = 1; k + 1 < poly.length; k++) {
    const [a, b, c] = [poly[0]!, poly[k]!, poly[k + 1]!];
    const [u, v] = [[b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!]];
    x += u[1]! * v[2]! - u[2]! * v[1]!; y += u[2]! * v[0]! - u[0]! * v[2]!; z += u[0]! * v[1]! - u[1]! * v[0]!;
  }
  return Math.hypot(x, y, z) / 2;
};

/** Whether triangle `tri` has any of its area in box `p` (a face lying on its plane has none). */
export function enters(tri: Vert[], p: CutBox): boolean {
  if (!touches(tri, p)) return false;
  const whole = areaOf(tri);
  const kept = outside(tri, p).reduce((s, poly) => s + areaOf(poly), 0);
  return whole - kept > Math.max(1e-6, whole * 1e-4);
}

/** A geometry's attributes, its position's first (a point's [0..2] is where it is). */
const attributesOf = (g: THREE.BufferGeometry): [string, THREE.BufferAttribute][] =>
  Object.keys(g.attributes).sort((a, b) => (a === 'position' ? -1 : b === 'position' ? 1 : 0)).map((n) => [n, g.getAttribute(n) as THREE.BufferAttribute]);

/** Reads a point of `flat` (a geometry with no index) as every attribute's components. */
export function vertsOf(flat: THREE.BufferGeometry): (i: number) => Vert {
  const attrs = attributesOf(flat);
  return (i) => attrs.flatMap(([, a]) => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]!));
}

/** The geometry of the triangles `kept` of `flat` as they are and those `made` by a cut, with what `g` knows of itself; null where none is left. */
export function remade(g: THREE.BufferGeometry, flat: THREE.BufferGeometry, kept: readonly number[], made: readonly Vert[][]): THREE.BufferGeometry | null {
  if (!kept.length && !made.length) return null;
  const out = new THREE.BufferGeometry();
  let off = 0;
  for (const [n, a] of attributesOf(flat)) {
    const size = a.itemSize;
    const arr = new (a.array.constructor as Float32ArrayConstructor)((kept.length + made.length) * 3 * size); // (an integer attribute stays one)
    let w = 0;
    for (const t of kept) for (let k = 0; k < 3 * size; k++) arr[w++] = a.array[t * 3 * size + k]!;
    for (const tri of made) for (const v of tri) {
      const part = v.slice(off, off + size);
      if (n === 'normal') { // (a point made on a cut is a mix of two: made whole again)
        const l = Math.hypot(...part) || 1;
        for (let k = 0; k < size; k++) part[k] = part[k]! / l;
      }
      for (const x of part) arr[w++] = x;
    }
    out.setAttribute(n, new THREE.BufferAttribute(arr, size, a.normalized));
    off += size;
  }
  out.userData = { ...g.userData };
  return out;
}

/** `g` without what of it lies in any of `boxes` (`g` itself where nothing did; null where nothing is left). */
export function cutAway(g: THREE.BufferGeometry, boxes: readonly CutBox[]): THREE.BufferGeometry | null {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const near = boxes.filter((p) => b.min.x < p.max[0] && b.max.x > p.min[0] && b.min.y < p.max[1] && b.max.y > p.min[1] && b.min.z < p.max[2] && b.max.z > p.min[2]);
  if (!near.length) return g;
  const flat = g.index ? g.toNonIndexed() : g;
  const vert = vertsOf(flat);
  const [kept, made]: [number[], Vert[][]] = [[], []];
  const at = flat.getAttribute('position').array;
  const count = Math.floor(flat.getAttribute('position').count / 3);
  for (let t = 0; t < count; t++) {
    if (!near.some((p) => reaches(at, t * 9, p))) { kept.push(t); continue; } // (most of a house's faces: known from where their corners are, before anything is made of them)
    const tri = [vert(t * 3), vert(t * 3 + 1), vert(t * 3 + 2)];
    if (!near.some((p) => enters(tri, p))) { kept.push(t); continue; }
    let polys: Vert[][] = [tri];
    for (const p of near) polys = polys.flatMap((poly) => (touches(poly, p) ? outside(poly, p) : [poly]));
    for (const poly of polys) for (let k = 1; k + 1 < poly.length; k++) made.push([poly[0]!, poly[k]!, poly[k + 1]!]);
  }
  return kept.length === count ? g : remade(g, flat, kept, made);
}

/** Each triangle's connected piece: triangles that share a point are one piece. */
export function connected(count: number, p: ArrayLike<number>): Int32Array {
  const root = new Int32Array(count).map((_, t) => t);
  const find = (t: number): number => {
    while (root[t] !== t) t = root[t] = root[root[t]!]!;
    return t;
  };
  // the corners, a tenth of a millimetre apart at least, in a table of their own: a room's things are read by the thousand as it is built
  const n = count * 3;
  const q = new Int32Array(n * 3);
  for (let i = 0; i < q.length; i++) q[i] = Math.round(p[i]! * 1e4);
  let size = 16;
  while (size < n * 2) size *= 2;
  const slots = new Int32Array(size).fill(-1); // the first corner seen at each place
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [q[i * 3]!, q[i * 3 + 1]!, q[i * 3 + 2]!];
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
    h = (h ^ (h >>> 15)) & (size - 1);
    for (let o = slots[h]!; o >= 0; o = slots[(h = (h + 1) & (size - 1))]!) if (q[o * 3] === x && q[o * 3 + 1] === y && q[o * 3 + 2] === z) break;
    const o = slots[h]!;
    const t = (i / 3) | 0;
    if (o < 0) slots[h] = i;
    else root[find((o / 3) | 0)] = find(t);
  }
  for (let t = 0; t < count; t++) root[t] = find(t);
  return root;
}

/** The points of a geometry's faces, three to each, whether it has an index or not. */
function cornersOf(g: THREE.BufferGeometry): ArrayLike<number> {
  const [p, idx] = [g.getAttribute('position').array, g.index?.array];
  if (!idx) return p;
  const out = new Float32Array(idx.length * 3);
  for (let i = 0; i < idx.length; i++) {
    const at = idx[i]! * 3;
    out[i * 3] = p[at]!;
    out[i * 3 + 1] = p[at + 1]!;
    out[i * 3 + 2] = p[at + 2]!;
  }
  return out;
}

/** The boxes about each connected piece of `g`. */
export function piecesOf(g: THREE.BufferGeometry): { min: [number, number, number]; max: [number, number, number] }[] {
  const p = cornersOf(g);
  const count = Math.floor(p.length / 9);
  const piece = connected(count, p);
  const out = new Map<number, { min: [number, number, number]; max: [number, number, number] }>();
  for (let t = 0; t < count; t++) {
    let b = out.get(piece[t]!);
    if (!b) out.set(piece[t]!, (b = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }));
    for (let i = t * 3; i < t * 3 + 3; i++) for (let k = 0; k < 3; k++) {
      const v = p[i * 3 + k]!;
      if (v < b.min[k]!) b.min[k] = v;
      if (v > b.max[k]!) b.max[k] = v;
    }
  }
  return [...out.values()];
}
