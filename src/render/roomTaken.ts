/**
 * What a room's own builder has hung on its walls (2026-12-23, asked: a bookcase stood through a portrait in the Waites' parlour). A hall's
 * furniture (render/dungeonDressing.ts) is dealt along its walls by a rule that knows no room, and what one room alone has (render/roomOwn.ts)
 * is built by its tale; each knew the doorways, the torches and the set, and nothing of the other. `solidPieces` reads the boxes of what stands
 * out of the walls, and `through` says whether a thing about to be stood would pass through one. Render only.
 */

import type * as THREE from 'three';
import { pieces } from './doorClear';

export interface Box { min: [number, number, number]; max: [number, number, number] }

const FLAT = 0.045; // metres: a piece no thicker lies on the wall's face (a stain, a length of paper that still holds, a chalked line): a case may stand before it
const RUN = 5; // and one longer than this runs the wall's length (a rail, a beam, a rope): what stands there stands before it or under it
const LOW = 0.55; // what lies at a wall's foot no higher than this over the floor (litter, rubble, straw)
const SLIGHT = 0.02; // metres two boxes may share

/** The boxes of the connected pieces of `geos` that stand out from a wall over `floor`. */
export function solidPieces(geos: readonly THREE.BufferGeometry[], floor: number): Box[] {
  const out: Box[] = [];
  for (const g of geos) {
    const flat = g.index ? g.toNonIndexed() : g;
    const p = flat.getAttribute('position');
    const count = Math.floor(p.count / 3);
    const piece = pieces(count, p.array);
    const boxes = new Map<number, Box>();
    const at = p.array;
    for (let t = 0; t < count; t++) {
      let b = boxes.get(piece[t]!);
      if (!b) boxes.set(piece[t]!, (b = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }));
      for (let i = t * 9, k = 0; k < 9; k++, i++) {
        const [v, axis] = [at[i]!, k % 3];
        if (v < b.min[axis]!) b.min[axis] = v;
        if (v > b.max[axis]!) b.max[axis] = v;
      }
    }
    for (const b of boxes.values()) {
      const [dx, dy, dz] = [0, 1, 2].map((k) => b.max[k]! - b.min[k]!) as [number, number, number];
      if (Math.min(dx, dz) < FLAT || Math.max(dx, dz) > RUN || b.max[1] < floor + LOW || dy < SLIGHT) continue;
      out.push(b);
    }
  }
  return out;
}

const meet = (a: Box, b: Box): boolean => [0, 1, 2].every((k) => a.min[k]! < b.max[k]! - SLIGHT && a.max[k]! > b.min[k]! + SLIGHT);

/** Whether any of `geos` (a thing about to be stood) would pass through any of `taken`. */
export function through(geos: readonly THREE.BufferGeometry[], taken: readonly Box[]): boolean {
  if (!taken.length) return false;
  return geos.some((g) => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const b: Box = { min: [min.x, min.y, min.z], max: [max.x, max.y, max.z] };
    return taken.some((t) => meet(b, t));
  });
}
