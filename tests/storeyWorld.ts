/**
 * A made-up place of floors over floors, handed to the real game through the seam (src/world/storeys.ts) and laid in open land where nothing stands:
 *  - a hall 24 m square sunk in the land: its upper floor is level with the land (west of `u` = 4), its lower one six metres beneath it, all through; east of
 *    the upper floor's open edge one looks down on the lower, and a ramp along the north wall joins them;
 *  - a crypt beside it, under the whole land, its floor as deep as the hall's.
 * Places are told as (u, v) from the hall's middle. `clear` takes it away again.
 */

import type { V3 } from '../src/core/geom';
import { WORLD } from '../src/data/tuning';
import type { Game } from '../src/systems/components';
import { createWorldGame } from '../src/systems/game';
import type { Collider } from '../src/world/colliders';
import type { DungeonLayout, RoomLayout } from '../src/world/dungeonKit';
import { worldLayout } from '../src/world/placements';
import { setStoreys, type Storeys } from '../src/world/storeys';
import { surface } from '../src/world/terrain';
import { chunkOf, regionAt } from '../src/world/worldMap';

export const DEEP = 6; // metres from the land down to the lower floor and the crypt's
const HALF = 12;
const LIP = 4; // the upper floor's open edge
const SLAB = 0.4;
const ROOF = 5; // over the upper floor
const CRYPT = { u0: 20, u1: 36, half: 8, high: 3 };
const RAMP = -9; // the ramp lies north of this

export interface StoreyWorld {
  g: Game;
  /** The land's height at the hall's middle: the upper floor's. */
  top: number;
  low: number;
  layout: DungeonLayout;
  /** A point (u, v) on the floor nearest under `y`. */
  at(u: number, v: number, y: number): V3;
  clear(): void;
}

/** Level, dry land with a chunk of its own in the layout, far from anything placed. */
function openLand(): { x: number; z: number } {
  const w = worldLayout();
  const stands = [...w.signs.map((s) => s.rest), ...w.gates, ...w.arenas, ...w.spawns.map((s) => s.at), ...w.dungeons.map((d) => ({ x: (d.layout.rect.x0 + d.layout.rect.x1) / 2, z: (d.layout.rect.z0 + d.layout.rect.z1) / 2 }))];
  for (const { at: s } of w.spawns) {
    for (let k = 0; k < 16; k++) {
      const p = { x: s.x + Math.sin((k * Math.PI) / 8) * 48, z: s.z + Math.cos((k * Math.PI) / 8) * 48 };
      if (!regionAt(p.x, p.z) || surface(p.x, p.z) < WORLD.seaLevel + 8) continue;
      const corners = [[-HALF, -HALF], [HALF, HALF], [-HALF, HALF], [CRYPT.u1, CRYPT.half], [CRYPT.u1, -CRYPT.half]];
      if (corners.some(([u, v]) => Math.abs(surface(p.x + u, p.z + v) - surface(p.x, p.z)) > 1.5)) continue;
      const chunks = chunksOf(p);
      if (chunks.some((c) => !Object.isExtensible(c.dungeons) || c.dungeons === w.chunk(-9999, -9999).dungeons || c.dungeons.length || c.colliders.length)) continue;
      if (stands.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 44)) continue;
      return p;
    }
  }
  throw new Error('no open land to lay the made-up place in');
}

const chunksOf = (p: { x: number; z: number }): ReturnType<ReturnType<typeof worldLayout>['chunk']>[] => {
  const out = [];
  for (let i = chunkOf(p.x - HALF); i <= chunkOf(p.x + CRYPT.u1); i++) for (let j = chunkOf(p.z - HALF); j <= chunkOf(p.z + HALF); j++) out.push(worldLayout().chunk(i, j));
  return out;
};

