/**
 * The small lights the wonders lay on what is about them (2026-12-31): a medusa's on the grass, a lamp-flower's on its leaves, a lantern's of the drowned dead on the snow. The world shader's
 * lamps are few and the lanterns and fires need them, so these are laid over the drawn world: each is a ball, and every pixel in it is asked from the picture's depth where it lies, which way
 * that faces, and how near it is; and what is there is made so much brighter (Dst Colour, One), so that it is the grass that is lit, and not a haze before it. Where all is black there is nothing to
 * be made brighter: a light that is to be seen in the dark of a wood is laid there as it is (`own`: One, One), and has to be a faint one. No shadows. Render only.
 */

import * as THREE from 'three';
import { LIGHT_KEEP_GLSL } from '../shaders/lightKeep';
import { TONE_GLSL } from '../shaders/tone';
import { drawnSoftly, SOFT_GLSL } from '../softParticles';
import { worldUniforms } from '../worldMaterial';

const VERT = /* glsl */ `
attribute vec4 aBall; // where it is, and how far it reaches, metres
attribute vec3 aTint; // its colour, by how strong it is
varying vec3 vEye;
varying vec4 vBall;
varying vec3 vTint;
void main() {
  vec4 mv = viewMatrix * vec4(aBall.xyz + position * aBall.w * 1.12, 1.0);
  vEye = mv.xyz;
  vBall = vec4((viewMatrix * vec4(aBall.xyz, 1.0)).xyz, aBall.w);
  vTint = aTint;
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
#include <packing>
varying vec3 vEye;
varying vec4 vBall;
varying vec3 vTint;
${SOFT_GLSL}
#ifdef OWN
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
#endif
void main() {
  if (uSoft <= 0.0) discard; // (a mirror's picture has no such depth)
  float metres = sceneMetres();
  vec3 p = vEye * (metres / max(-vEye.z, 1e-4));
  vec3 n = cross(dFdx(p), dFdy(p));
  vec3 to = vBall.xyz - p;
  float q = dot(to, to) / (vBall.w * vBall.w);
  if (q >= 1.0 || metres > 900.0) discard;
  float nn = dot(n, n);
  float facing = nn > 1e-12 ? max(0.0, dot(n, to) / sqrt(nn * max(dot(to, to), 1e-6))) : 0.5;
  float fall = (1.0 - q) * (1.0 - q) / (1.0 + 5.0 * q);
  vec3 c = vTint * fall * (0.3 + 0.7 * facing);
#ifdef OWN
  c = keepWhole(vec3(0.0), c, scenePerson());
#endif
  gl_FragColor = vec4(c, 1.0);
}
`;

export interface GlowLights {
  readonly mesh: THREE.Mesh;
  begin(): void;
  /** A light at (x, y, z) that reaches `radius` metres: what stands right by it is made `1 + gain * rgb` times as bright (or, of the lights that are their own, `gain * rgb` brighter). */
  put(x: number, y: number, z: number, radius: number, rgb: ArrayLike<number>, gain: number): boolean;
  end(): void;
}

/** `own`: each is laid as it is, and not by how bright what it falls on is. */
export function createGlowLights(capacity: number, own = false): GlowLights {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.IcosahedronGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry);
  const ball = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const tint = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aBall', ball);
  geo.setAttribute('aTint', tint);
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    defines: own ? { OWN: 1 } : {},
    uniforms: { uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare, uSoftDepth: { value: null }, uSoft: { value: 0 } },
    vertexShader: VERT, fragmentShader: FRAG,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: own ? THREE.OneFactor : THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide,
  });
  const mesh = drawnSoftly(new THREE.Mesh(geo, material));
  mesh.frustumCulled = false;
  mesh.renderOrder = 3; // (what they light is the world: before the halos and whatever shines of itself)
  let count = 0;
  return {
    mesh,
    begin() {
      count = 0;
    },
    put(x, y, z, radius, rgb, gain) {
      if (count >= capacity || gain <= 0.004) return false;
      ball.setXYZW(count, x, y, z, radius);
      tint.setXYZ(count, rgb[0]! * gain, rgb[1]! * gain, rgb[2]! * gain);
      count++;
      return true;
    },
    end() {
      geo.instanceCount = count;
      mesh.visible = count > 0;
      ball.needsUpdate = tint.needsUpdate = true;
    },
  };
}
