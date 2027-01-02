/**
 * What a blade, a stick or a ball finds when it finds no body (2026-12-28; docs/IMPACT.md §6): the wall, the tree, the house or the ground at
 * a point, as the ear tells them apart. Read-only on the world.
 */

import type { V3 } from '../../core/geom';
import type { PropKind } from '../../data/regions';
import { KITS } from '../../data/kits';
import type { Game } from '../../systems/components';
import { chunkContent } from '../../world/chunks';
import type { Prop } from '../../world/props';
import { kitIdOfRoom } from '../../world/dungeonKit';
import { groundAt, type GroundKind } from '../../world/groundKind';
import { dungeonRoomAt } from '../../world/terrain';
import { chunkOf } from '../../world/worldMap';

export type StruckSurface = 'wood' | 'stone' | 'earth' | 'water';

const WOOD_WALLS: ReadonlySet<string> = new Set(['wood', 'panel', 'shingle', 'parquet']);
const WOOD_PROPS: ReadonlySet<PropKind> = new Set<PropKind>(['tree', 'pine', 'cross', 'fence', 'log', 'bush', 'stump']);
const NEAR_GROUND = 0.35; // metres over the ground under which it is the ground that is struck

/** A ground as something struck. */
export function surfaceOfGround(k: GroundKind): StruckSurface {
  if (k === 'water') return 'water';
  if (k === 'boards') return 'wood';
  return k === 'stone' || k === 'slab' || k === 'cobble' || k === 'road' ? 'stone' : 'earth';
}

/** A thing that stands in the world as something struck: a tree, a fence and a house of boards are wood, the rest stone. */
export function surfaceOfProp(p: Pick<Prop, 'kind' | 'style'>): StruckSurface {
  if (p.kind === 'house') return p.style === 'brick' || p.style === 'stone' ? 'stone' : 'wood';
  return WOOD_PROPS.has(p.kind) ? 'wood' : 'stone';
}

/** The prop whose side is nearest (x, z), within `reach` metres of it. */
export function propAt(x: number, z: number, reach = 0.8): Prop | null {
  let [best, gap]: [Prop | null, number] = [null, reach];
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      for (const p of chunkContent(cx + i, cz + j).props) {
        const [dx, dz] = [x - p.x, z - p.z];
        if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue;
        const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
        const [u, v] = [Math.abs(dx * c - dz * s), Math.abs(dx * s + dz * c)]; // (in its own frame)
        const slim = p.kind === 'tree' || p.kind === 'pine' ? 0.4 : 1; // (its `w` is its crown's, not its trunk's)
        const off = Math.hypot(Math.max(0, u - p.w * slim), Math.max(0, v - p.d * slim));
        if (off < gap) [best, gap] = [p, off];
      }
    }
  }
  return best;
}

/** What stands or lies at `at`, which something has just met. */
export function surfaceAtPoint(g: Game, at: V3): StruckSurface {
  if (at.y - g.world.ground(at.x, at.z, at.y) < NEAR_GROUND) return surfaceOfGround(groundAt(g, at.x, at.y, at.z));
  if (!g.overworld) return 'stone';
  const room = dungeonRoomAt(at.x, at.z, at.y);
  if (room) return WOOD_WALLS.has(KITS[kitIdOfRoom(room.layout, room.room)].wall) ? 'wood' : 'stone';
  const prop = propAt(at.x, at.z);
  return prop ? surfaceOfProp(prop) : 'stone';
}
