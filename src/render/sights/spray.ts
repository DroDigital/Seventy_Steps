/**
 * Spray far out (2026-12-31; docs/HORIZON.md): white water thrown up past where the world's particles are drawn, among the far bodies and by their depth: soft torn puffs
 * turned to the eye, in the light of the sky behind them. Their owner lays them afresh each frame. Render only.
 */

import * as THREE from 'three';
import { FAR_ORDER } from '../far/curtain';
import { COVERS_SKY } from '../far/farLights';
import { farShared } from '../far/farShared';
import { FAR_PLACE_GLSL } from '../shaders/farPlace';
import { OVER_SKY_GLSL } from '../shaders/overSky';
import { FAR_AIR_GLSL, FAR_AIR_UNIFORMS, FAR_NOISE_GLSL } from '../shaders/skylineFar';

const VERT = /* glsl */ `
attribute vec4 aAt; // where its foot is, and how broad it is
attribute vec3 aLook; // how high, how much of it is there, its seed
varying vec2 vUnit; varying vec2 vLook; varying vec3 vView;
${FAR_PLACE_GLSL}
void main() {
  vUnit = position.xy;
  vLook = aLook.yz;
  vec3 d = aAt.xyz - cameraPosition;
  vec2 across = normalize(vec2(d.z, -d.x) + 1e-5);
  vec4 world = vec4(aAt.xyz + vec3(across.x * position.x * aAt.w, (position.y + 0.42) * aLook.x, across.y * position.x * aAt.w), 1.0);
  world = farPlace(world);
  vView = world.xyz - cameraPosition;
  gl_Position = farClip(world);
}`;

const FRAG = /* glsl */ `
varying vec2 vUnit; varying vec2 vLook; varying vec3 vView;
uniform float uWink; uniform vec3 uLightColor; uniform float uMoonRound;
${FAR_AIR_UNIFORMS}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
${FAR_NOISE_GLSL}
${FAR_AIR_GLSL}
${OVER_SKY_GLSL}
void main() {
  float n = vn2(vUnit * vec2(5.0, 4.0) + vec2(vLook.y * 37.0, -uWink * 1.3)) * 0.6 + vn2(vUnit * vec2(12.0, 9.0) + vec2(vLook.y * 11.0, -uWink * 2.1)) * 0.4;
  // plumes: narrower as they go up, each with its own height, torn at their tops
  float up = vUnit.y + 0.5;
  float jet = 0.45 + 0.55 * vn2(vec2(vUnit.x * 7.0 + vLook.y * 23.0, uWink * 0.9 + vLook.y * 5.0));
  float body = (1.0 - smoothstep(0.55 * jet, jet, up + 0.35 * abs(vUnit.x))) * smoothstep(0.5, 0.18, abs(vUnit.x));
  float a = smoothstep(0.32, 0.72, n * 0.75 + body * 0.62 - 0.16) * body * smoothstep(0.0, 0.05, up) * vLook.x;
  if (a < 0.01) discard;
  vec3 v = normalize(vView);
  vec3 air = airAt(v);
  vec3 col = air * 1.6 + mix(uHorizon, uZenith, 0.4) * 1.6 + uLightColor * uMoonRound * 0.3;
  a *= 1.0 - 0.6 * airShare(length(vView.xz), 4.0);
  gl_FragColor = overSky(vec4(col * a, a));
}`;

export interface FarSpray {
  readonly mesh: THREE.Mesh;
  /** Lays the next puff: its foot, its breadth and height (metres), how much of it is there, and a seed of its own. */
  lay(x: number, y: number, z: number, wide: number, high: number, much: number, seed: number): void;
  /** Shows what has been laid since the last, and clears the slate. */
  show(): void;
}

export function createFarSpray(most: number): FarSpray {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3));
  geo.setIndex([0, 1, 2, 2, 1, 3]);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
  const look = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3);
  geo.setAttribute('aAt', at);
  geo.setAttribute('aLook', look);
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...farShared }, vertexShader: VERT, fragmentShader: FRAG, ...COVERS_SKY, depthTest: true, depthWrite: false, side: THREE.DoubleSide }));
  mesh.renderOrder = FAR_ORDER.light - 1;
  mesh.frustumCulled = false;
  mesh.visible = false;
  let n = 0;
  return {
    mesh,
    lay(x, y, z, wide, high, much, seed) {
      if (n >= most || much <= 0.01) return;
      at.setXYZW(n, x, y, z, wide);
      look.setXYZ(n, high, Math.min(1, much), seed);
      n++;
    },
    show() {
      geo.instanceCount = n;
      mesh.visible = n > 0;
      at.needsUpdate = look.needsUpdate = true;
      n = 0;
    },
  };
}
