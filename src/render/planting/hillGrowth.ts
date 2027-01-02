/**
 * What grows on a dungeon's hill in a planted realm (data/plantings.ts): the same planting as on the land about it, by the hill's own height, its drifts along its flank. It is the dungeon's, not the field's
 * (field.ts): it comes and goes with the hill, and is hidden with it where a hall is seen from within (render/vaults/vaultView.ts). One drawing of it, the middle one. Render only.
 */

import * as THREE from 'three';
import { PLANTINGS } from '../../data/plantings';
import { WORLD } from '../../data/tuning';
import { isStand } from '../../data/stands';
import { planJob, growIn } from '../../world/planting';
import { plantSheetJob } from '../../world/plantSheet';
import { beforeMouth, cragAt, cutAt, hillAt, hillOf, MOUTH_CLEAR, smoothRise } from '../../world/moundHill';
import type { Dungeon } from '../../world/placements';
import { surface } from '../../world/terrain';
import { rectDistance } from '../../world/worldMap';
import { hillHeight } from '../hillMesh';
import { FAMILIES } from './family';
import { geometryOf, thrownOf } from './field';
import { PLANT_CASTER, plantDepth, plantMaterial } from './material';
import { makeForms, Plot, UNITS } from './stamp';

const SIDE = 32; // metres a side of one mesh
const PIECE = 8; // and of what is laid in one go
const MOST = 1.3; // metres: how tall it grows there (what is taller hides the way in, and the hill's own line)
const BARE = 0.55; // crag past which a steep flank is rock

export function* hillGrowth(d: Dungeon, region: string): Generator<void, THREE.Mesh[]> {
  const { layout } = d;
  const h = hillOf(layout);
  const family = FAMILIES[region];
  const out: THREE.Mesh[] = [];
  if (!h || !family || !PLANTINGS[region]) return out;
  const on = (x: number, z: number): boolean => hillAt(h, x, z) && smoothRise(h, x, z) > 0.05;
  const height = (x: number, z: number): number => (on(x, z) ? hillHeight(h, x, z, surface) : surface(x, z));
  const room = (x: number, z: number): number => {
    const hill = on(x, z);
    let most = MOST;
    if (!hill) for (const q of layout.rooms) most = Math.min(most, 0.5 * (rectDistance(q.rect, x, z) - 0.8));
    for (const o of layout.doors) {
      if (o.b) continue;
      const m = beforeMouth(o, x, z);
      if (m.o < -0.5 || m.o > 14) continue;
      most = Math.min(most, 0.4 * (Math.abs(m.a) - (hill ? cutAt(m.o) + 0.6 : MOUTH_CLEAR - 0.6)));
    }
    if (hill && most > 0) {
      const e = 0.5;
      const steep = Math.hypot(smoothRise(h, x + e, z) - smoothRise(h, x - e, z), smoothRise(h, x, z + e) - smoothRise(h, x, z - e)) / (2 * e);
      if (steep > 0.8 && cragAt(h, x, z) > BARE) return 0;
    }
    return Math.max(0, most);
  };
  yield* makeForms(family);
  const r = layout.rect;
  const rect = { x0: r.x0 - 1, z0: r.z0 - 1, x1: r.x1 + 1, z1: r.z1 + 1 };
  const at = (v: number): number => Math.floor(v / WORLD.chunk);
  for (let cz = at(rect.z0); cz <= at(rect.z1); cz++) for (let cx = at(rect.x0); cx <= at(rect.x1); cx++) {
    const sheet = yield* plantSheetJob(cx, cz, [], undefined, { rect, height, room });
    if (!sheet || sheet.planting.region !== region) continue;
    const plan = yield* planJob(sheet);
    for (let z0 = cz * WORLD.chunk; z0 < (cz + 1) * WORLD.chunk; z0 += SIDE) for (let x0 = cx * WORLD.chunk; x0 < (cx + 1) * WORLD.chunk; x0 += SIDE) {
      if (x0 > rect.x1 || z0 > rect.z1 || x0 + SIDE < rect.x0 || z0 + SIDE < rect.z0) continue;
      const [x, z] = [x0 + SIDE / 2, z0 + SIDE / 2];
      const y = height(x, z);
      const plot = new Plot();
      plot.begin(family, 1, x, y, z);
      for (let j = 0; j < SIDE; j += PIECE) for (let i = 0; i < SIDE; i += PIECE) {
        growIn(plan, { x0: x0 + i, z0: z0 + j, x1: x0 + i + PIECE, z1: z0 + j + PIECE }, 1, (g) => {
          if (isStand(g.form) || room(g.x, g.z) <= 0) return;
          g.y = height(g.x, g.z) - 0.02; // (its ledges are finer than the sheet's metre)
          plot.set(g);
        });
        yield;
      }
      const cut = plot.cut();
      if (!cut) continue;
      const geo = geometryOf(cut, SIDE * 0.7072 + 1.5);
      const meshes = [new THREE.Mesh(geo, plantMaterial(region, 3))];
      if (cut.casts.length) {
        const shade = new THREE.Mesh(thrownOf(geo, cut.casts), plantDepth(region, 3));
        shade.layers.set(PLANT_CASTER);
        meshes.push(shade);
      }
      for (const m of meshes) {
        m.position.set(x, y, z);
        m.scale.setScalar(1 / UNITS);
        m.updateMatrix();
        m.matrixAutoUpdate = false;
        m.matrixWorldNeedsUpdate = true;
        out.push(m);
      }
      yield;
    }
  }
  return out;
}
