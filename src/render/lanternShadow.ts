/**
 * The lantern's shadows (round 34): a pillar, a wall's end, a trunk or a house throws the lantern's light back, and what
 * stands behind it is left in the dark, in a dungeon and under the open night alike. One depth map is drawn each frame from
 * the investigator's chest, in the way the camera looks, of the things about them in their own shapes (render/casterScene.ts; till
 * 2026-12-27 of the plain blocks a body walks into, so a table threw a crate's shadow and began it a hand's breadth from its foot);
 * the world and sprite shaders (shaders/shadow.ts) take what stands behind one of them out of the lantern's share of the light.
 * The lamps' shadows are render/lampShadows.ts's, the moon's render/moonShadow.ts's. Render only.
 */

import * as THREE from 'three';
import { LANTERN_SHADOW } from '../data/fxTuning';
import { LANTERN } from '../data/tuning';
import { LANTERN_CASTER, SOLID } from './casterScene';
import { POOL } from './lanternPool';
import { castSilhouettes } from './silhouetteCasters';
import { worldUniforms } from './worldMaterial';

export interface LanternShadow {
  /** Drawn at all: the open world or a dungeon, with the setting on. */
  enabled: boolean;
  /** Draws the map from `from` (the investigator's feet) in the way `camera` looks (before the world is), and tells the shaders whether to use it. */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, from: { x: number; y: number; z: number }): void;
}

/** What the lantern's map is drawn to. */
export const lanternMap = (size: number, depthTexture = new THREE.DepthTexture(size, size)): THREE.WebGLRenderTarget =>
  new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, depthTexture });

export function createLanternShadow(): LanternShadow {
  const { size, fov, near, reach, height, bias, offset } = LANTERN_SHADOW;
  const far = LANTERN.range + reach;
  const depthTexture = new THREE.DepthTexture(size, size);
  const target = lanternMap(size, depthTexture);
  const lens = new THREE.PerspectiveCamera(fov, 1, near, far);
  lens.layers.set(LANTERN_CASTER);
  const u = worldUniforms;
  u.uLShadowMap.value = depthTexture;
  u.uLShadowNF.value.set(near, far);
  u.uLShadow.value.set(0, 1 / size, bias, offset);
  u.uLShadowView.value = lens.matrixWorldInverse; // the camera keeps these two matrices up to date in place
  u.uLShadowProj.value = lens.projectionMatrix;
  const aim = new THREE.Vector3();
  // Held still while the camera turns (round 35: aimed afresh at every frame's look, the map's texels crawled across every shadow's edge as the mouse moved, and they shimmered): the map's aim steps in whole notches, and only when the look has gone well past the one held, so the edges are the same ones from frame to frame.
  let held: { yaw: number; pitch: number } | null = null;
  const notch = (v: number, step: number): number => Math.round(v / step) * step;
  const shadow: LanternShadow = {
    enabled: false,
    render(renderer, scene, camera, from) {
      u.uLShadow.value.x = shadow.enabled ? Math.min(1, LANTERN_SHADOW.strength * POOL.casts) : 0; // read each frame: the debug panel's slider moves it (2026-12-28: and there is an oil whose light throws none)
      if (!shadow.enabled) return;
      camera.updateMatrixWorld();
      camera.getWorldDirection(aim);
      lens.position.set(from.x, from.y + height, from.z);
      const [yaw, pitch] = [Math.atan2(aim.x, aim.z), Math.asin(Math.max(-1, Math.min(1, aim.y)))];
      const turn = held ? Math.abs(Math.atan2(Math.sin(yaw - held.yaw), Math.cos(yaw - held.yaw))) : Infinity;
      if (!held || turn > LANTERN_SHADOW.hold || Math.abs(pitch - held.pitch) > LANTERN_SHADOW.hold) held = { yaw: notch(yaw, LANTERN_SHADOW.notch), pitch: notch(pitch, LANTERN_SHADOW.notch) };
      const [cp, sp] = [Math.cos(held.pitch), Math.sin(held.pitch)];
      lens.lookAt(lens.position.x + Math.sin(held.yaw) * cp, lens.position.y + sp, lens.position.z + Math.cos(held.yaw) * cp);
      lens.updateMatrixWorld(true);
      u.uLShadowMat.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse); // (round 116: for the mist, shaders/fogLantern.ts)
      const [was, material] = [renderer.getRenderTarget(), scene.overrideMaterial];
      scene.overrideMaterial = SOLID;
      renderer.setRenderTarget(target);
      renderer.render(scene, lens);
      scene.overrideMaterial = material;
      castSilhouettes.draw(renderer, lens, { x: lens.position.x, y: lens.position.y, z: lens.position.z, point: true }); // (round 94: the foes' own shapes, across the lantern)
      renderer.setRenderTarget(was);
    },
  };
  return shadow;
}
