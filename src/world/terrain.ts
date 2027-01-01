/**
 * World ground (spec §3D): the blended land (land.ts), flattened under every site by its pad, and
 * inside a dungeon its room's floor. `surface` is what the terrain mesh draws (the land and pads
 * only: dungeons lay their own floors over holes in it); `ground` is what feet stand on. Pure.
 * 2026-12-31: a dungeon may have floors over floors, so what is asked of a place here takes the height it is asked from (heightfield.ts `HeightFn`
 * says what is answered with it and without). The dungeons that have them answer through storeys.ts; the others take no notice of it.
 */

import { COAST } from '../data/coasts';
import { STOREY, WORLD } from '../data/tuning';
import { beachShare } from './coast';
import { floorAt, kitOfRoom, roomAt, type DungeonLayout, type RoomLayout } from './dungeonKit';
import { deckAt } from './harbours';
import { coastGround, landHeight } from './land';
import { worldLayout } from './placements';
import { flattenPad } from './sitePads';
import { highestUnder, nearestTo, storeysOf } from './storeys';
import { overStoops } from './stoops';
import { chunkOf, regionAt } from './worldMap';

/** The terrain mesh's height: land flattened under sites (dungeon footprints included). */
export function surface(x: number, z: number): number {
  let h = landHeight(x, z);
  for (const p of worldLayout().chunk(chunkOf(x), chunkOf(z)).pads) h = flattenPad(p, h, x, z);
  return h;
}

/** The ground past the land's border as it is drawn and trodden (2026-12-22, coast.ts). */
export interface Strand {
  y: number; // as `surface`
  face: boolean; // a cliff's face, from its brink to its foot: no foot holds there
  foot: boolean; // the bed of the sea before one
  cliff: number; // how much of a cliff it is there, 0 to 1 (from COAST.wall on, a face)
  beach: number; // how much of it is sand, shingle or mud, 0 to 1
  block: number; // the number of the block of rock it is of (coast.ts)
}

/** The strand at (x, z); null on the land, and out at sea. */
export function strandAt(x: number, z: number): Strand | null {
  if (regionAt(x, z)) return null;
  const g = coastGround(x, z);
  if (!g) return null;
  let y = g.y;
  for (const p of worldLayout().chunk(chunkOf(x), chunkOf(z)).pads) y = flattenPad(p, y, x, z);
  const kept = Math.abs(y - g.y) < 0.4; // (a site's level ground at the very edge of the land carries its brink out)
  const wall = kept && g.cliff >= COAST.wall && g.drop > 0;
  return { y, face: wall && !g.foot, foot: wall && g.foot, cliff: kept ? g.cliff : 0, beach: kept ? beachShare(g, g.at, x, z) : 0, block: g.block };
}

/** Whether a body may stand at (x, z): on a realm's own land, and past its border on a pier's deck and on what of the coast is neither a cliff's face nor so low that the sea has it. */
export function standable(x: number, z: number): boolean {
  if (regionAt(x, z) || deckAt(x, z) !== null) return true;
  const s = strandAt(x, z);
  return !!s && !s.face && !s.foot && s.y > WORLD.seaLevel + COAST.dry;
}

/** The ground at a place something small may lie or grow on. */
export interface Lie {
  y: number;
  strand: number; // how much of it is the strand's, sand or shingle, and not the turf's: 0 to 1
}

const EDGE = 0.55; // metres from a cliff's brink within which the ground is drawn falling away
const SIDES = [[EDGE, 0], [-EDGE, 0], [0, EDGE], [0, -EDGE]] as const;

/** What the ground's cover lies on at (x, z): the land and, past its border, the coast; null in the sea, on a cliff's face, and at its very brink, and under a pier. */
export function lieAt(x: number, z: number): Lie | null {
  if (deckAt(x, z) !== null) return null;
  if (regionAt(x, z)) {
    const y = surface(x, z);
    return y < WORLD.seaLevel ? null : { y, strand: 0 };
  }
  const s = strandAt(x, z);
  if (!s || s.face || s.foot || s.y < WORLD.seaLevel + 0.05) return null;
  if (SIDES.some(([a, b]) => strandAt(x + a, z + b)?.face)) return null;
  return { y: s.y, strand: s.beach };
}

/** Where feet stand: a dungeon room's floor, a pier's deck, the stone before a lit door (stoops.ts), else the surface. */
export function ground(x: number, z: number, y?: number): number {
  for (const d of worldLayout().chunk(chunkOf(x), chunkOf(z)).dungeons) {
    const s = storeysOf(d);
    if (s) {
      const whole = !s.cut(x, z); // (asked first: the floors may be told in an array that the next question writes over)
      const floors = s.floorsAt(x, z);
      if (!floors.length) continue;
      const land = whole || y === undefined ? landGround(x, z) : 0;
      if (y === undefined) return whole ? land : nearestTo(floors, land);
      return highestUnder(floors, whole ? land : null, y);
    }
    const r = roomAt(d, x, z);
    if (r) return floorAt(r, x, z);
  }
  return landGround(x, z);
}

/** What feet stand on where no dungeon's floor is. */
const landGround = (x: number, z: number): number => deckAt(x, z) ?? overStoops(x, z, surface(x, z));

/** The dungeon room at (x, z) and, where rooms lie over one another, at the height `y`, with its dungeon, if any: the room whose volume holds the point, feet on its floor included. Without a height, the room of the ground there (HeightFn): none, where the land is whole over it. */
export function dungeonRoomAt(x: number, z: number, y?: number): { layout: DungeonLayout; room: RoomLayout } | null {
  for (const layout of worldLayout().chunk(chunkOf(x), chunkOf(z)).dungeons) {
    const s = storeysOf(layout);
    if (s) {
      const whole = !s.cut(x, z);
      if (whole && (y === undefined || y > landGround(x, z) - STOREY.step)) continue; // (on the grass over a crypt one is not in it)
      const room = s.roomAt(x, z, y ?? ground(x, z));
      if (room) return { layout, room };
      continue;
    }
    const room = roomAt(layout, x, z);
    if (room) return { layout, room };
  }
  return null;
}

/** The boss whose hall (x, z) lies in, if any. */
export const hallAt = (x: number, z: number, y?: number): string | null => dungeonRoomAt(x, z, y)?.room.def.boss?.[0] ?? null;

/** Whether (x, z) lies under a dungeon's roof (open ruins are under the sky; round 13). */
export function roofedAt(x: number, z: number, y?: number): boolean {
  const d = dungeonRoomAt(x, z, y);
  return !!d && isRoofed(d.layout, d.room);
}

/** Whether a room has a roof: of the square rooms, by their kit; a chamber says so itself. */
export const isRoofed = (d: DungeonLayout, r: RoomLayout): boolean => storeysOf(d)?.roofed(r) ?? kitOfRoom(d, r).roof !== 'open';

/** Whether (x, z) lies on a dungeon room's floor (the terrain mesh leaves a hole there); with a height, whether that point is in one. */
export const inDungeon = (x: number, z: number, y?: number): boolean => dungeonRoomAt(x, z, y) !== null;

/** Whether the terrain mesh leaves a hole at (x, z), for a room that stands in the land there: a buried one leaves it whole. */
export const landCut = (x: number, z: number): boolean => worldLayout().chunk(chunkOf(x), chunkOf(z)).dungeons.some((d) => storeysOf(d)?.cut(x, z) ?? roomAt(d, x, z) !== undefined);
