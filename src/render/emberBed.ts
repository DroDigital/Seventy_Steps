/**
 * What a fire burns on (2026-12-22): a heap of coals under every open fire and the ember of every torch's head, one instanced batch. Each lump has a heat of its
 * own that breathes; what lies down between them is the brightest, their tops are dark and cracked and go grey with ash toward the edge of the heap. Without it
 * a flame stood on a brazier's dark lumps as a picture stands on a shelf.
 */

import * as THREE from 'three';
import { HDR } from '../data/fxTuning';
import { BODY_FROM, FLAME_RAMP_GLSL, flameRampValues, HUE_ORDER, type FlameHue } from './flameRamp';
import { FLAME_MARK } from './flames';
import { NOISE_GLSL } from './shaders/common';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { worldUniforms } from './worldMaterial';

const VERT = /* glsl */ `
attribute vec4 aBed; // its middle, its radius
attribute vec4 aHeat; // its seed, its hue, how hot, how high it is heaped (shares of its radius)
attribute vec4 aLump; // the lump this belongs to: its own two numbers, how far out it lies (0..1), how high on it this is (0 its foot, 1 its top)
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vP; // where on it (metres, its own frame)
varying vec4 vLump;
varying vec3 vN;
varying float vHeat;
flat varying int vHue;
void main() {
  float a = aHeat.x * 6.2831;
  mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec3 p = vec3(turn * position.xz, position.y).xzy;
  // (the heap's height is its own; a lump keeps its shape)
  vec3 wp = aBed.xyz + vec3(p.x, p.y + (1.0 - aLump.z * aLump.z) * aHeat.w, p.z) * aBed.w;
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  gl_Position = projectionMatrix * mv;
  vP = position * aBed.w;
  vLump = vec4(fract(aLump.xy + aHeat.x * vec2(3.7, 5.3)), aLump.zw);
  vN = vec3(turn * normal.xz, normal.y).xzy;
  vHue = int(aHeat.y + 0.5);
  float fog = clamp((length(mv.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  vHeat = aHeat.z * (1.0 - 0.85 * fog);
}
`;

const FRAG = /* glsl */ `
${NOISE_GLSL}
${FLAME_RAMP_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
uniform float uTime;
varying vec3 vP;
varying vec4 vLump;
varying vec3 vN;
varying float vHeat;
flat varying int vHue;
void main() {
  float inner = 1.0 - smoothstep(0.25, 1.0, vLump.z);
  float breath = vnoise(vec2(vLump.x * 40.0, uTime * (0.4 + 0.6 * vLump.y))); // each lump brightens and dulls in its own time
  float under = 1.0 - smoothstep(0.0, 0.72, vLump.w); // what faces the heart of the fire, down between the lumps
  float crack = 1.0 - smoothstep(0.0, 0.13, abs(vnoise(vP.xz * 34.0 + vLump.x * 50.0) - 0.5)); // and the cracks across them
  float patchy = vnoise(vP.xz * 21.0 + vLump.y * 31.0);
  float heat = under * (0.27 + 0.6 * inner) + (1.0 - under) * (0.1 + 0.42 * inner * patchy * (0.4 + 0.8 * breath)) + crack * (1.0 - under) * (0.1 + 0.2 * inner);
  heat = clamp(heat * (0.7 + 0.45 * breath) * (0.72 + 0.4 * vLump.y), 0.0, 1.0) * vHeat;
  float ash = smoothstep(0.35, 0.95, vLump.w) * smoothstep(0.3, 0.75, vLump.x + 0.3 * patchy) * (1.0 - 0.6 * inner);
  vec3 coal = mix(vec3(0.05, 0.038, 0.035), vec3(0.34, 0.29, 0.26), ash) * (0.45 + 0.6 * max(0.0, vN.y)) * (0.6 + 0.6 * inner);
  float glow = heat * (1.0 - 0.5 * ash);
  vec3 ember = flameRamp(vHue, glow) * mix(1.0, ${(HDR.emit.flame * 0.6).toFixed(2)}, smoothstep(0.55, 1.0, glow));
  // What glows is the fire's own, marked as the flames over it are (render/flames.ts), and has little of the crust's grey in it: graded and matched as a stone is, an ember was maroon (2026-12-23).
  gl_FragColor = glow < ${BODY_FROM.toFixed(2)} ? vec4(keepWhole(vec3(0.0), coal + ember, 0.0), 1.0) : vec4(ember + 0.2 * coal, ${FLAME_MARK.toFixed(1)});
}
`;

