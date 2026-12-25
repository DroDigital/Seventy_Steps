/**
 * Which of a dungeon's roofs are drawn (2026-12-25): a boss hall's raised one stands higher than the hill, or the house, that is over it.
 * From within its dungeon it is drawn, from without it is not; and from within the hall, or a room that opens on it, what is over the
 * hall outside is not: the hill's flank, the roofs and chimneys, the trees. Told each frame where the lens is. Render only.
 */

import type * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { DUNGEON } from '../../data/tuning';
import { floorRange, kitOfRoom, type DungeonLayout, type RoomLayout } from '../../world/dungeonKit';

interface Roofed {
  layout: DungeonLayout;
  halls: readonly { room: RoomLayout; from: readonly RoomLayout[]; meshes: readonly THREE.Mesh[] }[];
  over: readonly THREE.Mesh[];
}

const standing = new Set<Roofed>();

/** Takes in a dungeon's halls with their roofs' meshes, and the meshes of what is over them outside; let go of as the dungeon's are. */
export function roofed(layout: DungeonLayout, halls: ReadonlyMap<number, readonly THREE.Mesh[]>, over: readonly THREE.Mesh[]): void {
  const all: Roofed = {
    layout, over,
    halls: [...halls].map(([index, meshes]) => {
      const room = layout.rooms[index]!;
      return { room, meshes, from: layout.doors.filter((o) => o.a === room || o.b === room).flatMap((o) => [o.a, o.b]).filter((r): r is RoomLayout => !!r && r !== room && layout.rooms.indexOf(r) > 0) };
    }),
  };
  standing.add(all);
  const first = all.halls.flatMap((h) => h.meshes)[0];
  first?.addEventListener('removed', () => standing.delete(all));
}

/** How many dungeons' roofs are taken in now. */
export const roofsStanding = (): number => standing.size;

const inside = (r: RoomLayout, at: V3, by = 0): boolean => {
  const [low, high] = floorRange(r);
  return Math.abs(at.x - r.x) < r.half + by && Math.abs(at.z - r.z) < r.half + by && at.y > low - 1 && at.y < high + DUNGEON.height + 0.5;
};

/** Shows what a lens at `at` should see of them. */
export function vaultView(at: V3): void {
  for (const { layout, halls, over } of standing) {
    const within = layout.rooms.some((r) => kitOfRoom(layout, r).roof !== 'open' && inside(r, at));
    for (const h of halls) for (const m of h.meshes) m.visible = within;
    const under = within && halls.some((h) => inside(h.room, at, 0.6) || h.from.some((r) => inside(r, at)));
    for (const m of over) m.visible = !under;
  }
}
