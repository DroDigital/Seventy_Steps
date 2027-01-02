/**
 * The water mirrors the world (round 35: the sea reflected a flat gradient and a path of moonlight, and
 * the lights and the shore and the houses standing over it were not in it): when there is sea about
 * the investigator, the scene is drawn once more from a camera mirrored in the sea's surface, at half
 * the picture's size, with whatever lies under the surface cut away (world material, `uClipY`) and the
 * sea itself left out; the sea's shader reads that picture, turned over, through its own ripples, as
 * much as the glancing angle makes a mirror of it. 2026-12-23 (docs/WATER.md): a plane mirrors one height of water, so it is the nearest
 * water's: a pool's, a river's or a canal's that stands before the eye (render/waterSheets.ts), or else the sea's; every other water keeps
 * the sky's own light. Render only.
 */

import * as THREE from 'three';
import { RENDER, WORLD } from '../data/tuning';
import { SHEET } from '../data/waterTuning';
import { CLAIM_MIRRORED } from './claimSky';
import { nearestMirror, sheetMeshes, type WaterSheet } from './waterSheets';
import { worldUniforms } from './worldMaterial';
import { GLASS } from './playerGrowth';

export interface Reflection {
  /** Whether there is sea about to be seen: with no water nearer, the picture is drawn only then. */
  enabled: boolean;
  /** Draws the mirrored scene (before the frame is drawn), if it should be. */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void;
  /** Sizes the mirror to the picture it is drawn for (half of it), so a lower resolution setting costs less and a higher one is not stretched. */
  setSize(width: number, height: number): void;
}

/** Whether any of a ring of points about (x, z) lies under the sea: the ground is `ground`'s. */
export function waterAbout(ground: (x: number, z: number) => number, x: number, z: number): boolean {
  for (const r of [18, 55, 110]) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      if (ground(x + Math.sin(a) * r, z + Math.cos(a) * r) < WORLD.seaLevel - 0.5) return true;
    }
  }
  return false;
}

/** What a mirror's view of the world is drawn to: the water's, and a hall's (render/mirrorView.ts). */
export const mirrorPicture = (width: number, height: number): THREE.WebGLRenderTarget =>
  new THREE.WebGLRenderTarget(width, height, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: true });

export function createReflection(): Reflection {
  const target = mirrorPicture(Math.round(RENDER.width / 2), Math.round(RENDER.height / 2));
  const mirror = new THREE.PerspectiveCamera();
  mirror.layers.enable(GLASS); // (what he has not yet is seen in it: playerGrowth.ts)
  const dir = new THREE.Vector3();
  const u = worldUniforms;
  u.uReflect.value = target.texture;
  let sea: THREE.Object3D | null | undefined;
  const [frustum, clip, box] = [new THREE.Frustum(), new THREE.Matrix4(), new THREE.Box3()];
  const seen = ({ bounds: b, y }: WaterSheet): boolean => frustum.intersectsBox(box.set(box.min.set(b.x0, y - 0.1, b.z0), box.max.set(b.x1, y + 0.1, b.z1)));
  const self: Reflection = {
    enabled: false,
    setSize(width, height) {
      target.setSize(Math.max(1, Math.round(width / 2)), Math.max(1, Math.round(height / 2)));
    },
    render(renderer, scene, camera) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const { x, y, z } = camera.position;
      const level = nearestMirror(x, y, z, SHEET.mirror, seen)?.y ?? (self.enabled && y >= WORLD.seaLevel + 0.4 ? WORLD.seaLevel : null);
      if (level === null) {
        u.uReflectOn.value = 0;
        return;
      }
      sea ??= scene.getObjectByName('sea') ?? null;
      u.uReflectLevel.value = level;
      camera.getWorldDirection(dir);
      mirror.up.set(0, 1, 0);
      mirror.position.set(camera.position.x, 2 * level - camera.position.y, camera.position.z);
      mirror.lookAt(mirror.position.x + dir.x, mirror.position.y - dir.y, mirror.position.z + dir.z);
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      mirror.updateMatrixWorld(true);
      const waters = [...sheetMeshes(), ...(sea ? [sea] : [])].filter((o) => o.visible); // (no water is drawn in it: its own would lie over everything, seen from beneath)
      for (const o of waters) o.visible = false;
      const was = renderer.getRenderTarget();
      u.uClipY.value = level - 0.02;
      CLAIM_MIRRORED.value = 1; // (what hangs in the sky is dithered and marked in the eye's own picture alone)
      renderer.setRenderTarget(target);
      renderer.render(scene, mirror);
      CLAIM_MIRRORED.value = 0;
      u.uClipY.value = -1e9;
      renderer.setRenderTarget(was);
      for (const o of waters) o.visible = true;
      u.uReflectOn.value = 1;
    },
  };
  return self;
}
