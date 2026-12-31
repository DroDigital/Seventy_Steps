/**
 * What keeps the rain off (2026-12-31; docs/RAIN.md): one depth map drawn from the way the rain comes, of everything solid that stands about the lens, the
 * leaves over it and the dungeons' roofs (which are seen from within alone, and are laid in here as lids). It is drawn again only as the lens goes on, as the
 * wind turns the rain, and now and then for what moves. Read by shaders/shelter.ts. Render only.
 */

import * as THREE from 'three';
import { RAIN } from '../data/rainTuning';
import { DUNGEON } from '../data/tuning';
import type { DungeonLayout } from '../world/dungeonKit';
import { isRoofed, roofTop } from '../world/openings';
import { DEPTH_ONLY } from './casterScene';
import { castFoliage } from './foliageShadow';
import { moonFrame } from './moonFrame';
import { CASTER } from './moonShadow';
import { rainState } from './rainState';
import { worldUniforms } from './worldMaterial';

const S = RAIN.shelter;
const TO_UNIT = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export interface RainShelter {
  /** Lays the map about `at` where it must be laid anew. `on`: there is rain, or what it has left. */
  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene, at: THREE.Vector3, on: boolean): void;
  /** Asks where the dungeons are, whose roofs keep it off. */
  roofs(all: () => readonly { layout: DungeonLayout }[]): void;
  /** How often it has been drawn (the tests and F3). */
  readonly drawn: number;
}

export function createRainShelter(): RainShelter {
  const depthTexture = new THREE.DepthTexture(S.size, S.size);
  depthTexture.minFilter = depthTexture.magFilter = THREE.NearestFilter;
  const target = new THREE.WebGLRenderTarget(S.size, S.size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, depthTexture });
  const camera = new THREE.OrthographicCamera(-S.range, S.range, S.range, -S.range, 1, S.depth);
  camera.layers.set(CASTER);
  const lids = new THREE.Scene();
  const lid = new THREE.BoxGeometry(1, 0.4, 1);
  const [toRain, was, aim, last] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(Infinity, 0, 0)];
  const u = worldUniforms;
  let dungeons: () => readonly { layout: DungeonLayout }[] = () => [];
  let [frame, drawn] = [0, 0];

  const coverRooms = (at: THREE.Vector3): void => {
    lids.clear();
    for (const { layout } of dungeons()) {
      const { x0, x1, z0, z1 } = layout.rect;
      if (x0 > at.x + S.range || x1 < at.x - S.range || z0 > at.z + S.range || z1 < at.z - S.range) continue;
      for (const r of layout.rooms) {
        if (!isRoofed(layout, r)) continue;
        const mesh = new THREE.Mesh(lid, DEPTH_ONLY);
        mesh.layers.set(CASTER);
        mesh.position.set((r.rect.x0 + r.rect.x1) / 2, roofTop(r) - 0.2, (r.rect.z0 + r.rect.z1) / 2);
        mesh.scale.set(r.rect.x1 - r.rect.x0 + DUNGEON.wall, 1, r.rect.z1 - r.rect.z0 + DUNGEON.wall);
        lids.add(mesh);
      }
    }
    lids.updateMatrixWorld(true);
  };

  return {
    get drawn() {
      return drawn;
    },
    roofs(all) {
      dungeons = all;
    },
    update(renderer, scene, at, on) {
      if (!on) {
        u.uShelter.value.x = 0;
        last.x = Infinity;
        return;
      }
      toRain.set(-rainState.slant.x, 1, -rainState.slant.z).normalize();
      const fresh = last.distanceToSquared(at) > S.step ** 2 || was.dot(toRain) < 0.9995;
      if (!fresh && ++frame % S.every !== 0) return;
      last.copy(at);
      was.copy(toRain);
      const f = moonFrame(toRain, at, (2 * S.range) / S.size, S.depth);
      camera.position.copy(f.position);
      camera.up.copy(f.up);
      camera.lookAt(aim.copy(f.position).sub(toRain));
      camera.updateMatrixWorld(true);
      coverRooms(at);
      const [to, material, clears] = [renderer.getRenderTarget(), scene.overrideMaterial, renderer.autoClear];
      scene.overrideMaterial = DEPTH_ONLY;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      scene.overrideMaterial = material;
      renderer.autoClear = false;
      if (lids.children.length) renderer.render(lids, camera);
      renderer.autoClear = clears;
      castFoliage(renderer, scene, camera);
      renderer.setRenderTarget(to);
      drawn++;
      u.uShelterMap.value = depthTexture;
      u.uShelterMat.value.multiplyMatrices(TO_UNIT, camera.projectionMatrix).multiply(camera.matrixWorldInverse);
      u.uShelter.value.set(1, -toRain.x, -toRain.y, -toRain.z);
    },
  };
}
