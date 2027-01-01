/**
 * Where a tree's twigs end (2026-12-31), read off the tree as it is drawn (render/propShapes.ts): the points of its wood that have the least wood about them, and stand farthest out. For what
 * burns or sits at a bough's tip. In the world's coordinates.
 */

import type { V3 } from '../../core/geom';
import type { Prop } from '../../world/chunks';
import { propDrop } from '../../world/propDrop';
import { isMoving } from '../motion';
import { propPieces } from '../propShapes';

const CELL = 0.32; // metres a side of the cells its wood is counted in
const CROWDED = 3; // a cell with more wooded neighbours than this is a bough's length and not its end

const key = (x: number, y: number, z: number): number => ((x + 128) * 256 + (y + 128)) * 256 + (z + 128);

/** Up to `most` tips of a tree, no two nearer than `apart` metres, the farthest out first; and how much of it is leaves (0 a bare one). */
export function twigsOf(p: Prop, region: string, most: number, apart = 0.45): { tips: V3[]; leafy: number } {
  const cells = new Map<number, { x: number; y: number; z: number; out: number; at: readonly [number, number, number] }>();
  let [wood, leaf] = [0, 0];
  for (const q of propPieces(p, [0.5, 0.5, 0.5], region)) {
    if (!q.geo || isMoving(q.geo)) continue;
    const pos = q.geo.getAttribute('position');
    if (q.mat !== 'bark' && q.mat !== 'wood') {
      leaf += pos.count;
      q.geo.dispose();
      continue;
    }
    wood += pos.count;
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const at = [Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)] as const;
      const k = key(...at);
      const out = Math.hypot(x, z) + 0.7 * y;
      const had = cells.get(k);
      if (!had || had.out < out) cells.set(k, { x, y, z, out, at });
    }
    q.geo.dispose();
  }
  const ends = [...cells.values()].filter((c) => {
    if (c.y < p.h * 0.28) return false;
    let about = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if ((i || j || k) && cells.has(key(c.at[0] + i, c.at[1] + j, c.at[2] + k))) about++;
    return about <= CROWDED;
  }).sort((a, b) => b.out - a.out);
  const kept: { x: number; y: number; z: number }[] = [];
  for (const e of ends) {
    if (kept.length >= most) break;
    if (kept.every((k) => Math.hypot(k.x - e.x, k.y - e.y, k.z - e.z) > apart)) kept.push(e);
  }
  const [sin, cos, y0] = [Math.sin(p.yaw), Math.cos(p.yaw), p.y - propDrop(p)];
  return { tips: kept.map((t) => ({ x: p.x + t.x * cos + t.z * sin, y: y0 + t.y, z: p.z - t.x * sin + t.z * cos })), leafy: leaf / Math.max(1, wood + leaf) };
}
