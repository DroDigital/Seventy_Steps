/**
 * The air of a dungeon's rooms placed (2026-12-12; data/roomAir.ts): each room takes the sources named for it ('dungeon/room'), or else
 * its dungeon's ('dungeon') that fit its kind, turned into the room's frame and stood on its floor. Pure: no Three.js.
 */

import { ROOM_AIR } from '../data/lore/index';
import type { RoomAir } from '../data/roomAir';
import { floorRange, roomPoint, type DungeonLayout, type RoomLayout } from './dungeonKit';
import type { Emit } from './placeEmit';

/** How far from a room's source the eye may be for it to be let go, unless it says (a room is seen from its doorway and the next room, not from across the dungeon). */
export const ROOM_AIR_REACH = 30;

/** The sources of one room. */
export function airOfRoom(d: DungeonLayout, r: RoomLayout): readonly RoomAir[] {
  const own = ROOM_AIR[`${d.def.id}/${r.def.id}`];
  if (own) return own;
  return (ROOM_AIR[d.def.id] ?? []).filter((a) => (!a.kinds || a.kinds.includes(r.def.kind)) && !a.not?.includes(r.def.id));
}

/** A dungeon's sources, as a court's are: where each stands in the world, the floor it is over. */
export function roomEmits(d: DungeonLayout): Emit[] {
  const out: Emit[] = [];
  for (const r of d.rooms) {
    const floor = floorRange(r)[0];
    for (const a of airOfRoom(d, r)) {
      const { at, to, r: rad, kinds: _kinds, not: _not, along, ...rest } = a;
      const p = roomPoint(r, at?.[0] ?? 0, at?.[1] ?? 0);
      if (along) { // the room's own current turned into the world's
        const o = roomPoint(r, 0, 0), w = roomPoint(r, along[0], along[1]);
        rest.flow = { x: (rest.flow?.x ?? 0) + w.x - o.x, z: (rest.flow?.z ?? 0) + w.z - o.z };
      }
      const q = to && roomPoint(r, to[0], to[1]);
      const whole = !to && (rad === undefined || rad === 'room');
      const radius = whole ? r.half - 0.6 : (rad as number | undefined);
      const rate = whole ? (a.rate * (2 * r.half) ** 2) / 100 : a.rate;
      out.push({ kind: 'emit', ...rest, rate, x: p.x, z: p.z, base: floor, reach: a.reach ?? ROOM_AIR_REACH, ...(q ? { to: q } : radius !== undefined ? { r: radius } : {}) });
    }
  }
  return out;
}
