/**
 * The shadows of whoever is in a film (2026-12-25, asked for: "improve the lighting, shadows"): in the world a figure's shadow is a few blocks hung on its joints, which a room's
 * lamp a metre off shows for what they are. Here it is the body itself, bent on its bones as it is drawn, in every map (render/lampShadows.ts, moonShadow.ts), which draw it by
 * this material and not by their own. Its far side is what casts, so that nobody's near side is speckled by their own shadow. Render only.
 */

import * as THREE from 'three';
import type { FigureSkin } from '../figureSkin';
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
void main() {
  vec3 at, turned;
  skinBlend(position, normal, 0, aSkinIndex, aSkinWeight, 1.0, at, turned);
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
    uniforms: { uBones: own.uBones, uJoint: own.uJoint ?? { value: Array.from({ length: SKIN_PARTS.most }, () => new THREE.Vector4()) } },
    vertexShader: VERT,
    fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
    side: THREE.BackSide,
    colorWrite: false,
  });
  material.allowOverride = false; // (the maps' own material knows of no bones)
  const cast = casts(new THREE.Mesh(mesh.geometry, material));
  cast.layers.disable(0);
  cast.frustumCulled = false;
  cast.onBeforeRender = (...with_) => mesh.onBeforeRender(...with_); // (the maps are drawn before the picture: the joints are laid for them)
  const under = new THREE.Mesh(mesh.geometry, underMaterial(VERT, material.uniforms)); // (and by what is seen of it from under the floor: filmGround.ts)
  (under.material as THREE.ShaderMaterial).allowOverride = false;
  under.layers.set(FROM_UNDER);
  under.frustumCulled = false;
  under.onBeforeRender = cast.onBeforeRender;
  mesh.parent!.add(cast, under);
  return cast;
}
