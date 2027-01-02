/**
 * How a flat thing lies on the land (2026-12-23; render only). The ring where a bolt will fall, a blow's scar and shock, a body's shadow, a creature's print and a
 * spat pool were level sheets at the height of their middle: on a hillside half of each lay in the hill and the other half hung over the slope (a strike's ring half a
 * metre off its ground at one place of the land in four). Here is the land as its mesh is drawn, a height each metre and the cells cut the same way
 * (render/terrainMesh.ts), and over it the water that stands there, kept as it is asked for. What is large is laid over it point by point (`riseOf`: the decals, a
 * pool), what is small is turned to its slope (`tilt`: a shadow, a print).
 */

import * as THREE from 'three';
import { WORLD } from '../data/tuning';
import type { Game } from '../systems/components';
import { deckAt } from '../world/harbours';
import { inlandWater } from '../world/inlandWater';
import { worldLayout } from '../world/placements';
import { inDungeon, surface } from '../world/terrain';

const SIDE = 128; // corners of the mesh kept, a square of them: a power of two, one farther off taking the place of one behind
const STEEP = 1.2; // the most a mark climbs for each metre out from its middle: past a brink it ends in the air, it does not hang down the rock
const UP = new THREE.Vector3(0, 1, 0);

export interface GroundLie {
  /** The height of what a mark lies on at (x, z), itself at about `y`: the land as it is drawn, or the water over it; null where the floor is a level one of its own (a dungeon's rooms, a pier, the arena). */
  at(x: number, z: number, y?: number): number | null;
}

export function createGroundLie(g: Game): GroundLie {
  const [heights, east, south] = [new Float64Array(SIDE * SIDE), new Int32Array(SIDE * SIDE), new Int32Array(SIDE * SIDE)];
  let of: ReturnType<typeof worldLayout> | null = null; // the layout they were asked of (the world editor lays another)
  /** The height of the mesh's corner (i, j), NaN where the land is not what is stood on. */
  const corner = (i: number, j: number): number => {
    const k = (j & (SIDE - 1)) * SIDE + (i & (SIDE - 1));
    if (east[k] !== i || south[k] !== j) {
      const [x, z] = [i * WORLD.meshCell, j * WORLD.meshCell];
      heights[k] = inDungeon(x, z) || deckAt(x, z) !== null ? NaN : Math.max(surface(x, z), inlandWater(x, z) ?? WORLD.seaLevel, WORLD.seaLevel);
      east[k] = i;
      south[k] = j;
    }
    return heights[k]!;
  };
  return {
    at(x, z, y0) {
      if (!g.overworld) return null;
      if (y0 !== undefined && g.world.tiers?.at(x, z) && Math.abs(g.world.ground(x, z, y0) - surface(x, z)) > 0.3) return null; // (a floor over a floor, or one under the whole land)
      const layout = worldLayout();
      if (of !== layout) {
        of = layout;
        east.fill(0x7fffffff);
      }
      const u = x / WORLD.meshCell;
      const v = z / WORLD.meshCell;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const b = corner(i + 1, j);
      const c = corner(i, j + 1);
      const near = u - i + v - j < 1; // which of the cell's two triangles
      const a = near ? corner(i, j) : corner(i + 1, j + 1);
      const y = near ? a + (b - a) * (u - i) + (c - a) * (v - j) : a + (c - a) * (i + 1 - u) + (b - a) * (j + 1 - v);
      return Number.isNaN(y) ? null : y;
    },
  };
}

/** How much higher than `y0`, the land under a mark's middle, a point of it `out` metres from there is to lie. */
export function riseOf(lie: GroundLie, y0: number, x: number, z: number, out: number): number {
  const y = lie.at(x, z, y0);
  return y === null ? 0 : Math.min(STEEP * out, Math.max(-STEEP * out, y - y0));
}

const [normal, lean] = [new THREE.Vector3(), new THREE.Quaternion()];
/** Turns `q` to lay a flat thing (its face +y, its length +z) at (x, z) turned by `yaw` along the land at about `y`, the slope read `reach` metres to each side of it; level where there is no slope to lie on. */
export function tilt(lie: GroundLie, x: number, y: number, z: number, reach: number, yaw: number, q: THREE.Quaternion): THREE.Quaternion {
  q.setFromAxisAngle(UP, yaw);
  const [w, e, n, s] = [lie.at(x - reach, z, y), lie.at(x + reach, z, y), lie.at(x, z - reach, y), lie.at(x, z + reach, y)];
  if (w === null || e === null || n === null || s === null) return q;
  normal.set(w - e, 2 * reach, n - s);
  if (Math.hypot(normal.x, normal.z) > STEEP * normal.y) return q; // (at a brink)
  return q.premultiply(lean.setFromUnitVectors(UP, normal.normalize()));
}
