/**
 * The clear passage of a dungeon's doorways (2026-12-15): the opening itself, through the wall, and a stride into the room on each side,
 * from above the floor's own dressing to just under the lintel; a window's the same, so nothing stands before its grate. Nothing dressed
 * into a room may stand in one (tests/doorClearance.test.ts): a room's own builder (render/roomOwn.ts) lays rails, beams, roots, stains
 * and hangings along its walls by its tale, and a run of them would carry on across an opening. `clearOfDoors` takes out of a geometry
 * each connected piece that reaches into a passage, whole, so no solid is left hollow at a cut or split into a stub and a floating head;
 * only what is flat (a stain worked into a wall's face, render/wallWash.ts) is cut at the passage's planes, its rim stopping at the jamb,
 * and that only at a doorway that stands open: a veiled one (`hidden`) is wall until insight opens it, and a door-shaped gap in a stain
 * would give it away. What moves of itself (render/motion.ts) is kept or dropped whole, as it swings through more than its rest pose.
 * Render only.
 */

import * as THREE from 'three';
import { DUNGEON } from '../data/tuning';
import type { DoorLayout, RoomLayout } from '../world/dungeonKit';
import { DIRS } from '../world/worldMap';
import { isMoving } from './motion';

/** Metres into the room, past the wall's face, a doorway's passage is kept clear. */
export const DOOR_REACH = 1.2;
/** What lies lower than this over the doorway's floor (a rug, moss, a fallen stone) is stepped over and stays. */
const FOOT = 0.5;
/** And what is this near the lintel is its frame's. */
const HEAD = 0.2;

export interface Passage { min: [number, number, number]; max: [number, number, number]; hidden: boolean }

/** Thinner than this across, a piece is flat: it lies on a face and may be cut without showing its inside. */
const FLAT = 0.02;

/** A doorway's clear passage. */
export function passageOf(door: Pick<DoorLayout, 'x' | 'z' | 'side' | 'level' | 'hidden'>): Passage {
  const alongX = DIRS[door.side].z !== 0;
  const [half, deep] = [DUNGEON.door / 2, DUNGEON.wall / 2 + DOOR_REACH];
  const [dx, dz] = alongX ? [half, deep] : [deep, half];
  return { min: [door.x - dx, door.level + FOOT, door.z - dz], max: [door.x + dx, door.level + DUNGEON.lintel - HEAD, door.z + dz], hidden: !!door.hidden };
}

/** The passages of the doorways and windows of room `r` of dungeon `d`. */
export function roomPassages(d: { doors: readonly DoorLayout[]; windows: readonly DoorLayout[] }, r: RoomLayout): Passage[] {
  return [...d.doors, ...d.windows].filter((o) => o.a === r || o.b === r).map(passageOf);
}

type Vert = number[]; // every attribute's components, end to end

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
function outside(tri: Vert[], p: Passage): Vert[][] {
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
  return out; // (what is left, within every plane, is in the passage: dropped)
}

const touches = (tri: Vert[], p: Passage): boolean => [0, 1, 2].every((k) => tri.some((v) => v[k]! > p.min[k]!) && tri.some((v) => v[k]! < p.max[k]!));

const areaOf = (poly: Vert[]): number => {
  let [x, y, z] = [0, 0, 0];
  for (let k = 1; k + 1 < poly.length; k++) {
    const [a, b, c] = [poly[0]!, poly[k]!, poly[k + 1]!];
    const [u, v] = [[b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!]];
    x += u[1]! * v[2]! - u[2]! * v[1]!; y += u[2]! * v[0]! - u[0]! * v[2]!; z += u[0]! * v[1]! - u[1]! * v[0]!;
  }
  return Math.hypot(x, y, z) / 2;
};

/** Whether triangle `tri` has any of its area in passage `p` (a face lying on a passage's plane has none). */
function enters(tri: Vert[], p: Passage): boolean {
  if (!touches(tri, p)) return false;
  const whole = areaOf(tri);
  const kept = outside(tri, p).reduce((s, poly) => s + areaOf(poly), 0);
  return whole - kept > Math.max(1e-6, whole * 1e-4);
}

