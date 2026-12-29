/**
 * What stands along the walls of a dungeon's rooms, and where, as it is drawn (2026-12-29; docs/PLACE_SOUND.md, "What stands along the
 * walls"). render/dungeonDressing.ts chooses it as the dungeon comes near and writes it down here; render/audio/atm/places.ts reads it, so
 * that the cask that is heard to settle is the cask that is seen. Forgotten with its dungeon's layout. Render only.
 */

import type { WallItem } from '../data/dungeonLooks';
import type { V3 } from '../core/geom';
import type { DungeonLayout, RoomLayout } from '../world/dungeonKit';

export interface Standing {
  item: WallItem;
  room: RoomLayout;
  at: V3; // its middle, a hand under the breast
}

const kept = new WeakMap<DungeonLayout, Standing[]>();

/** A dungeon is about to be dressed (again): what stood there is forgotten. */
export function clearStanding(d: DungeonLayout): void {
  kept.set(d, []);
}

export function tellStanding(d: DungeonLayout, s: Standing): void {
  const all = kept.get(d);
  if (all) all.push(s);
  else kept.set(d, [s]);
}

export const standingIn = (d: DungeonLayout): readonly Standing[] => kept.get(d) ?? [];
