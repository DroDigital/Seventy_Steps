/**
 * The water a hull throws aside: the wake, a ribbon of foam laid along where her stern has been, widening and breaking up as it ages, brightest
 * along its two edges; and the bow wave, two sheets that stand up at her stem and fall away aft along her sides, as high as she is fast. One
 * foam, eaten into by noise in the shader, that takes the realm's fog and light. Render only.
 */

import * as THREE from 'three';
import { BASE, mixRgb } from '../palette';
import { worldUniforms } from '../worldMaterial';

const VERT = /* glsl */ `
attribute float aFade;
attribute vec2 aAt;
varying float vFade;
varying vec2 vAt;
varying vec3 vWorld;
varying float vDepth;
void main() {
  vFade = aFade;
  vAt = aAt;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vec4 v = viewMatrix * w;
  vDepth = -v.z;
  gl_Position = projectionMatrix * v;
}
`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform vec3 uFoam;
uniform float uEdges;
uniform float uStrength;
varying float vFade;
varying vec2 vAt;
varying vec3 vWorld;
varying float vDepth;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  // drawn out along her course, as churned water is: long threads, not patches
  vec2 q = uEdges > 0.5 ? vec2(vAt.x * 1.1 + 0.6 * noise(vWorld.xz * 0.8), vAt.y * 4.6) + vec2(0.0, 0.5 * noise(vWorld.xz * 0.6 + 7.0)) : vAt * vec2(5.0, 2.4) + vec2(uTime * 3.4, 0.0);
  float n = noise(q * vec2(1.4, 1.7) + uTime * 0.1) * 0.5 + noise(q * vec2(3.1, 4.3) - uTime * 0.16) * 0.32 + noise(vWorld.xz * 6.0) * 0.18;
  float across = abs(vAt.y);
  float body = uEdges > 0.5 ? mix(0.5, 1.0, smoothstep(0.45, 0.8, across)) * (1.0 - smoothstep(0.86, 1.0, across)) : 1.0 - smoothstep(0.55, 1.0, vAt.y);
  float a = smoothstep(1.0 - vFade * body, 1.55 - vFade * body * 0.75, n + 0.42) * uStrength * (uEdges > 0.5 ? 0.35 + 0.65 * vFade : 1.0);
  if (a < 0.03) discard;
  float fog = clamp((vDepth - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0) * uFogAmount;
  gl_FragColor = vec4(mix(uFoam * (0.72 + 0.4 * n), uFogColor, fog), a * (1.0 - fog * 0.7));
}
`;

const foam = (edges: boolean): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uFoam: { value: new THREE.Vector3(...mixRgb(BASE.bone, BASE.seaGrey, 0.35)) }, uEdges: { value: edges ? 1 : 0 }, uStrength: { value: 0.85 } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });

const POINTS = 56;
const STEP = 0.7; // metres between the points laid
const LASTS = 7; // seconds

export interface Wake {
  readonly mesh: THREE.Mesh;
  /** Lays the stern's place this frame: `speed` m/s, `y` the water's height. */
  lay(x: number, y: number, z: number, yaw: number, speed: number, time: number): void;
  dispose(): void;
}

/** A ribbon along the last places her stern has been. */
export function createWake(beam: number): Wake {
  const places: { x: number; z: number; sx: number; sz: number; at: number; force: number }[] = [];
  const geo = new THREE.BufferGeometry();
  const ACROSS = 5;
  const n = POINTS * ACROSS;
  const [pos, fade, at] = [new Float32Array(n * 3), new Float32Array(n), new Float32Array(n * 2)];
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aFade', new THREE.BufferAttribute(fade, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAt', new THREE.BufferAttribute(at, 2).setUsage(THREE.DynamicDrawUsage));
  const index: number[] = [];
  for (let i = 0; i < POINTS - 1; i++)
    for (let k = 0; k < ACROSS - 1; k++) {
      const a = i * ACROSS + k;
      index.push(a, a + 1, a + ACROSS, a + 1, a + ACROSS + 1, a + ACROSS);
    }
  geo.setIndex(index);
  const material = foam(true);
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    mesh,
    lay(x, y, z, yaw, speed, time) {
      const [sx, sz] = [Math.cos(yaw), -Math.sin(yaw)];
      const head = { x, z, sx, sz, at: time, force: Math.min(1, Math.abs(speed) / 9) };
      const last = places[1];
      if (!last || Math.hypot(last.x - x, last.z - z) > STEP) places.unshift(head);
      else places[0] = head;
      while (places.length > POINTS || (places.length > 1 && time - places.at(-1)!.at > LASTS)) places.pop();
      const count = places.length;
      for (let i = 0; i < POINTS; i++) {
        const p = places[Math.min(i, count - 1)]!;
        const age = time - p.at;
        const half = beam * (0.55 + 0.34 * Math.sqrt(age * 3.2)) * (0.5 + 0.5 * p.force);
        for (let k = 0; k < ACROSS; k++) {
          const o = i * ACROSS + k;
          const u = (k / (ACROSS - 1)) * 2 - 1;
          pos.set([p.x + p.sx * half * u, y + 0.04, p.z + p.sz * half * u], o * 3);
          fade[o] = i >= count ? 0 : p.force * Math.max(0, 1 - age / LASTS) ** 0.8;
          at.set([age, u], o * 2);
        }
      }
      for (const a of ['position', 'aFade', 'aAt']) geo.getAttribute(a).needsUpdate = true;
      mesh.visible = count > 2;
    },
    dispose() {
      geo.dispose();
      material.dispose();
    },
  };
}

export interface BowWave {
  readonly mesh: THREE.Mesh;
  /** `force` 0 … 1. */
  set(force: number): void;
  dispose(): void;
}

/** Two sheets of water off her stem, falling away aft: `side(z)` half her breadth at the waterline there. */
export function createBowWave(stem: number, aft: number, side: (z: number) => number): BowWave {
  const geo = new THREE.BufferGeometry();
  const [pos, fade, at, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  const [LONG, UP] = [14, 4];
  for (const s of [-1, 1]) {
    const first = pos.length / 3;
    for (let i = 0; i <= LONG; i++) {
      const t = i / LONG;
      const z = stem + (aft - stem) * t;
      const high = 0.95 * Math.sin(Math.min(1, t * 3.4) * Math.PI * 0.5) * (1 - t) ** 1.3 + 0.08;
      for (let k = 0; k <= UP; k++) {
        const u = k / UP;
        const out = 0.04 + t * 1.5 + 0.55 * u * u * (0.4 + t); // it leans out and curls over
        pos.push(s * (side(z) + out), high * Math.sin(u * Math.PI * 0.62), z);
        fade.push((1 - t) ** 0.7);
        at.push(t, u);
        if (i < LONG && k < UP) {
          const o = first + i * (UP + 1) + k;
          index.push(o, o + 1, o + UP + 1, o + 1, o + UP + 2, o + UP + 1);
        }
      }
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1));
  geo.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2));
  geo.setIndex(index);
  const material = foam(false);
  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = 3;
  return {
    mesh,
    set(force) {
      mesh.visible = force > 0.08;
      mesh.scale.set(1, 0.35 + force, 1);
      material.uniforms.uStrength!.value = Math.min(0.95, force * 1.4);
    },
    dispose() {
      geo.dispose();
      material.dispose();
    },
  };
}
