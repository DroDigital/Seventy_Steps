/**
 * The roofs about the investigator, for the mist (2026-12-30; world/openings.ts says how far under one a point is). The mist was one thing for the whole
 * picture, the land's or a crypt's by where the camera was: from the quad the Library's hall stood full of the quad's mist, and on the frame the lens
 * went through the door there was none. This map is read at every step of the mist's march (shaders/fog.ts `roofOver`), so that each place has its own:
 * how far under a roof it is, the height of that roof (over it the open air goes on), and the floor the room's mist lies on. The map lies on
 * whole cells of the world, so it does not swim as it is laid again. Render only.
 */

import * as THREE from 'three';
import { THRESHOLD } from '../data/fogs';
import { floorAt, type DungeonLayout } from '../world/dungeonKit';
import { inletsOf, inWay, isRoofed, roofTop, shareAt, shareWithin } from '../world/openings';

const { cells: N, cell: CELL, step: STEP, wall: WALL } = THRESHOLD;
const texture = new THREE.DataTexture(new Uint16Array(N * N * 4), N, N, THREE.RGBAFormat, THREE.HalfFloatType);
texture.minFilter = texture.magFilter = THREE.LinearFilter;
texture.needsUpdate = true;

/** The map (under a roof: how far, the roof's height, the floor's), and its window: where it begins (x, z), 1 / its span in metres (0: no roof is near), and the height the other two are told from. */
export const ROOF_MAP = { texture, window: { value: new THREE.Vector4(0, 0, 0, 0) } };

export interface RoofMap {
  /** Keeps the map about (x, z). `dungeons`: all there are. */
  update(x: number, z: number, dungeons: readonly { layout: DungeonLayout }[]): void;
}

export function createRoofMap(): RoofMap {
  const at = { x: Infinity, z: Infinity, of: null as unknown };
  const data = texture.image.data as Uint16Array;
  const half = THREE.DataUtils.toHalfFloat;
  return {
    update(x, z, dungeons) {
      if (Math.hypot(x - at.x, z - at.z) < STEP && at.of === dungeons) return;
      Object.assign(at, { x, z, of: dungeons });
      const [i0, j0] = [Math.round(x / CELL) - N / 2, Math.round(z / CELL) - N / 2];
      const [x0, z0, span] = [i0 * CELL, j0 * CELL, N * CELL];
      const near = dungeons.filter(({ layout: { rect: r } }) => r.x1 + WALL > x0 && r.x0 - WALL < x0 + span && r.z1 + WALL > z0 && r.z0 - WALL < z0 + span).map((d) => d.layout);
      ROOF_MAP.window.value.set(x0, z0, near.length ? 1 / span : 0, near[0]?.base ?? 0);
      if (!near.length) return;
      const base = near[0]!.base;
      data.fill(0);
      const cells = (lo: number, hi: number, from: number): [number, number] => [Math.max(0, Math.ceil(lo / CELL - 0.5) - from), Math.min(N - 1, Math.floor(hi / CELL - 0.5) - from)];
      for (const within of [false, true]) { // the walls about every room first, and then the rooms, for a wall is two rooms'
        for (const d of near) {
          for (const r of d.rooms) {
            if (!isRoofed(d, r)) continue;
            const out = within ? 0 : WALL;
            const [ia, ib] = cells(r.rect.x0 - out, r.rect.x1 + out, i0);
            const [ja, jb] = cells(r.rect.z0 - out, r.rect.z1 + out, j0);
            const top = half(roofTop(r) - base);
            for (let j = ja; j <= jb; j++) {
              for (let i = ia; i <= ib; i++) {
                const [px, pz] = [(i0 + i + 0.5) * CELL, (j0 + j + 0.5) * CELL];
                const inside = px > r.rect.x0 && px < r.rect.x1 && pz > r.rect.z0 && pz < r.rect.z1;
                if (inside !== within) continue;
                const k = 4 * (j * N + i);
                const way = within ? undefined : inletsOf(d).get(r)?.find((o) => inWay(o, px, pz));
                const share = half(within ? shareWithin(d, r, px, pz) : way ? shareAt(way.come) : 1);
                data[k] = within || !data[k + 1] ? share : Math.min(data[k]!, share); // (a wall between two rooms is asked of both: the one the mist comes into by a door knows of it)
                data[k + 1] = top;
                data[k + 2] = half(floorAt(r, px, pz) - base);
              }
            }
          }
        }
      }
      texture.needsUpdate = true;
    },
  };
}