/** Each triangle's connected piece: triangles that share a point are one piece. */
export function pieces(count: number, p: ArrayLike<number>): Int32Array {
  const root = new Int32Array(count).map((_, t) => t);
  const find = (t: number): number => {
    while (root[t] !== t) t = root[t] = root[root[t]!]!;
    return t;
  };
  const seen = new Map<string, number>();
  for (let t = 0; t < count; t++) for (let k = 0; k < 3; k++) {
    const i = (t * 3 + k) * 3;
    const key = `${Math.round(p[i]! * 1e4)},${Math.round(p[i + 1]! * 1e4)},${Math.round(p[i + 2]! * 1e4)}`;
    const o = seen.get(key);
    if (o === undefined) seen.set(key, t);
    else root[find(o)] = find(t);
  }
  for (let t = 0; t < count; t++) root[t] = find(t);
  return root;
}

/** `g` with whatever reached into any of `passages` taken out (`g` itself where nothing did; null where nothing is left). */
export function clearOfDoors(g: THREE.BufferGeometry, passages: readonly Passage[]): THREE.BufferGeometry | null {
  const pos = g.getAttribute('position');
  if (!pos || !passages.length) return g;
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const near = passages.filter((p) => b.min.x < p.max[0] && b.max.x > p.min[0] && b.min.y < p.max[1] && b.max.y > p.min[1] && b.min.z < p.max[2] && b.max.z > p.min[2]);
  if (!near.length) return g;
  const flat = g.index ? g.toNonIndexed() : g;
  const P = flat.getAttribute('position') as THREE.BufferAttribute;
  const count = Math.floor(P.count / 3);
  const at = (t: number): Vert[] => [0, 1, 2].map((k) => [P.getX(t * 3 + k), P.getY(t * 3 + k), P.getZ(t * 3 + k)]);
  const hits = new Map<number, Passage[]>();
  for (let t = 0; t < count; t++) {
    let tri: Vert[] | null = null;
    for (const p of near) {
      tri ??= at(t);
      if (enters(tri, p)) hits.set(t, [...(hits.get(t) ?? []), p]);
    }
  }
  if (!hits.size) return g;
  if (isMoving(g)) return null; // (it swings through more than its rest pose: kept whole or not at all)
  const piece = pieces(count, P.array);
  const hitBy = new Map<number, Set<Passage>>();
  for (const [t, ps] of hits) {
    const set = hitBy.get(piece[t]!) ?? new Set<Passage>();
    for (const p of ps) set.add(p);
    hitBy.set(piece[t]!, set);
  }
  const lo = new Map<number, number[]>();
  const hi = new Map<number, number[]>();
  for (let t = 0; t < count; t++) {
    const id = piece[t]!;
    if (!hitBy.has(id)) continue;
    const [l, h] = [lo.get(id) ?? [Infinity, Infinity, Infinity], hi.get(id) ?? [-Infinity, -Infinity, -Infinity]];
    for (const v of at(t)) for (let k = 0; k < 3; k++) [l[k], h[k]] = [Math.min(l[k]!, v[k]!), Math.max(h[k]!, v[k]!)];
    lo.set(id, l);
    hi.set(id, h);
  }
  const fate = new Map<number, 'cut' | 'drop'>();
  for (const [id, set] of hitBy) {
    const thin = Math.min(...[0, 1, 2].map((k) => hi.get(id)![k]! - lo.get(id)![k]!)) < FLAT;
    fate.set(id, thin && [...set].every((p) => !p.hidden) ? 'cut' : 'drop');
  }
  const names = Object.keys(flat.attributes).sort((a, b2) => (a === 'position' ? -1 : b2 === 'position' ? 1 : 0)); // position first: a vertex's [0..2] is where it is
  const attrs = names.map((n) => flat.getAttribute(n) as THREE.BufferAttribute);
  const vert = (i: number): Vert => attrs.flatMap((a) => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]!));
  const kept: number[] = []; // triangles kept as they are
  const made: Vert[][] = []; // and those made by a cut
  for (let t = 0; t < count; t++) {
    const f = fate.get(piece[t]!);
    if (f === 'drop') continue;
    if (!f) { kept.push(t); continue; }
    let polys: Vert[][] = [[vert(t * 3), vert(t * 3 + 1), vert(t * 3 + 2)]];
    for (const p of near) polys = polys.flatMap((poly) => (touches(poly, p) ? outside(poly, p) : [poly]));
    for (const poly of polys) for (let k = 1; k + 1 < poly.length; k++) made.push([poly[0]!, poly[k]!, poly[k + 1]!]);
  }
  if (!kept.length && !made.length) return null;
  const out = new THREE.BufferGeometry();
  let off = 0;
  for (const [n, a] of names.map((n, i) => [n, attrs[i]!] as const)) {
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
