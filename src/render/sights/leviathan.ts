/**
 * Something passing (2026-12-31; docs/HORIZON.md): a back so long that it is out of the water in two places at once and under it between, each part of it going over
 * where the part before went (courses.ts `backAt`), the sea breaking white where it comes up and closes; then its tail, and nothing. Render only.
 */

import * as THREE from 'three';
import { farBodyMesh, type FarBodyMesh } from '../far/farBodyMesh';
import { farShape, fetchFar } from '../far/farLibrary';
import { farEye, farSeen, type FarEye } from '../far/farSight';
import { backAt, browAt, ease, LEVIATHAN } from './courses';
import { placed, SEA_LEVEL, turned, type Sight, type SightPlace } from './kit';
import { createFarSpray } from './spray';

const HALF = 95; // metres from the middle of the model to its brow (tools/far/forms/sculpts.py)

export function createLeviathan(scene: THREE.Scene): Sight {
  let body: FarBodyMesh | null = null;
  let at: SightPlace | null = null;
  const alpha = { value: 0 };
  const mist = { value: new THREE.Vector4(0.35, 4, 0, 0) };
  const spray = createFarSpray(80);
  const eye: FarEye = { at: new THREE.Vector3(), ahead: new THREE.Vector3(), half: 1 };
  scene.add(spray.mesh);
  /** Its joints, laid along its line: each at its own height, leaning as the line runs. */
  function lie(age: number, pose: Float32Array): void {
    farShape('leviathan')!.model.bones.forEach((b, i) => {
      const z = b.at[2];
      const u = browAt(age) - (HALF - z);
      const y = backAt(u, age);
      const lean = Math.atan2(backAt(u + 3, age) - backAt(u - 3, age), 6); // up toward its brow
      const side = 2.2 * Math.sin(u * 0.045 + 1.3) * Math.min(1, (HALF - z) / 40 + 0.2);
      const roll = 0.16 * Math.sin(u * 0.05 - age * 0.5);
      const [c, s, cr, sr] = [Math.cos(-lean), Math.sin(-lean), Math.cos(roll), Math.sin(roll)];
      // about its own place: turned over x (its lean) after z (its roll), and moved
      const m = [cr, c * sr, s * sr, -sr, c * cr, s * cr, 0, -s, c];
      const o = i * 16;
      pose.set([m[0]!, m[1]!, m[2]!, 0, m[3]!, m[4]!, m[5]!, 0, m[6]!, m[7]!, m[8]!, 0, side - m[6]! * z, y - m[7]! * z, z - m[8]! * z, 1], o);
    });
  }
  return {
    get ready() {
      void fetchFar(['leviathan']);
      return !!farShape('leviathan');
    },
    course: (p) => Array.from({ length: 91 }, (_, k) => placed(p, p.side * (k * 8 - 310), LEVIATHAN.near)),
    begin(p) {
      at = p;
      const shape = farShape('leviathan');
      if (!shape) return;
      if (body) scene.remove(body.mesh);
      body = farBodyMesh(p.region, SEA_LEVEL, mist, { id: 'leviathan', at: [0, 0], clear: 0.42 }, shape, alpha);
      body.u.uShine!.value = 1.3; // (it is wet)
      scene.add(body.mesh);
    },
    update(age, air) {
      if (!at || !body?.pose) return false;
      const middle = at.side * (browAt(age) - HALF);
      const [x, z] = placed(at, middle, LEVIATHAN.near);
      body.mesh.position.set(x, SEA_LEVEL, z);
      body.mesh.rotation.y = turned(at, (at.side * Math.PI) / 2);
      body.mesh.updateMatrixWorld(true);
      alpha.value = 1;
      body.mesh.visible = farSeen(farEye(air.camera, eye), body.mesh.geometry.boundingSphere!, body.mesh.matrixWorld);
      if (body.mesh.visible) lie(age, body.pose);
      // where its back comes up through the sea and goes down again, the water breaks
      let was = -99;
      for (let k = 0; k <= 60; k++) {
        const u = browAt(age) - (k / 60) * LEVIATHAN.long;
        const top = backAt(u, age) + 6.5;
        if (k && was * top < 0) {
          const [sx, sz] = placed(at, at.side * u, LEVIATHAN.near - 5);
          const much = 0.85 * ease(age / 3) * ease((LEVIATHAN.whole - age) / 4);
          for (let q = 0; q < 5; q++) {
            const puff = age * 0.8 + q * 0.37 + k * 0.11; // each goes up and falls, and another after it
            const f = puff - Math.floor(puff);
            const [ox, oz] = [4.6 * Math.sin(Math.floor(puff) * 2.3 + q * 2.1), 3 * Math.cos(q * 1.7)];
            spray.lay(sx + ox, SEA_LEVEL - 0.5, sz + oz, 10 + 5 * f + q, 3 + 9 * Math.sin(Math.PI * f) ** 0.7, much * (1 - f * f), k + q * 3 + Math.floor(puff));
          }
        }
        was = top;
      }
      spray.show();
      return age < LEVIATHAN.whole;
    },
    end() {
      if (body) body.mesh.visible = false;
      spray.show();
    },
  };
}
