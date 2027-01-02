/**
 * The moon's shadows over the far land (2026-12-31; docs/HORIZON.md): a peak lies dark behind its spur, a tower throws its shadow on the next. One
 * depth map is drawn from the moon over everything a realm has at its horizon, where it truly stands, and kept until the moon has moved
 * enough to tell, the realm changes, or a great one there has stirred. Render only.
 */

import * as THREE from 'three';
import { FAR } from '../../data/farLooks';
import { comparisonMap } from '../worldMaterial';
import { farShared } from './farShared';

export interface FarShadow {
  /** Draws the map (farShared.ts `uFarShadowMap`) if it must be: `cast` holds what stands there, `box` where, `stirred` whether any of it has moved. False where there is none to be had. */
  render(renderer: THREE.WebGLRenderer, cast: THREE.Scene, box: THREE.Box3, toMoon: THREE.Vector3, stirred: boolean): boolean;
  /** Something else stands there now: it is drawn anew. */
  stale(): void;
}

const TO_UNIT = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export function createFarShadow(): FarShadow {
  const { size, every } = FAR.shadow;
  const camera = new THREE.OrthographicCamera();
  let target: THREE.WebGLRenderTarget | null = null;
  const [was, corner, middle, aim] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let fresh = false;
  return {
    stale() {
      fresh = false;
    },
    render(renderer, cast, box, toMoon, stirred) {
      if (box.isEmpty() || toMoon.y < 0.02) {
        farShared.uFarShadow.value.x = 0;
        return false;
      }
      if (fresh && !stirred && was.angleTo(toMoon) < every) return true;
      if (!target) {
        const map = comparisonMap(size);
        target = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, depthTexture: map });
        farShared.uFarShadowMap.value = map;
      }
      was.copy(toMoon);
      box.getCenter(middle);
      camera.position.copy(middle).addScaledVector(toMoon, 6000);
      camera.up.set(0, 1, 0);
      camera.lookAt(aim.copy(middle));
      camera.updateMatrixWorld(true);
      const lens = camera.matrixWorldInverse;
      const seen = new THREE.Box3();
      for (let k = 0; k < 8; k++) seen.expandByPoint(corner.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).applyMatrix4(lens));
      [camera.left, camera.right, camera.bottom, camera.top] = [seen.min.x - 8, seen.max.x + 8, seen.min.y - 8, seen.max.y + 8];
      [camera.near, camera.far] = [-seen.max.z - 20, -seen.min.z + 20];
      camera.updateProjectionMatrix();
      farShared.uFarShadowMat.value.multiplyMatrices(TO_UNIT, camera.projectionMatrix).multiply(lens);
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.render(cast, camera);
      renderer.setRenderTarget(before);
      farShared.uFarShadow.value.x = 1;
      fresh = true;
      return true;
    },
  };
}
