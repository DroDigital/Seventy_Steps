/**
 * The seam between a dungeon whose floors lie over one another and everything that asks for the ground (2026-12-31, docs/CHAMBERS.md §3).
 * A layout with many floors (world/chambers/lay.ts) hands in its answers with `setStoreys(layout, storeys)`; terrain.ts asks for them with
 * `storeysOf(layout)` before it takes a dungeon for square rooms with one floor each. A dungeon that has handed in none is asked as it always was, and the
 * height asked from changes nothing there.
 *
 * What the systems and the picture ask is on `CollisionWorld.tiers` (made in tiers.ts), and read through the helpers here: `apartInHeight` for whatever is a matter of
 * being near, `heardShare` for whatever is heard. Both say "near" and "all of it" where a place has one floor, so nothing there is other than it was.
 * A leaf: it imports no layout, so that the layouts can import it. Pure.
 */

import { distXZ, type V3, type XZ } from '../core/geom';
import { STOREY } from '../data/storeyTuning';
import type { DungeonLayout, RoomLayout } from './dungeonKit';

/** What a layout with floors over floors answers. All heights are the world's. Every answer may be asked thousands of times a frame. */
export interface Storeys {
  /** Every surface feet can stand on at (x, z), in any order: floors, decks, treads, a ramp's slope, a way's sill and its passage, a lift's car where it is now. The land is not among them. May be one array written over at the next question of any kind; empty where there is none. */
  floorsAt(x: number, z: number): readonly number[];
  /** The room whose volume holds the point; from a step (STOREY.step) under its floor to its roof, so that feet on the floor are in it. */
  roomAt(x: number, z: number, y: number): RoomLayout | undefined;
  /** Whether the land is cut away at (x, z), because a chamber stands through it. Where it is whole it is one more floor, over the chambers or under them. */
  cut(x: number, z: number): boolean;
  /** The underside of the first thing over the point (a roof, a deck, a landing), Infinity under the open sky. */
  ceilingAt(x: number, z: number, y: number): number;
  /** Whether a room has a roof over it at all. */
  roofed(room: RoomLayout): boolean;
}

const known = new WeakMap<DungeonLayout, Storeys>();
let some = false; // (a game without one asks nothing further: the commonest case by far)

/** A layout hands in what it answers for its floors; null takes it back. */
export function setStoreys(d: DungeonLayout, s: Storeys | null): void {
  if (s) known.set(d, s);
  else known.delete(d);
  some ||= !!s;
}

export const storeysOf = (d: DungeonLayout): Storeys | undefined => (some ? known.get(d) : undefined);

/** Whether any dungeon has floors over floors. */
export const anyStoreys = (): boolean => some;

/** The highest of `floors` (and the land, where it is whole) not above `y` plus a step; under all of them, the lowest: a body is lifted onto it, as it always was onto the ground. */
export function highestUnder(floors: readonly number[], land: number | null, y: number): number {
  const top = y + STOREY.step;
  let [best, least] = [-Infinity, Infinity];
  if (land !== null) {
    if (land <= top) best = land;
    least = land;
  }
  for (const f of floors) {
    if (f <= top && f > best) best = f;
    if (f < least) least = f;
  }
  return best > -Infinity ? best : least;
}

/** The floor nearest to a height. */
export function nearestTo(floors: readonly number[], y: number): number {
  let best = floors[0]!;
  for (const f of floors) if (Math.abs(f - y) < Math.abs(best - y)) best = f;
  return best;
}

/** What a world with floors over floors tells of them (colliders.ts `CollisionWorld.tiers`). Absent in the arena and the made-up worlds that have one floor. */
export interface Tiers {
  /** Whether (x, z) lies in the plan of a place with floors over floors: in its rooms, over them or under them. */
  at(x: number, z: number): boolean;
  /** Whether any such place meets the rectangle. */
  near(x0: number, z0: number, x1: number, z1: number): boolean;
  /** The underside of what is over the point, Infinity where nothing is. */
  over(x: number, z: number, y: number): number;
  /** How many floors lie between two points: 0 where air, a stair or a way joins them, 1 where one stands over the other, 2 for two or more. */
  between(a: V3, b: V3): number;
}

