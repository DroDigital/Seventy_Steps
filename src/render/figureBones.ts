/**
 * Where a skinned figure's joints are, for its vertex stage (2026-12-06, Phase 6c, render/figureSkin.ts): a small float texture of the
 * figure's own, laid out as a creature's row is (shaders/skin.ts: sixteen texels of state, unused here, then two texels a joint: its turn,
 * and where it carries the figure's origin), so the creatures' blend of dual quaternions reads it as it is. It is written as the mesh is
 * about to be drawn, which is after every poser of the frame (the pose, its easing, the gait, a blow's rock, a mount's seat, the life of a
 * person) and after the scene has placed every joint: each joint from the figure's root, times its rest pose inverted. The root's own place
 * and size (a person's build) stay in the mesh's model matrix. A figure's texture is its own, freed with its material: figures are built and
 * let go by the views, the galleries and the tools alike, and none has a row to give back.
 */

import * as THREE from 'three';
import type { FigureSkin } from './figureSkin';
import { BONE_FLOATS, writeBone } from './figureSkinMath';
import { SKIN_HEADER } from './shaders/skin';

const HEADER = SKIN_HEADER * 4; // floats before the first joint

const fromWorld = new THREE.Matrix4();
const m = new THREE.Matrix4();

/** The joints' places now into `out` (eight floats a joint, from the first: figureSkinMath.ts). The joints' world matrices must be current. Whether anything changed. */
export function writeBones(skin: FigureSkin, out: Float32Array): boolean {
  fromWorld.copy(skin.root.matrixWorld).invert();
  let changed = false;
  for (let i = 0; i < skin.bones.length; i++) {
    m.multiplyMatrices(fromWorld, skin.bones[i].matrixWorld).multiply(skin.inverseBind[i]);
    if (writeBone(out, i, m.elements)) changed = true;
  }
  return changed;
}

/** The joints of a figure posed as it is, as the vertex stage would read them (for the tests, and for anything that asks where the skin is). */
export function bonesNow(skin: FigureSkin): Float32Array {
  skin.root.updateMatrixWorld(true);
  const out = new Float32Array(skin.bones.length * BONE_FLOATS);
  writeBones(skin, out);
  return out;
}

/** Gives the skin's material its texture of joints and writes it whenever the mesh is drawn. */
export function attachBones(skin: FigureSkin): void {
  const width = SKIN_HEADER + skin.bones.length * 2;
  const data = new Float32Array(width * 4);
  const joints = data.subarray(HEADER);
  for (let i = 0; i < skin.bones.length; i++) [joints[i * BONE_FLOATS + 3], joints[i * BONE_FLOATS + 7]] = [1, 1]; // at rest until first drawn
  const texture = new THREE.DataTexture(data, width, 1, THREE.RGBAFormat, THREE.FloatType);
  texture.magFilter = texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  const material = skin.mesh.material as THREE.ShaderMaterial;
  material.uniforms.uBones.value = texture;
  skin.mesh.onBeforeRender = () => {
    if (writeBones(skin, joints)) texture.needsUpdate = true;
  };
  material.addEventListener('dispose', () => texture.dispose());
}
