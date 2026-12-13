/**
 * What hangs in the air of a dungeon's room (2026-12-12, asked: "atmosphere" for every dungeon; data/lore/air*.ts say which room has
 * what, world/roomAir.ts places them, render/courtLife.ts lets them go as it does a court's): dust in a garret, a drip from a vault,
 * spores over a cellar's earth, a cold breath off pipes, embers over a rift, each a source of the same kind a boss's place breathes from
 * (world/placeEmit.ts), anchored in the room's own frame. Made only while the investigator is near. Data only.
 */

import type { RoomKind } from './dungeons';
import type { Emit } from '../world/placeEmit';

export interface RoomAir extends Omit<Emit, 'kind' | 'x' | 'z' | 'to' | 'r' | 'y' | 'base'> {
  at?: readonly [u: number, v: number]; // the source's middle in the room's frame: `u` metres to the right of the way through it, `v` along it from its centre (default the centre)
  to?: readonly [u: number, v: number]; // ...or a line from `at` to here
  r?: number | 'room'; // a disc of this radius about it; 'room' (the default without `to`): the whole floor, and then `rate` is a second for every 100 m² of it
  y: readonly [number, number]; // metres over the room's floor at which it is born
  along?: readonly [u: number, v: number]; // a current or a wind in the room's own frame, m/s (2026-12-12): turned into the world's and added to `flow`, which is the world's
  kinds?: readonly RoomKind[]; // under a dungeon's key: the kinds of room it is in (all, when absent)
  not?: readonly string[]; // under a dungeon's key: the rooms it is not in, by id
}
