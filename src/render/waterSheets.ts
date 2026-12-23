/**
 * The inland waters that are standing in the scene now (2026-12-23; docs/WATER.md): each mesh of one says where it lies as it is made and is
 * forgotten as its geometry is let go. Two things ask: the mist, which lies thin over water (render/waterMap.ts), and the mirror, which is
 * drawn in the water nearest the eye (render/reflection.ts), with every water hidden while it is. Render only.
 */

import * as THREE from 'three';
import type { Rect } from '../world/worldMap';

export interface WaterSheet {
  y: number; // its surface
  bounds: Rect;
  /** Metres from (x, z) to its edge: negative on the water. */
  dist(x: number, z: number): number;
  mirrors: boolean; // whether the world is worth drawing again for it (not at the foot of a well)
}

const laid = new Map<THREE.Object3D, readonly WaterSheet[]>();
let changes = 0;

/** `mesh` is the water of `sheets`, until its geometry is disposed of, or what is given back is called. */
export function laySheets(mesh: THREE.Mesh, sheets: readonly WaterSheet[]): () => void {
  laid.set(mesh, sheets);
  changes++;
  const go = (): void => {
    if (laid.get(mesh) === sheets && laid.delete(mesh)) changes++;
  };
  mesh.geometry.addEventListener('dispose', go);
  return go;
}

/** Every water laid now. */
export const allSheets = (): WaterSheet[] => [...laid.values()].flat();
/** The meshes they are drawn by. */
export const sheetMeshes = (): Iterable<THREE.Object3D> => laid.keys();
/** Counts up each time a water is laid or let go. */
export const sheetChanges = (): number => changes;

/** The box's own outline as a sheet's. */
export const boxSheet = (b: Rect, y: number, mirrors: boolean): WaterSheet => ({
  y, bounds: b, mirrors,
  dist: (x, z) => {
    const [dx, dz] = [Math.max(b.x0 - x, x - b.x1), Math.max(b.z0 - z, z - b.z1)];
    return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
  },
});

/** The water nearest (x, z) that mirrors, lies under `y` and passes `seen`, if one is within `reach` metres. */
export function nearestMirror(x: number, y: number, z: number, reach: number, seen: (s: WaterSheet) => boolean): WaterSheet | null {
  let [best, near] = [null as WaterSheet | null, reach];
  for (const sheets of laid.values()) {
    for (const s of sheets) {
      if (!s.mirrors || y < s.y + 0.4) continue;
      const { x0, z0, x1, z1 } = s.bounds;
      if (Math.max(x0 - x, x - x1, z0 - z, z - z1) > near) continue;
      const d = Math.max(0, s.dist(x, z));
      if (d < near && seen(s)) [best, near] = [s, d];
    }
  }
  return best;
}
