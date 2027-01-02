/**
 * Soft additive halos (playtest round 5; shared since round 8): camera-facing discs, brightest at
 * their middle, drawn a little toward the eye so the surface a glow sits on does not cut it, and
 * fading less than the fog does, so lights glow through the dark as lights should, and fading out
 * close to the lens. The world's
 * lamps wear them (worldLights.ts), and so do creatures' eyes (creatureViews.ts). One instanced batch
 * each: fill it with `put` between `begin` and `end` every frame. In the game's own picture they are drawn after the world
 * (2026-12-23: softParticles.ts): each pixel has the share of the glow, a ball of its radius, that is before what stands there.
 */

import * as THREE from 'three';
import { HDR } from '../data/fxTuning';
import { BAYER_GLSL } from './shaders/displace';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { SOFT_GLSL } from './softParticles';
import { worldUniforms } from './worldMaterial';

const HALO_VERT = /* glsl */ `
attribute vec4 aHalo; // centre, radius
attribute vec3 aHaloColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uHaloFog;
uniform float uSoft;
varying vec2 vQ;
varying vec3 vCol;
varying vec2 vBall; // how far from the lens its middle is, and its radius, metres
void main() {
  vec4 mv = viewMatrix * vec4(aHalo.xyz, 1.0);
  float d = length(mv.xyz);
  vBall = vec2(-mv.z, aHalo.w);
  // Drawn so far toward the eye; before all of its ball where the depth behind it is known, and no larger for that.
  float hard = max(0.0, 1.0 - aHalo.w * 0.8 / max(d, 0.001));
  float near01 = uSoft > 0.0 ? max(0.0, 1.0 - aHalo.w / max(d, 0.001)) : hard;
  mv.xyz *= near01;
  mv.xy += position.xy * aHalo.w * 2.0 * near01 / max(hard, 0.001);
  gl_Position = projectionMatrix * mv;
  vQ = position.xy * 2.0;
  float fog = clamp((d - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  // Close to the lens a halo would swell over the whole screen (the camera by an Elder Sign stands
  // in its glow: round 12), so it fades out within a few of its radii.
  float near = smoothstep(aHalo.w * 1.5, aHalo.w * 4.0, d);
  vCol = aHaloColor * (1.0 - fog * uHaloFog) * near;
}
`;

const HALO_FRAG = /* glsl */ `
#include <packing>
varying vec2 vQ;
varying vec3 vCol;
varying vec2 vBall;
${SOFT_GLSL}
#ifdef SIEVED
${BAYER_GLSL}
#endif
#ifdef LIGHT
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
#endif
void main() {
  float r = length(vQ);
  if (r >= 1.0) discard;
  float a = 1.0 - r;
  float glow = pow(a, 2.5) * 0.85 + pow(a, 6.0) * 0.35;
  if (uSoft > 0.0) glow *= clamp((sceneMetres() - vBall.x) / max(vBall.y * sqrt(1.0 - r * r), 0.001) + 1.0, 0.0, 1.0); // all of it before what stands no nearer than the light, none where that is nearer than the ball
#ifdef SIEVED
  // 2026-12-29: a haze of whole pixels, thinning by the picture's own sieve, each of them as bright as the next.
  float peak = max(max(vCol.r, vCol.g), vCol.b);
  if (glow * peak < bayerAt(gl_FragCoord.xy) * SIEVED) discard;
  glow = SIEVED / peak;
#endif
#ifdef LIGHT
  vec3 lit = vCol * glow * ${HDR.emit.halo.toFixed(2)}; // 2026-12-12: a lamp's glow is brighter than what it lights, and keeps its own colour through the realm's grade (shaders/lightKeep.ts)
  gl_FragColor = vec4(keepWhole(vec3(0.0), lit, scenePerson()), 1.0);
#else
  gl_FragColor = vec4(vCol * glow, 1.0);
#endif
}
`;

export interface Halos {
  readonly mesh: THREE.Mesh;
  /** Starts this frame's halos. */
  begin(): void;
  /** A halo at (x, y, z), `radius` metres, of colour `rgb` × `gain`; false once the batch is full. */
  put(x: number, y: number, z: number, radius: number, rgb: ArrayLike<number>, gain: number): boolean;
  /** Shows this frame's halos. */
  end(): void;
}

const batches = new Set<WeakRef<THREE.Mesh>>();
/** Counts another batch among them: what is drawn after the world, by its depth, and has the soft particles' uniforms (the shafts of light: lightShafts.ts). */
export const softBatch = (mesh: THREE.Mesh): void => void batches.add(new WeakRef(mesh));
/** The batches of halos that are seen in `scene`, for the draw that follows the world's (softParticles.ts). */
export function halosIn(scene: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  for (const ref of batches) {
    const mesh = ref.deref();
    if (!mesh) batches.delete(ref);
    if (!mesh || !(mesh.geometry as THREE.InstancedBufferGeometry).instanceCount) continue;
    let [top, seen]: [THREE.Object3D, boolean] = [mesh, mesh.visible];
    while (seen && top.parent) seen = (top = top.parent).visible;
    if (seen && top === scene) out.push(mesh);
  }
  return out;
}

/** `fog`: the share of the fog the halos fade by (1: as much as the world); `light`: these are the glow of lamps, fires and windows, brighter than white at their middle and proof against the realm's grade (worldLights.ts); `sieved`: they are dithered, each pixel of theirs this bright or not there (foeLootViews.ts; 0: smooth). */
export function createHalos(capacity: number, fog: number, light = false, sieved = 0): Halos {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.PlaneGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry);
  const halo = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const tint = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  halo.setUsage(THREE.DynamicDrawUsage);
  tint.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aHalo', halo);
  geo.setAttribute('aHaloColor', tint);
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    defines: { ...(light && { LIGHT: 1 }), ...(sieved > 0 && { SIEVED: sieved.toFixed(3) }) },
    uniforms: { uFogNear: worldUniforms.uFogNear, uFogFar: worldUniforms.uFogFar, uHaloFog: { value: fog }, uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare, uSoftDepth: { value: null }, uSoft: { value: 0 } },
    vertexShader: HALO_VERT,
    fragmentShader: HALO_FRAG,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4; // over the flames (flames.ts): a flame hides what is behind it as it is drawn, and its own glow is not that
  softBatch(mesh);
  let count = 0;
  return {
    mesh,
    begin() {
      count = 0;
    },
    put(x, y, z, radius, rgb, gain) {
      if (count >= capacity) return false;
      halo.setXYZW(count, x, y, z, radius);
      tint.setXYZ(count, rgb[0] * gain, rgb[1] * gain, rgb[2] * gain);
      count++;
      return true;
    },
    end() {
      geo.instanceCount = count;
      halo.needsUpdate = true;
      tint.needsUpdate = true;
    },
  };
}
