/**
 * What stirs next in a dungeon's room (2026-12-29; docs/PLACE_SOUND.md, "What stands along the walls"): one of the things drawn along its
 * walls, or its roof overhead. Pure: told where the investigator is and what stands there, it says what is heard and from where;
 * render/audio/atm/places.ts plays it, and asks again some seconds later.
 */

import type { V3 } from '../../core/geom';
import { FURNISHING as F, ITEM_STIRS, MATTER_STIRS, ROOF_STIRS, type Stir } from '../../data/placeFurnishing';
import type { Matter } from '../../data/placeSound';
import { floorAt, kitOfRoom, type DungeonLayout, type RoomLayout } from '../../world/dungeonKit';
import { roomLook } from '../dungeonLook';
import type { Standing } from '../standing';

export interface Stirring {
  stir: Stir;
  at: V3;
}

const OVERHEAD = 3.4; // metres over the floor the roof is heard from

/** What the roof of a room sounds of; null for one open to the sky or to the void. */
export function roofStir(d: DungeonLayout, r: RoomLayout, matter: Matter): Stir | null {
  if (kitOfRoom(d, r).roof === 'open') return null;
  return ROOF_STIRS[roomLook(d, r).roof] ?? MATTER_STIRS[matter] ?? null;
}

/** What may stir from where `me` stands: never the thing at their elbow, nor one on another floor, nor `last`, the place that stirred before. */
export function mayStir(standing: readonly Standing[], me: V3, last: V3 | null): Standing[] {
  return standing.filter((s) => {
    const off = Math.hypot(s.at.x - me.x, s.at.z - me.z);
    return off > F.near && off < F.range * 0.75 && Math.abs(s.at.y - me.y) < 3 && s.at !== last;
  });
}

/** What stirs now, or null where nothing can. */
export function whatStirs(d: DungeonLayout, room: RoomLayout, matter: Matter, standing: readonly Standing[], me: V3, last: V3 | null, rand = Math.random): Stirring | null {
  const things = mayStir(standing, me, last);
  const roof = roofStir(d, room, matter);
  if (things.length && (!roof || rand() >= F.roof)) {
    const s = things[Math.floor(rand() * things.length)]!;
    return { stir: ITEM_STIRS[s.item], at: s.at };
  }
  if (!roof) return null;
  const [a, off] = [rand() * Math.PI * 2, F.ahead * Math.sqrt(rand())];
  const within = (v: number, lo: number, hi: number): number => Math.min(hi - 0.5, Math.max(lo + 0.5, v));
  const x = within(me.x + Math.cos(a) * off, room.rect.x0, room.rect.x1);
  const z = within(me.z + Math.sin(a) * off, room.rect.z0, room.rect.z1);
  return { stir: roof, at: { x, y: floorAt(room, x, z) + OVERHEAD, z } };
}
