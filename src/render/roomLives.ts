/**
 * The small lives that a dungeon's rooms have in them (2026-12-31): Ulthar's cats along the walls of its lanes, the whippoorwills on the beams of the
 * Whateleys' upper floor, the bats hung under a vault. A room's own builder says where each keeps as it builds the room (render/lore), and
 * render/fauna.ts draws them there, alive, while the lens is near. Written down anew each time a room is built.
 */

import type { CritterId } from '../data/fauna';
import type { Nest, SetLife } from '../world/haunts';
import type { RoomCtx } from './roomOwn';

const rooms = new Map<string, Nest[]>();
const keyOf = (x: Pick<RoomCtx, 'd' | 'r'>): string => `${x.d.def.id}/${x.r.def.id}`;

/** A room begun: whoever was in it as it was built before is built again. */
export const emptyRoom = (x: Pick<RoomCtx, 'd' | 'r'>): void => void rooms.delete(keyOf(x));

/** One that keeps to (u, v) of a room, its feet `y` over the floor, turned `yaw` from the way through the room. */
export function roomLife(x: RoomCtx, critter: CritterId, u: number, y: number, v: number, yaw: number, set: SetLife): void {
  const [at, o, ahead] = [x.at(u, v), x.at(0, 0), x.at(0, 1)];
  const key = keyOf(x);
  const list = rooms.get(key) ?? [];
  list.push({ critter, x: at.x, y: x.floor + y, z: at.z, yaw: yaw + Math.atan2(ahead.x - o.x, ahead.z - o.z), seed: (x.r.index + 1) * 7919 + list.length * 131, set });
  rooms.set(key, list);
}

/** Every room's, by the room. */
export const roomLives = (): ReadonlyMap<string, readonly Nest[]> => rooms;