export interface EmberBeds {
  readonly mesh: THREE.Mesh;
  begin(): void;
  /** A heap of coals about (x, y, z), its foot, `radius` metres across the middle and `heap` of that high, of `hue`, `gain` hot. */
  put(x: number, y: number, z: number, radius: number, heap: number, seed: number, hue: FlameHue, gain: number): boolean;
  end(): void;
}

/** A heap of lumps in a circle of radius 1, laid as seeds lie in a sunflower and none like another, on a bed that glows between them. Its height is the instance's own. */
function heap(lumps = 34): THREE.BufferGeometry {
  let state = 7;
  const rnd = (): number => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
  const at: number[] = [], normal: number[] = [], lump: number[] = [];
  const [a, b, c, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const face = (tri: readonly THREE.Vector3[], own: readonly [number, number, number], high: (v: THREE.Vector3) => number): void => {
    [a, b, c].forEach((v, i) => v.copy(tri[i]!));
    n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    for (const v of [a, b, c]) {
      at.push(v.x, v.y, v.z);
      normal.push(n.x, n.y, n.z);
      lump.push(...own, high(v));
    }
  };
  for (let k = 0; k < 16; k++) { // the bed beneath
    const rim = (j: number): THREE.Vector3 => new THREE.Vector3(Math.sin((j / 16) * Math.PI * 2) * 0.86, -0.02, Math.cos((j / 16) * Math.PI * 2) * 0.86);
    face([new THREE.Vector3(0, -0.02, 0), rim(k), rim(k + 1)], [0.2, 0.5, 0.45], () => 0);
  }
  for (let k = 0; k < lumps; k++) {
    const r = Math.sqrt((k + 0.4) / lumps) * 0.93;
    const turn = k * 2.39996;
    const size = 0.17 * (0.8 + 0.5 * rnd());
    const g = new THREE.IcosahedronGeometry(1, 0).rotateX(rnd() * 6).rotateY(rnd() * 6).rotateZ(rnd() * 6);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const [sx, sy, sz] = [size * (0.8 + 0.6 * rnd()), size * (0.55 + 0.3 * rnd()), size * (0.8 + 0.5 * rnd())];
    const [x, z] = [Math.sin(turn) * r, Math.cos(turn) * r];
    const own = [rnd(), rnd(), r] as const;
    for (let f = 0; f < p.count; f += 3) face([0, 1, 2].map((i) => new THREE.Vector3(x + p.getX(f + i) * sx, sy * 0.5 + p.getY(f + i) * sy, z + p.getZ(f + i) * sz)), own, (v) => Math.max(0, v.y / (sy * 1.5)));
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('aLump', new THREE.Float32BufferAttribute(lump, 4));
  return geo;
}

export function createEmberBeds(capacity: number): EmberBeds {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(heap() as unknown as THREE.InstancedBufferGeometry);
  const bed = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const heat = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  bed.setUsage(THREE.DynamicDrawUsage);
  heat.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aBed', bed);
  geo.setAttribute('aHeat', heat);
  geo.instanceCount = 0;
  const w = worldUniforms;
  const material = new THREE.ShaderMaterial({
    uniforms: { uFogNear: w.uFogNear, uFogFar: w.uFogFar, uTime: w.uTime, uSpriteTints: w.uSpriteTints, uGradeShare: w.uGradeShare, uFlameRamp: { value: flameRampValues() } },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  let count = 0;
  return {
    mesh,
    begin() {
      count = 0;
    },
    put(x, y, z, radius, heap, seed, hue, gain) {
      if (count >= capacity) return false;
      bed.setXYZW(count, x, y, z, radius);
      heat.setXYZW(count, seed, HUE_ORDER.indexOf(hue), gain, heap);
      count++;
      return true;
    },
    end() {
      geo.instanceCount = count;
      bed.needsUpdate = heat.needsUpdate = true;
    },
  };
}