/** Anything that holds a world's tiers: a CollisionWorld, which this file does not import so as to stay a leaf. */
interface Tiered {
  tiers?: Tiers;
}

/**
 * Whether two things are too far apart in height to be near one another, whatever their places in the plan say: the feet of the upper are more than
 * STOREY.apart over those of the lower, and over the lower's head. Only where a place has floors over floors: on the land's slopes, and in the rooms with one
 * floor, near is what it always was. A colossus reaches as high as it stands: give the heights of what has one. What flies is asked from the floor it flies over.
 */
export function apartInHeight(w: Tiered, a: V3, b: V3, ha = 0, hb = 0): boolean {
  if (!w.tiers || Math.abs(a.y - b.y) <= STOREY.apart || Math.abs(a.y - b.y) <= (a.y < b.y ? ha : hb)) return false;
  return w.tiers.at(a.x, a.z) || w.tiers.at(b.x, b.z);
}

/** The share of its reach at which a sound made at `a` is heard at `b`: all of it, a third through one floor, none through two. */
export function heardShare(w: Tiered, a: V3, b: V3): number {
  if (!w.tiers || Math.abs(a.y - b.y) <= STOREY.apart || !(w.tiers.at(a.x, a.z) || w.tiers.at(b.x, b.z))) return 1;
  const floors = w.tiers.between(a, b);
  return floors === 0 ? 1 : floors === 1 ? STOREY.heard : 0;
}

const raised = (a: XZ): a is V3 => a.y !== undefined;

/** Metres between two things in the plan, for what asks whether they are near each other: no distance at all is near where they are `apartInHeight`. */
export const planGap = (w: Tiered, a: XZ, b: XZ, ha = 0, hb = 0): number => (raised(a) && raised(b) && apartInHeight(w, a, b, ha, hb) ? Infinity : distXZ(a, b));

/** Metres between two things as a sound has them: farther through a floor, and past all hearing through two. */
export function soundGap(w: Tiered, a: XZ, b: XZ): number {
  const d = distXZ(a, b);
  if (!raised(a) || !raised(b)) return d;
  const share = heardShare(w, a, b);
  return share === 0 ? Infinity : d / share;
}

/** Metres between two things for what measures how far apart they are (a leash, a chase, who is nearest): in the plan, and with their heights where a floor may lie between. */
export function wayGap(w: Tiered, a: XZ, b: XZ): number {
  if (!raised(a) || !raised(b) || !apartInHeight(w, a, b)) return distXZ(a, b);
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Whether a floor or a roof lies between two bodies that stand over one another or side by side at different heights: no blow, wave, pool or burst that is
 * told by its place in the plan passes it. A tall thing in the same chamber still reaches a gallery: nothing is over its head there.
 */
export function floorBetween(w: Tiered, a: V3, b: V3): boolean {
  if (!w.tiers || Math.abs(a.y - b.y) <= STOREY.apart) return false;
  const [low, high] = a.y <= b.y ? [a, b] : [b, a];
  if (!w.tiers.at(low.x, low.z) && !w.tiers.at(high.x, high.z)) return false;
  if (w.tiers.over(low.x, low.z, low.y + STOREY.step) < high.y + STOREY.step) return true;
  return w.tiers.between(low, high) > 0;
}

/**
 * Whether `p` is at the height of a ring's floor (a fight's, a sleeper's wake): on it or over it, and not on a floor beneath or above. The ring says its height,
 * and how far it reaches over it; asked only of what stands where floors lie over floors, so that on the open land a ring is what it always was.
 */
export const onLevel = (w: Tiered, ring: { y?: number; tall?: number }, p: XZ): boolean =>
  ring.y === undefined || p.y === undefined || !w.tiers?.at(p.x, p.z) || (p.y > ring.y - STOREY.apart && p.y < ring.y + (ring.tall ?? Infinity));
