/**
 * The clear passage of a dungeon's doorways (2026-12-15): the opening itself, through the wall, and a stride into the room on each side,
 * from above the floor's own dressing to just under the lintel. Nothing dressed into a room may stand in it (tests/doorClearance.test.ts):
 * a room's own builder (render/roomOwn.ts) lays rails, beams, roots, stains and hangings along its walls by its tale, and a run of them
 * would carry on across an opening. `clearOfDoors` cuts a geometry's faces at a passage's planes and keeps what lies outside, so a rail
 * ends at the jamb, a stain's rim stops at it, and nothing hangs in the way. Render only.
 */

import * as THREE from 'three';
import { DUNGEON } from '../data/tuning';
import type { DoorLayout, RoomLayout } from '../world/dungeonKit';
import { DIRS } from '../world/worldMap';

/** Metres into the room, past the wall's face, a doorway's passage is kept clear. */
export const DOOR_REACH = 1.2;
/** What lies lower than this over the doorway's floor (a rug, moss, a fallen stone) is stepped over and stays. */
const FOOT = 0.5;
/** And what is this near the lintel is its frame's. */
const HEAD = 0.2;

export interface Passage { min: [number, number, number]; max: [number, number, number] }

/** A doorway's clear passage. */
export function passageOf(door: Pick<DoorLayout, 'x' | 'z' | 'side' | 'level'>): Passage {
  const alongX = DIRS[door.side].z !== 0;
  const [half, deep] = [DUNGEON.door / 2, DUNGEON.wall / 2 + DOOR_REACH];
  const [dx, dz] = alongX ? [half, deep] : [deep, half];
  return { min: [door.x - dx, door.level + FOOT, door.z - dz], max: [door.x + dx, door.level + DUNGEON.lintel - HEAD, door.z + dz] };
}

/** The passages of the doorways (and windows) of room `r` of a dungeon's doors. */
export function roomPassages(doors: readonly DoorLayout[], r: RoomLayout): Passage[] {
  return doors.filter((o) => o.a === r || o.b === r).map(passageOf);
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

/** `g` with whatever lay in any of `passages` cut away (`g` itself where nothing did). */
export function clearOfDoors(g: THREE.BufferGeometry, passages: readonly Passage[]): THREE.BufferGeometry {
  const pos = g.getAttribute('position');
  if (!pos || !passages.length) return g;
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const near = passages.filter((p) => b.min.x < p.max[0] && b.max.x > p.min[0] && b.min.y < p.max[1] && b.max.y > p.min[1] && b.min.z < p.max[2] && b.max.z > p.min[2]);
  if (!near.length) return g;
  const flat = g.index ? g.toNonIndexed() : g;
  const names = Object.keys(flat.attributes).sort((a, b2) => (a === 'position' ? -1 : b2 === 'position' ? 1 : 0)); // position first: a vertex's [0..2] is where it is
  const attrs = names.map((n) => flat.getAttribute(n) as THREE.BufferAttribute);
  const vert = (i: number): Vert => attrs.flatMap((a) => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]!));
  const tris: Vert[][] = [];
  let cut = false;
  for (let t = 0; t + 2 < flat.getAttribute('position').count; t += 3) {
    let pieces: Vert[][] = [[vert(t), vert(t + 1), vert(t + 2)]];
    for (const p of near) pieces = pieces.flatMap((poly) => (touches(poly, p) ? ((cut = true), outside(poly, p)) : [poly]));
    for (const poly of pieces) for (let k = 1; k + 1 < poly.length; k++) tris.push([poly[0]!, poly[k]!, poly[k + 1]!]);
  }
  if (!cut) return g;
  const out = new THREE.BufferGeometry();
  let at = 0;
  for (const [n, a] of names.map((n, i) => [n, attrs[i]!] as const)) {
    const arr = new (a.array.constructor as Float32ArrayConstructor)(tris.length * 3 * a.itemSize); // (an integer attribute stays one)
    let w = 0;
    for (const tri of tris) for (const v of tri) for (let k = 0; k < a.itemSize; k++) arr[w++] = v[at + k]!;
    out.setAttribute(n, new THREE.BufferAttribute(arr, a.itemSize, a.normalized));
    at += a.itemSize;
  }
  out.userData = { ...g.userData };
  return out;
}
