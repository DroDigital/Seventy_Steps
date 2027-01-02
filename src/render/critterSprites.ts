/**
 * The small lives as they were first drawn (playtest round 18): one instanced billboard batch over their own little atlas, with the creatures' sprite
 * shader (lit by the moon, the lantern and the lamps, fogged, dithered). Since 2026-12-31 only those are drawn so that have no body of their own to be
 * seen in (render/models/lifeBodies.ts): all of them with `?models=off`. Render only.
 */

import * as THREE from 'three';
import { gait, type Life } from './critterLife';
import { SPRITE_FRAG, SPRITE_VERT } from './shaders/sprite';
import { critterAtlas, critterCell, CRITTER_CELL } from './sprites/critters';
import { worldUniforms } from './worldMaterial';

const CAPACITY = 220;

export interface CritterSprites {
  begin(camera: THREE.Camera): void;
  draw(l: Life, time: number): void;
  finish(): void;
}

/** `fog`: the share of the world's fog they take. */
export function createCritterSprites(scene: THREE.Scene, fog: { value: number }): CritterSprites {
  const atlas = critterAtlas();
  const tex = new THREE.DataTexture(atlas.data, atlas.width, atlas.height);
  [tex.magFilter, tex.minFilter, tex.generateMipmaps, tex.needsUpdate] = [THREE.NearestFilter, THREE.NearestFilter, false, true];
  const material = new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, uFogAmount: fog, uAtlas: { value: tex }, uReviewed: { value: 0 } }, vertexShader: SPRITE_VERT, fragmentShader: SPRITE_FRAG });
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const attr = (n: number): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * n), n).setUsage(THREE.DynamicDrawUsage);
  const [cells, info] = [attr(4), attr(4)];
  geo.setAttribute('aCell', cells);
  geo.setAttribute('aInfo', info);
  geo.setAttribute('aFx', attr(4)); // none goes or wears (round 83)
  geo.setAttribute('aWound', attr(4));
  geo.setAttribute('aGlint', attr(4));
  geo.setAttribute('aTone', attr(4)); // none is recoloured (zeros: drawn as it is)
  const batch = new THREE.InstancedMesh(geo, material, CAPACITY);
  batch.frustumCulled = false;
  batch.count = 0;
  scene.add(batch);
  const m4 = new THREE.Matrix4();
  const right = new THREE.Vector3();
  let n = 0;
  return {
    begin(camera) {
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      n = 0;
    },
    draw(l, time) {
      if (n >= CAPACITY) return;
      const coats = atlas.coats[l.nest.critter];
      if (!coats) return; // (those that came with a body of their own were never drawn flat)
      const coat = coats[l.nest.seed % coats.length];
      const { moving, fps } = gait(l);
      const frames = moving ? coat.move : coat.rest;
      const [cx, cy] = critterCell(frames[Math.floor((time + l.phase) * fps) % frames.length]);
      cells.setXYZW(n, cx / atlas.width, cy / atlas.height, (cx + CRITTER_CELL) / atlas.width, (cy + CRITTER_CELL) / atlas.height);
      const flip = moving ? l.vx * right.x + l.vz * right.z < 0 : l.look < 0;
      info.setXYZW(n, 0, l.seen, flip ? 1 : 0, 0);
      batch.setMatrixAt(n++, m4.makeScale(l.def.size, l.def.size, 1).setPosition(l.x, l.y, l.z));
    },
    finish() {
      batch.count = n;
      cells.needsUpdate = true;
      info.needsUpdate = true;
      batch.instanceMatrix.needsUpdate = true;
    },
  };
}
