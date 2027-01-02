/**
 * Where a drop of blood comes down (docs/IMPACT.md §3): on the ground as it slopes, on the water over it or on the wall before it, when,
 * and what stands there. Pure; render/blood.ts lets the drop fly and lays its mark.
 */

import type { V3 } from '../core/geom';
import { GORE_FX } from '../data/gore';
import { raycast, type CollisionWorld } from '../world/colliders';

export const FALLS = 9.8; // m/s²
const WALL_REACH = 1.1; // metres to either side of where a wall is met that it is taken to go on
const EDGE = 0.18; // metres to either side of the line at which a wall is felt for: an edge or a corner takes no mark

/** The face of a wall a line meets: where, its normal (level) and how far off. */
export interface WallFace { x: number; y: number; z: number; nx: number; nz: number; far: number }
export interface Landing extends V3 { t: number; on: 'ground' | 'water' | 'wall' }

/** Seconds a thing at `h` metres over its floor, going up at `vy`, takes to come down to it. */
export const fallTime = (h: number, vy: number): number => (vy + Math.sqrt(Math.max(0, vy * vy + 2 * FALLS * h))) / FALLS;

/** The wall that a level line from `at` along `dir` meets within GORE_FX.walls metres, if it is one that takes a mark there. */
export function wallAhead(w: CollisionWorld, at: V3, dir: { x: number; z: number }): WallFace | undefined {
  const l = Math.hypot(dir.x, dir.z);
  if (l < 0.2) return undefined;
  const [ux, uz] = [dir.x / l, dir.z / l];
  const reach = GORE_FX.walls;
  const meets = (side: number): { x: number; z: number; far: number } | undefined => { // the wall beside the line: its lie is told by two points of it
    const from = { x: at.x - uz * side, y: at.y, z: at.z + ux * side };
    const t = raycast(w, from, { x: from.x + ux * reach, y: at.y, z: from.z + uz * reach });
    return t < 1 && t > 0 ? { x: from.x + ux * reach * t, z: from.z + uz * reach * t, far: t * reach } : undefined;
  };
  const middle = meets(0);
  const [a, b] = middle ? [meets(-EDGE), meets(EDGE)] : [];
  if (!middle || !a || !b || Math.abs(a.far - b.far) > 0.5 || Math.abs(middle.far - (a.far + b.far) / 2) > 0.06) return undefined; // (an edge, a corner, a thing too narrow)
  if (w.ground(middle.x + ux * 0.4, middle.z + uz * 0.4, at.y) > at.y) return undefined; // (a bank of earth: what falls on it is the ground's)
  const [tx, tz] = [b.x - a.x, b.z - a.z];
  const n = Math.hypot(tx, tz) || 1;
  const toward = (tz * ux - tx * uz) / n > 0 ? -1 : 1;
  return { x: middle.x, y: at.y, z: middle.z, nx: (toward * tz) / n, nz: (-toward * tx) / n, far: middle.far };
}

/** Where a drop let go at `at` with `v` m/s comes down; `water` gives the top of what stands over the ground, null where it is dry. */
export function landing(at: V3, v: V3, ground: (x: number, z: number, y?: number) => number, water: (x: number, z: number, y?: number) => number | null, wall?: WallFace): Landing {
  let [floor, wet] = [ground(at.x, at.z, at.y), false];
  for (let i = 0; i < 2; i++) { // (and once more by the ground it finds there: it is not level)
    const t = fallTime(Math.max(0, at.y - floor), v.y);
    const [x, z] = [at.x + v.x * t, at.z + v.z * t];
    const top = water(x, z, at.y);
    wet = top !== null;
    floor = top ?? ground(x, z, at.y);
  }
  const t = fallTime(Math.max(0, at.y - floor), v.y);
  const into = wall ? v.x * wall.nx + v.z * wall.nz : 0;
  if (wall && into < -1e-3) {
    const tw = ((wall.x - at.x) * wall.nx + (wall.z - at.z) * wall.nz) / into;
    const [x, z] = [at.x + v.x * tw, at.z + v.z * tw];
    if (tw > 0 && tw < t && Math.hypot(x - wall.x, z - wall.z) < WALL_REACH) return { t: tw, x, y: at.y + v.y * tw - 0.5 * FALLS * tw * tw, z, on: 'wall' };
  }
  return { t, x: at.x + v.x * t, y: floor, z: at.z + v.z * t, on: wet ? 'water' : 'ground' };
}
