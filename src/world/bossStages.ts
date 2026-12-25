/**
 * Where each boss is fought, as one kind of place whatever it is made of (2026-12-25): a dungeon's hall or an open horror's court, by its
 * boss, with a frame of its own that what is laid in it is told by: `u` metres to the left hand as one comes in (a room's own frame, dungeonKit.ts roomPoint: the right of one who stands at its far side), `v` along the way in from the fight's
 * middle (the door or the gate at the negative end, the far side at the positive), `h` over its floor. Pure.
 */

import type { V3, XZ } from '../core/geom';
import { DIRS } from './worldMap';
import { floorRange, roomPoint, type DungeonLayout, type RoomLayout } from './dungeonKit';
import { worldLayout, type ArenaPlace } from './placements';

export interface BossStage {
  readonly boss: string;
  readonly kind: 'hall' | 'court';
  readonly region: string;
  readonly mid: V3; // its middle, on its floor
  readonly ahead: XZ; // the way in, a unit vector: from the door toward the far side
  readonly reach: number; // metres from the middle to its walls (a court's: to the farthest of its corners)
  readonly room?: RoomLayout;
  readonly dungeon?: DungeonLayout;
  readonly arena?: ArenaPlace;
  /** A point of it, by its own frame. */
  at(u: number, v: number, h?: number): V3;
  /** Metres from a point to its walls: negative within. */
  gap(p: XZ): number;
}

const frame = (mid: V3, ahead: XZ) => (u: number, v: number, h = 0): V3 => ({ x: mid.x + ahead.x * v + ahead.z * u, y: mid.y + h, z: mid.z + ahead.z * v - ahead.x * u }); // (as world/dungeonKit.ts roomPoint)

/** A boss's hall. */
export function hallStage(d: DungeonLayout, r: RoomLayout): BossStage {
  const ahead = DIRS[r.axis];
  const middle = roomPoint(r, 0, 0);
  const mid = { x: middle.x, y: floorRange(r)[1], z: middle.z };
  return { boss: r.def.boss![0]!, kind: 'hall', region: d.region, mid, ahead, reach: r.half, room: r, dungeon: d, at: frame(mid, ahead), gap: (p) => Math.max(Math.abs(p.x - r.x), Math.abs(p.z - r.z)) - r.half };
}

/** An open horror's court. */
export function courtStage(a: ArenaPlace): BossStage | null {
  const { house } = a;
  if (!house) return null;
  const mid = { x: a.x, y: a.y, z: a.z };
  const ahead = { x: -a.front.x, z: -a.front.z }; // (its front is the way out)
  const { x0, x1, z0, z1 } = house.rect;
  const reach = Math.max(Math.hypot(x0 - a.x, z0 - a.z), Math.hypot(x1 - a.x, z0 - a.z), Math.hypot(x0 - a.x, z1 - a.z), Math.hypot(x1 - a.x, z1 - a.z));
  return { boss: a.bosses[0]!, kind: 'court', region: a.region, mid, ahead, reach, arena: a, at: frame(mid, ahead), gap: (p) => house.gap(p) };
}

let all: readonly BossStage[] | null = null;

/** Every place a boss is fought in. */
export function bossStages(): readonly BossStage[] {
  if (all) return all;
  const { arenas, dungeons } = worldLayout();
  all = [
    ...dungeons.flatMap((d) => d.layout.rooms.filter((r) => r.def.boss).map((r) => hallStage(d.layout, r))),
    ...arenas.flatMap((a) => courtStage(a) ?? []),
  ];
  return all;
}

/** The one whose walls are nearest about a point, within `reach` metres outside them. */
export function stageAbout(p: XZ, reach: number): BossStage | null {
  let best: BossStage | null = null;
  let least = reach;
  for (const s of bossStages()) {
    if (Math.hypot(p.x - s.mid.x, p.z - s.mid.z) > s.reach * 1.5 + reach) continue; // (far off is not worth asking)
    const gap = s.gap(p);
    if (gap < least) [best, least] = [s, gap];
  }
  return best;
}
