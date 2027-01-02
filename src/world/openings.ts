/**
 * Where a roof ends (2026-12-30, asked: "Upon entering a dungeon, the fog immediately dissipates"). A dungeon's rooms stand in the land itself, so one looks
 * out of them and into them through their doorways; but the mist asked one thing only, whether the camera was under a roof, and all of it changed on
 * the frame the camera went through. What is out of doors and what is under a roof is a matter of the place: this says how far under a roof a
 * point of a room is, by how far it lies from the nearest doorway to the open air, and how near such a doorway is. Pure.
 */

import { THRESHOLD } from '../data/fogs';
import { HALL_VAULTS } from '../data/hallVaults';
import { DUNGEON, SLUMBER } from '../data/tuning';
import { floorRange, kitOfRoom, type DungeonLayout, type RoomLayout } from './dungeonKit';
import { dungeonRoomAt } from './terrain';
import { DIRS } from './worldMap';

/** A doorway between a roofed room and the open air: its middle, and the way into the room (a unit vector). */
export interface Opening {
  x: number;
  z: number;
  ix: number;
  iz: number;
  room: RoomLayout;
}

/** Half the way that is open between a doorway's jambs. */
const HALF = DUNGEON.door / 2;

const known = new WeakMap<DungeonLayout, readonly Opening[]>();
/** A doorway the open air's mist comes into a room by, and how far it has come to get there. */
export interface Inlet extends Opening {
  come: number;
}
const inlets = new WeakMap<DungeonLayout, ReadonlyMap<RoomLayout, readonly Inlet[]>>();

export const isRoofed = (d: DungeonLayout, r: RoomLayout): boolean => kitOfRoom(d, r).roof !== 'open';

/** Every doorway of a dungeon that has a roof on one side and the sky on the other: its way in, and those between its open ruins and its rooms. */
export function openingsOf(d: DungeonLayout): readonly Opening[] {
  const had = known.get(d);
  if (had) return had;
  const out: Opening[] = [];
  for (const door of d.doors) {
    if (door.hidden) continue; // (a wall, till it is found)
    const way = DIRS[door.side]; // out of `a`
    const [a, b] = [isRoofed(d, door.a), !!door.b && isRoofed(d, door.b)];
    if (a === b) continue;
    const s = a ? -1 : 1;
    out.push({ x: door.x, z: door.z, ix: way.x * s, iz: way.z * s, room: a ? door.a : door.b! });
  }
  known.set(d, out);
  return out;
}

/** How far (x, z) lies from the way through a doorway, metres. */
export function fromOpening(o: Opening, x: number, z: number): number {
  const [dx, dz] = [x - o.x, z - o.z];
  const across = Math.max(0, Math.abs(dx * o.iz - dz * o.ix) - HALF);
  return Math.hypot(across, dx * o.ix + dz * o.iz);
}

/** Every doorway the open air's mist comes into each roofed room by, nearer than THRESHOLD.spill metres: from outside, and on through the doors within. */
export function inletsOf(d: DungeonLayout): ReadonlyMap<RoomLayout, readonly Inlet[]> {
  const had = inlets.get(d);
  if (had) return had;
  const out = new Map<RoomLayout, Inlet[]>();
  const next: Inlet[] = openingsOf(d).map((o) => ({ ...o, come: 0 }));
  while (next.length) {
    next.sort((a, b) => b.come - a.come);
    const o = next.pop()!; // (the nearest first, so that each doorway is come through by the shortest way)
    const into = out.get(o.room) ?? [];
    if (into.some((i) => i.x === o.x && i.z === o.z)) continue;
    out.set(o.room, [...into, o]);
    for (const door of d.doors) {
      if (door.hidden || !door.b || (door.a !== o.room && door.b !== o.room)) continue;
      const [room, s] = door.a === o.room ? [door.b, 1] : [door.a, -1];
      const come = o.come + fromOpening(o, door.x, door.z);
      if (!isRoofed(d, room) || come >= THRESHOLD.spill || (door.x === o.x && door.z === o.z)) continue;
      next.push({ x: door.x, z: door.z, ix: DIRS[door.side].x * s, iz: DIRS[door.side].z * s, room, come });
    }
  }
  inlets.set(d, out);
  return out;
}

/** How far under its roof a point is that lies `metres` from the open air: nothing in a doorway to it, and 1 from THRESHOLD.spill metres within. */
export function shareAt(metres: number): number {
  const t = Math.min(1, metres / THRESHOLD.spill);
  return t * t * (3 - 2 * t);
}

/** How much of the mist of a place that hangs in the gulf there is at a point of it (2027-01-02): all of it on the way down, and none a pace out past the parapets, where there is nothing for it to lie on. */
export function gulfShare(r: RoomLayout, x: number, z: number): number {
  const [whole, gone] = SLUMBER.gulf.lane;
  let off = 0; // how far out it lies toward a side that nothing is beyond
  for (const side of ['n', 'e', 's', 'w'] as const) if (!r.doors.includes(side)) off = Math.max(off, (x - r.x) * DIRS[side].x + (z - r.z) * DIRS[side].z);
  const t = Math.min(1, Math.max(0, (gone - off) / (gone - (r.def.kind === 'stair' ? whole : (whole + gone) / 2))));
  return t * t * (3 - 2 * t);
}

/** How far under its roof a point of room `r` is, by the shortest way through the doors. */
export function shareWithin(d: DungeonLayout, r: RoomLayout, x: number, z: number): number {
  if (r.def.gulf) return gulfShare(r, x, z);
  let near = Infinity;
  for (const o of inletsOf(d).get(r) ?? []) near = Math.min(near, o.come + fromOpening(o, x, z));
  return shareAt(near);
}

/** Whether (x, z) lies between a doorway's jambs, on either side of it. */
export const inWay = (o: Opening, x: number, z: number): boolean => Math.abs((x - o.x) * o.iz - (z - o.z) * o.ix) < HALF;

/** The height of what is over a roofed room's highest floor: its ceiling, or the vault that is sprung over it. */
export function roofTop(r: RoomLayout): number {
  const vault = r.def.boss && HALL_VAULTS[r.def.boss[0]!];
  return floorRange(r)[1] + Math.max(DUNGEON.height, vault ? vault.crown : 0) + 0.5;
}

/** Whether what is out of doors may be seen from (x, z): nothing is over it, or a doorway to the open air is within THRESHOLD.sight metres. */
export function seesOut(x: number, z: number): boolean {
  const at = dungeonRoomAt(x, z);
  if (!at || !isRoofed(at.layout, at.room)) return true;
  return openingsOf(at.layout).some((o) => fromOpening(o, x, z) < THRESHOLD.sight);
}

/** Whether a point is in a roofed room, under its roof: no rain falls there. */
export function coveredAt(x: number, y: number, z: number): boolean {
  const at = dungeonRoomAt(x, z);
  return !!at && isRoofed(at.layout, at.room) && y < roofTop(at.room);
}
