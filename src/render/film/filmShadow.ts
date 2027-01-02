/**
 * The shadows of whoever is in a film (2026-12-25, asked for: "improve the lighting, shadows"): in the world a figure's shadow is a few blocks hung on its joints, which a room's
 * lamp a metre off shows for what they are. Here it is the body itself, bent on its bones as it is drawn, in every map (filmMaps.ts), which draw it by
 * this material and not by their own. Its far side is what casts, so that nobody's near side is speckled by their own shadow. Render only.
 */

import * as THREE from 'three';
import type { FigureSkin } from '../figureSkin';
import { CLOTH_VERT } from '../shaders/cloth';
import { SKIN_BLEND, SKIN_PARTS } from '../shaders/skin';
import { FROM_UNDER, underMaterial } from './filmGround';
import { casts } from './setKit';

const VERT = /* glsl */ `
uniform highp sampler2D uBones;
uniform vec4 uJoint[${SKIN_PARTS.most}];
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
varying float vHigh;
${SKIN_BLEND}
${CLOTH_VERT}
void main() {
  vec3 at, turned;
  skinBlend(position, normal, 0, aSkinIndex, aSkinWeight, 1.0, at, turned);
  if (aCloth.w < 1.0) { // (a form with no cloth has none of this, and it reads as 1)
    vec3 laid;
    clothPlace(laid, turned);
    at = mix(laid, at, aCloth.w);
  }
  vec4 there = modelMatrix * vec4(at, 1.0);
  vHigh = there.y;
  gl_Position = projectionMatrix * viewMatrix * there;
}
`;

/** A skin's shadow: drawn by the light's cameras alone. */
export function castsAsItIs(skin: FigureSkin): THREE.Object3D {
  const { mesh } = skin;
  const own = (mesh.material as THREE.ShaderMaterial).uniforms;
  const material = new THREE.ShaderMaterial({
    uniforms: { uBones: own.uBones, uJoint: own.uJoint ?? { value: Array.from({ length: SKIN_PARTS.most }, () => new THREE.Vector4()) }, uCloth: own.uCloth ?? { value: null } },
    vertexShader: VERT,
    fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
    side: THREE.BackSide,
    colorWrite: false,
  });
  if ('CLOTH_FACES' in ((mesh.material as THREE.ShaderMaterial).defines ?? {})) material.defines = { CLOTH_FACES: '' };
  return castBy(mesh, VERT, material, (...with_) => mesh.onBeforeRender(...with_)); // (the maps are drawn before the picture: the joints are laid for them)
}

const CLOTH = /* glsl */ `
varying float vHigh;
${CLOTH_VERT}
void main() {
  vec3 at, way;
  clothPlace(at, way);
  vec4 there = modelMatrix * vec4(at, 1.0);
  vHigh = there.y;
  gl_Position = projectionMatrix * viewMatrix * there;
}
`;

/** The shadow of a piece of cloth that is laid by its net (filmCloth.ts), both its sides: it is thin. */
export function castsAsItLies(mesh: THREE.Mesh, uCloth: THREE.IUniform): THREE.Object3D {
  const material = new THREE.ShaderMaterial({ uniforms: { uCloth }, vertexShader: CLOTH, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide, colorWrite: false });
  if ('CLOTH_FACES' in ((mesh.material as THREE.ShaderMaterial).defines ?? {})) material.defines = { CLOTH_FACES: '' };
  return castBy(mesh, CLOTH, material);
}

/** What casts for each of them. */
const CASTS = new WeakMap<THREE.Mesh, readonly THREE.Mesh[]>();

/** Gives somebody's skin another form, and their shadow the same: of a sleeper there is nothing under the blanket, and what was left there threw a leaf of dark on the sheet. */
export function reshape(mesh: THREE.Mesh, form: THREE.BufferGeometry): void {
  mesh.geometry = form;
  for (const cast of CASTS.get(mesh) ?? []) cast.geometry = form;
}

/** What casts for `mesh`, by a vertex stage of its own, in the maps and to what looks up from under the floor (filmGround.ts). */
function castBy(mesh: THREE.Mesh, vertex: string, material: THREE.ShaderMaterial, before?: THREE.Object3D['onBeforeRender']): THREE.Object3D {
  material.allowOverride = false; // (the maps' own material knows of no bones)
  const cast = casts(new THREE.Mesh(mesh.geometry, material));
  cast.layers.disable(0);
  const under = new THREE.Mesh(mesh.geometry, underMaterial(vertex, material.uniforms));
  (under.material as THREE.ShaderMaterial).defines = { ...material.defines };
  (under.material as THREE.ShaderMaterial).allowOverride = false;
  under.layers.set(FROM_UNDER);
  for (const o of [cast, under]) {
    o.frustumCulled = false;
    if (before) o.onBeforeRender = before;
  }
  mesh.parent!.add(cast, under);
  CASTS.set(mesh, [cast, under]);
  return cast;
}
