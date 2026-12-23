/**
 * Where water lies about the investigator, for the mist (2026-12-23; docs/WATER.md). The low mist holds its whole depth everywhere below
 * the investigator's ground, and the sea and every pool lie below it: they were drowned in it, and the best sea in the world would not have
 * been seen. So a small map is kept, 1 over open water and eased to 0 at its edge, which the mist is thinned by (shaders/fog.ts `waterShare`):
 * the sea's depth from its own window, and the inland sheets that stand. The rock of a sea cliff, its face and what lies at its foot, is
 * counted with the water: it was land, so the mist stood on it as high as the cliff, a few metres thick, and ended like a wall. The map lies
 * on whole cells of the world, so it does not swim as it is laid again. Render only.
 */

import * as THREE from 'three';
import { WATER_MIST } from '../data/waterTuning';
import { dungeonRoomAt } from '../world/terrain';
import { allSheets, sheetChanges } from './waterSheets';

const { cells: N, cell: CELL } = WATER_MIST;
const texture = new THREE.DataTexture(new Uint8Array(N * N), N, N, THREE.RedFormat);
texture.minFilter = texture.magFilter = THREE.LinearFilter;
texture.needsUpdate = true;

/** The map, and its window: where it begins (x, z), 1 / its span in metres, and whether there is any water in it. */
export const WATER_MAP = { texture, window: { value: new THREE.Vector4(0, 0, 1 / (N * CELL), 0) } };

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Of each cell of a square of `N`, the greatest within `r` cells of it to each side, laid into `out`. */
function greatest(of: Float32Array, r: number, out: Float32Array): Float32Array {
  const across = new Float32Array(N * N);
  const run = (from: Float32Array, to: Float32Array, step: number, line: number): void => {
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        let most = -Infinity;
        for (let k = Math.max(0, i - r), end = Math.min(N - 1, i + r); k <= end; k++) {
          const v = from[j * line + k * step]!;
          if (v > most) most = v;
        }
        to[j * line + i * step] = most;
      }
    }
  };
  run(of, across, 1, N);
  run(across, out, N, 1);
  return out;
}

/** What is known of the sea: its depth at a point (metres), once it is known. */
export interface SeaDepths {
  depthAt(x: number, z: number): number;
  readonly ready: boolean;
}

export interface WaterMap {
  /** Keeps the map about (x, z). */
  update(x: number, z: number): void;
}

export function createWaterMap(sea: SeaDepths): WaterMap {
  const at = { x: Infinity, z: Infinity, changes: -1, ready: false };
  const data = texture.image.data as Uint8Array;
  const [ground, top, water, near] = [new Float32Array(N * N), new Float32Array(N * N), new Float32Array(N * N), new Float32Array(N * N)]; // over the sea's level; the highest of it about each cell; the sea's share; the most of that about it
  return {
    update(x, z) {
      if (Math.hypot(x - at.x, z - at.z) < WATER_MIST.step && at.changes === sheetChanges() && at.ready === sea.ready) return;
      Object.assign(at, { x, z, changes: sheetChanges(), ready: sea.ready });
      const [i0, j0] = [Math.round(x / CELL) - N / 2, Math.round(z / CELL) - N / 2];
      let any = 0;
      const [from, to] = WATER_MIST.shore;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const [px, pz] = [(i0 + i + 0.5) * CELL, (j0 + j + 0.5) * CELL];
          const depth = sea.ready ? sea.depthAt(px, pz) : 0;
          let v = smooth(from, to, depth);
          if (v > 0 && dungeonRoomAt(px, pz)) v = 0; // (the sea stops at a dungeon's walls: render/seaMask.ts)
          ground[j * N + i] = -depth;
          water[j * N + i] = v;
          any = Math.max(any, v);
        }
      }
      if (any > 0) {
        greatest(ground, WATER_MIST.beside, top);
        greatest(water, WATER_MIST.foot, near);
      }
      for (let k = 0; k < N * N; k++) data[k] = 255 * (any > 0 ? Math.max(water[k]!, near[k]! * smooth(...WATER_MIST.cliff, top[k]! - ground[k]!)) : 0);
      for (const s of allSheets()) {
        const lo = (v: number, o: number): number => Math.max(0, Math.floor(v / CELL - 1) - o);
        const hi = (v: number, o: number): number => Math.min(N - 1, Math.ceil(v / CELL + 1) - o);
        for (let j = lo(s.bounds.z0, j0); j <= hi(s.bounds.z1, j0); j++) {
          for (let i = lo(s.bounds.x0, i0); i <= hi(s.bounds.x1, i0); i++) {
            const v = smooth(0.6, -1.6, s.dist((i0 + i + 0.5) * CELL, (j0 + j + 0.5) * CELL));
            any = Math.max(any, v);
            data[j * N + i] = Math.max(data[j * N + i]!, v * 255);
          }
        }
      }
      texture.needsUpdate = true;
      WATER_MAP.window.value.set(i0 * CELL, j0 * CELL, 1 / (N * CELL), any > 0 ? 1 : 0);
    },
  };
}
