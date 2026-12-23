/**
 * World ground (spec §3D): the blended land (land.ts), flattened under every site by its pad, and
 * inside a dungeon its room's floor. `surface` is what the terrain mesh draws (the land and pads
 * only: dungeons lay their own floors over holes in it); `ground` is what feet stand on. Pure.
 */

import { floorAt, kitOfRoom, roomAt, type DungeonLayout, type RoomLayout } from './dungeonKit';
import { landHeight, smoothstep } from './land';
import { worldLayout, type Pad } from './placements';
import { padDistance } from './sitePads';
import { chunkOf } from './worldMap';

/** Pulls a height toward a pad's level: wholly inside it, fading out over its blend. */
function flatten(p: Pad, h: number, x: number, z: number): number {
  const d = padDistance(p, x, z);
  if (d >= p.blend) return h;
  return h + (p.level - h) * (1 - smoothstep(p.kind === 'rect' ? (p.hold ?? 0) : 0, p.blend, d));
}

/** The terrain mesh's height: land flattened under sites (dungeon footprints included). */
export function surface(x: number, z: number): number {
  let h = landHeight(x, z);
  for (const p of worldLayout().chunk(chunkOf(x), chunkOf(z)).pads) h = flatten(p, h, x, z);
  return h;
}

/** Where feet stand: a dungeon room's floor, else the surface. */
export function ground(x: number, z: number): number {
  for (const d of worldLayout().chunk(chunkOf(x), chunkOf(z)).dungeons) {
    const r = roomAt(d, x, z);
    if (r) return floorAt(r, x, z);
  }
  return surface(x, z);
}

/** The dungeon room whose floor is at (x, z), with its dungeon, if any. */
export function dungeonRoomAt(x: number, z: number): { layout: DungeonLayout; room: RoomLayout } | null {
  for (const layout of worldLayout().chunk(chunkOf(x), chunkOf(z)).dungeons) {
    const room = roomAt(layout, x, z);
    if (room) return { layout, room };
  }
  return null;
}

/** The boss whose hall (x, z) lies in, if any. */
export const hallAt = (x: number, z: number): string | null => dungeonRoomAt(x, z)?.room.def.boss?.[0] ?? null;

/** Whether (x, z) lies under a dungeon's roof (open ruins are under the sky; round 13). */
export function roofedAt(x: number, z: number): boolean {
  const d = dungeonRoomAt(x, z);
  return !!d && kitOfRoom(d.layout, d.room).roof !== 'open';
}

/** Whether (x, z) lies on a dungeon room's floor (the terrain mesh leaves a hole there). */
export function inDungeon(x: number, z: number): boolean {
  return worldLayout().chunk(chunkOf(x), chunkOf(z)).dungeons.some((d) => roomAt(d, x, z) !== undefined);
}
