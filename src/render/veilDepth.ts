/**
 * How far off a veil stands, told to the mist (2027-01-02). The mist is laid over the finished picture by the depth of what is seen in each pixel
 * (shaders/fog.ts), and what is only partly there has none of its own: a wraith before the open sky was hidden as if it hung as far off as the sky, and cut
 * in two where the land ended. So once the world is drawn, and its depth can be read (render/softParticles.ts), every veil lays a depth between its own and
 * that of what is behind it: so far forward as it is there, measured in mist, and the mist thickens from its heart outward with no line in it.
 * What of a form is wholly there (a slab of the tomb the Voice comes from) is solid: its depth is laid before its colour is, as any body's.
 */

import * as THREE from 'three';
import { VEIL_DEPTH_FRAG, VEIL_WHOLE_FRAG } from './shaders/formRibbon';
import { drawnSoftly } from './softParticles';

type Uniforms = Record<string, THREE.IUniform>;

/** The mist as the post pass has it, for what lays a depth between two others. */
export const mist: Uniforms = {
  uFog: { value: new THREE.Vector4(0, 1, 0, 0) },
  uFogAir: { value: new THREE.Vector4(0, 1, 0, 0) },
  uFogStart: { value: new THREE.Vector2(0, 1) },
};

/** Gives the veils the mist they stand in: the post pass's own, as it is set each frame. */
export function veilsInMist(post: Uniforms): void {
  for (const [name, uniform] of Object.entries(mist)) uniform.value = post[name]!.value;
}

/** A mesh that lays depth alone, over the vertices of what `m` draws. */
export const depthOnly = (geo: THREE.BufferGeometry, m: THREE.ShaderMaterial, fragmentShader: string, own: Partial<THREE.ShaderMaterialParameters>): THREE.Mesh => {
  const material = new THREE.ShaderMaterial({
    vertexShader: m.vertexShader, fragmentShader, vertexColors: m.vertexColors, side: m.side, defines: m.defines, colorWrite: false, depthWrite: true, forceSinglePass: true, ...own,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false; // (the bones place it)
  return mesh;
};

/** The lens's two numbers that make a depth of metres, set as `mesh` is drawn. */
export function lensOf(mesh: THREE.Mesh): THREE.IUniform<THREE.Vector2> {
  const lens = { value: new THREE.Vector2() };
  mesh.onBeforeRender = (_renderer, _scene, camera) => void lens.value.set(camera.projectionMatrix.elements[10]!, camera.projectionMatrix.elements[14]!);
  return lens;
}

/** What lays the depth of the veils in `geo`, which `m` draws: it hangs from their mesh, and is drawn when the world is done. */
export function veilDepth(geo: THREE.BufferGeometry, m: THREE.ShaderMaterial): THREE.Mesh {
  const mesh = depthOnly(geo, m, VEIL_DEPTH_FRAG, { transparent: true, uniforms: { ...m.uniforms, ...mist, uSoftDepth: { value: null }, uSoft: { value: 0 } } });
  (mesh.material as THREE.ShaderMaterial).uniforms.uVeilLens = lensOf(mesh);
  mesh.name = 'veil depth';
  mesh.renderOrder = -1; // (before the particles, which a thick veil hides and a thin one does not)
  return drawnSoftly(mesh);
}

/** What lays the depth of what is wholly there among them, before any of their colour. */
export function wholeDepth(geo: THREE.BufferGeometry, m: THREE.ShaderMaterial): THREE.Mesh {
  const mesh = depthOnly(geo, m, VEIL_WHOLE_FRAG, { uniforms: m.uniforms, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); // (a hair behind, for its own colour to lie on)
  mesh.name = 'whole of a form';
  return mesh;
}
