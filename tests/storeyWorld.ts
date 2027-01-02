/**
 * A made-up place of floors over floors, handed to the real game through the seam (src/world/storeys.ts) and laid in open land where nothing stands:
 *  - a hall 24 m square sunk in the land: its upper floor is level with the land (west of `u` = 4), its lower one six metres beneath it, all through; east of
 *    the upper floor's open edge one looks down on the lower, and a ramp along the north wall joins them;
 *  - a crypt beside it, under the whole land, its floor as deep as the hall's.
 * Places are told as (u, v) from the hall's middle. `clear` takes it away again.
 */

import type { V3 } from '../src/core/geom';
import { REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import type { Game } from '../src/systems/components';
import { createWorldGame } from '../src/systems/game';
import type { Collider } from '../src/world/colliders';
import type { DungeonLayout, RoomLayout } from '../src/world/dungeonKit';
import { worldLayout } from '../src/world/placements';
import { setStoreys, type Storeys } from '../src/world/storeys';
import { surface } from '../src/world/terrain';
import { createWorldCollision } from '../src/world/worldCollision';
import { chunkKey, chunkOf, regionAt, regionRect } from '../src/world/worldMap';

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

/** Level, dry land where nothing is placed and nothing stands. */
function openLand(): { x: number; z: number } {
  const w = worldLayout();
  const world = createWorldCollision();
  const middle = (d: DungeonLayout): { x: number; z: number } => ({ x: (d.rect.x0 + d.rect.x1) / 2, z: (d.rect.z0 + d.rect.z1) / 2 });
  const stands = [...w.signs.map((s) => s.rest), ...w.gates, ...w.arenas, ...w.spawns.map((s) => s.at), ...w.dungeons.map((d) => middle(d.layout))];
  const corners = [[-HALF, -HALF], [HALF, HALF], [-HALF, HALF], [HALF, -HALF], [CRYPT.u1, CRYPT.half], [CRYPT.u1, -CRYPT.half]];
  for (const r of REGIONS) {
    const { x0, z0, x1, z1 } = regionRect(r);
    for (let x = x0 + 40; x < x1 - 60; x += 12) {
      for (let z = z0 + 40; z < z1 - 40; z += 12) {
        if (!regionAt(x, z) || surface(x, z) < WORLD.seaLevel + 8) continue;
        if (corners.some(([u, v]) => !regionAt(x + u, z + v) || Math.abs(surface(x + u, z + v) - surface(x, z)) > 1.5)) continue;
        if (stands.some((t) => Math.hypot(t.x - x - 12, t.z - z) < 44)) continue;
        if (world.near!(x - HALF - 1, z - HALF - 1, x + CRYPT.u1 + 1, z + HALF + 1).length) continue;
        return { x, z };
      }
    }
  }
  throw new Error('no open land to lay the made-up place in');
}

/** Puts the layout among the world's dungeons, and returns what takes it out again. */
function among(layout: DungeonLayout): () => void {
  const w = worldLayout();
  const was = w.chunk;
  const mine = new Map<number, ReturnType<typeof was>>();
  const r = layout.rect;
  for (let i = chunkOf(r.x0); i <= chunkOf(r.x1); i++) {
    for (let j = chunkOf(r.z0); j <= chunkOf(r.z1); j++) mine.set(chunkKey(i, j), { ...was(i, j), dungeons: [...was(i, j).dungeons, layout] });
  }
  w.chunk = (i, j) => mine.get(chunkKey(i, j)) ?? was(i, j);
  return () => void (w.chunk = was);
}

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
  const told: number[] = []; // one array for every answer, written over at the next question, as the chambers' own is (world/chambers/surfaces.ts)
  const tell = (...floors: number[]): readonly number[] => {
    told.length = 0;
    told.push(...floors);
    return told;
  };
  const storeys: Storeys = {
    floorsAt(x, z) {
      const [u, v] = [x - c.x, z - c.z];
      if (inCrypt(u, v)) return tell(low);
      if (!inHall(u, v)) return tell();
      if (u <= LIP) return tell(low, top);
      return v <= RAMP ? tell(low, top - (DEEP * (u - LIP)) / (HALF - LIP)) : tell(low);
    },
    roomAt(x, z, y) {
      tell(NaN);
      const [u, v] = [x - c.x, z - c.z];
      if (inCrypt(u, v)) return y > low - 0.45 && y < low + CRYPT.high ? rooms.crypt : undefined;
      if (!inHall(u, v) || y < low - 0.45 || y > top + ROOF) return undefined;
      return u <= LIP && y > top - 0.45 ? rooms.upper : rooms.lower;
    },
    cut(x, z) {
      tell(NaN);
      return inHall(x - c.x, z - c.z);
    },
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
  const takeOut = among(layout);
  const g = createWorldGame();
  g.world.colliders.push(...colliders);
  return {
    g, top, low, layout,
    at: (u, v, y) => ({ x: c.x + u, y: g.world.ground(c.x + u, c.z + v, y), z: c.z + v }),
    clear() {
      setStoreys(layout, null);
      takeOut();
    },
  };
}
