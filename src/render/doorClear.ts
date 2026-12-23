/**
 * The clear passage of a dungeon's doorways (2026-12-15): the opening itself, through the wall, and a stride into the room on each side,
 * from above the floor's own dressing to just under the lintel; a window's the same, so nothing stands before its grate. Nothing dressed
 * into a room may stand in one (tests/doorClearance.test.ts): a room's own builder (render/roomOwn.ts) lays rails, beams, roots and
 * hangings along its walls by its tale, and a run of them would carry on across an opening. `clearOfDoors` takes out of a geometry
 * each connected piece that reaches into a passage, whole, so no solid is left hollow at a cut or split into a stub and a floating head;
 * only what is flat (a sheet of paper on the wall) is cut at the passage's planes, its rim stopping at the jamb, and that only at a
 * doorway that stands open: a veiled one (`hidden`) is wall until insight opens it, and a door-shaped gap in it would give it away.
 * What moves of itself (render/motion.ts) is kept or dropped whole, as it swings through more than its rest pose. It is the last
 * resort: a builder asks where its walls are free (wallRuns.ts, wakingARoom.ts `stops`), and loses nothing here (tests/clipping.test.ts).
 * A wall's stains are no pieces at all since 2026-12-22 (wallStain.ts): they are in the wall's own faces, and end where those do.
 * Render only.
 */

import * as THREE from 'three';
import { DUNGEON } from '../data/tuning';
import type { DoorLayout, RoomLayout } from '../world/dungeonKit';
import { DIRS } from '../world/worldMap';
import { connected, enters, outside, remade, touches, vertsOf, type Vert } from './cutAway';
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

/** `g` with whatever reached into any of `passages` taken out (`g` itself where nothing did; null where nothing is left); what was taken out whole, into `lost`. */
export function clearOfDoors(g: THREE.BufferGeometry, passages: readonly Passage[], lost?: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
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
  if (isMoving(g)) { lost?.push(g); return null; } // (it swings through more than its rest pose: kept whole or not at all)
  const piece = connected(count, P.array);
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
  const vert = vertsOf(flat);
  const kept: number[] = []; // triangles kept as they are
  const dropped: number[] = [];
  const made: Vert[][] = []; // and those made by a cut
  for (let t = 0; t < count; t++) {
    const f = fate.get(piece[t]!);
    if (f === 'drop') { dropped.push(t); continue; }
    if (!f) { kept.push(t); continue; }
    let polys: Vert[][] = [[vert(t * 3), vert(t * 3 + 1), vert(t * 3 + 2)]];
    for (const p of near) polys = polys.flatMap((poly) => (touches(poly, p) ? outside(poly, p) : [poly]));
    for (const poly of polys) for (let k = 1; k + 1 < poly.length; k++) made.push([poly[0]!, poly[k]!, poly[k + 1]!]);
  }
  if (lost && dropped.length) lost.push(remade(g, flat, dropped, [])!);
  return remade(g, flat, kept, made);
}