export function storeyWorld(): StoreyWorld {
  const c = openLand();
  const top = surface(c.x, c.z);
  const low = top - DEEP;
  const like = worldLayout().dungeons[0].layout;
  const room = (id: string, level: number, u: number, half: number): RoomLayout => ({
    ...like.rooms[0], def: { ...like.rooms[0].def, id, boss: undefined, hidden: undefined }, x: c.x + u, z: c.z, half, level, rise: 0, doors: [], windows: [],
    rect: { x0: c.x + u - half, z0: c.z - half, x1: c.x + u + half, z1: c.z + half },
  });
  const rooms = { upper: room('upper', top, 0, HALF), lower: room('lower', low, 0, HALF), crypt: room('crypt', low, 28, CRYPT.half) };
  const layout: DungeonLayout = { ...like, base: top, origin: { ...c }, rooms: Object.values(rooms), doors: [], windows: [], rect: { x0: c.x - HALF, z0: c.z - HALF, x1: c.x + CRYPT.u1, z1: c.z + HALF } };

  const inHall = (u: number, v: number): boolean => Math.abs(u) <= HALF && Math.abs(v) <= HALF;
  const inCrypt = (u: number, v: number): boolean => u >= CRYPT.u0 && u <= CRYPT.u1 && Math.abs(v) <= CRYPT.half;
  const storeys: Storeys = {
    floorsAt(x, z) {
      const [u, v] = [x - c.x, z - c.z];
      if (inCrypt(u, v)) return [low];
      if (!inHall(u, v)) return [];
      if (u <= LIP) return [low, top];
      return v <= RAMP ? [low, top - (DEEP * (u - LIP)) / (HALF - LIP)] : [low];
    },
    roomAt(x, z, y) {
      const [u, v] = [x - c.x, z - c.z];
      if (inCrypt(u, v)) return y > low - 0.45 && y < low + CRYPT.high ? rooms.crypt : undefined;
      if (!inHall(u, v) || y < low - 0.45 || y > top + ROOF) return undefined;
      return u <= LIP && y > top - 0.45 ? rooms.upper : rooms.lower;
    },
    cut: (x, z) => inHall(x - c.x, z - c.z),
    ceilingAt(x, z, y) {
      const [u, v] = [x - c.x, z - c.z];
      if (inCrypt(u, v)) return y < low + CRYPT.high ? low + CRYPT.high : Infinity;
      if (!inHall(u, v)) return Infinity;
      if (u <= LIP && y < top - SLAB) return top - SLAB;
      return y < top + ROOF ? top + ROOF : Infinity;
    },
    roofed: () => true,
  };

  const box = (u0: number, v0: number, u1: number, v1: number, y0: number, y1: number, more: Partial<Collider> = {}): Collider =>
    ({ kind: 'box', min: { x: c.x + u0, y: y0, z: c.z + v0 }, max: { x: c.x + u1, y: y1, z: c.z + v1 }, ...more }) as Collider;
  const wall = 0.5;
  const colliders = [
    box(-HALF, -HALF, LIP, HALF, top - SLAB, top, { deck: true }),
    box(LIP - 0.1, RAMP, LIP, HALF, top - SLAB, top + 1, { edge: true }),
    box(-HALF, -HALF, HALF, HALF, top + ROOF, top + ROOF + 0.5),
    box(-HALF - wall, -HALF, -HALF, HALF, low, top + ROOF),
    box(HALF, -HALF, HALF + wall, HALF, low, top + ROOF),
    box(-HALF, -HALF - wall, HALF, -HALF, low, top + ROOF),
    box(-HALF, HALF, HALF, HALF + wall, low, top + ROOF),
  ];

  setStoreys(layout, storeys);
  const chunks = chunksOf(c);
  for (const k of chunks) k.dungeons.push(layout);
  const g = createWorldGame();
  g.world.colliders.push(...colliders);
  return {
    g, top, low, layout,
    at: (u, v, y) => ({ x: c.x + u, y: g.world.ground(c.x + u, c.z + v, y), z: c.z + v }),
    clear() {
      setStoreys(layout, null);
      for (const k of chunks) k.dungeons.splice(k.dungeons.indexOf(layout), 1);
    },
  };
}
