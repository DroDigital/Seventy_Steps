/**
 * Smoke that stands in the world as a solid thing does (2026-12-23, for the Alert). The particles write no depth, so the mist, laid over the picture by
 * its depth, covered a puff with all the fog that lies behind it: her smoke and the flash of her gun could not be seen thirty metres off. These billows
 * write theirs: round to the light, warm where her lanterns catch them, and they thin by being eaten away from their edges, not by growing clear.
 * Render only.
 */

import * as THREE from 'three';
import { LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from '../shaders/world';
import type { Rgb } from '../palette';
import { worldUniforms } from '../worldMaterial';

const VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
attribute vec4 aAt; // place, and metres across
attribute vec4 aLife; // age (0 … 1), seed, turn, self-lit
attribute vec3 aTint;
varying vec2 vQ;
varying vec4 vLife;
varying vec3 vTint;
varying vec3 vWorld;
varying vec3 vRight;
varying vec3 vUp;
varying float vFog;
void main() {
  vRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vQ = position.xy * 2.0;
  vLife = aLife;
  vTint = aTint;
  vec3 wp = aAt.xyz + (vRight * position.x + vUp * position.y) * aAt.w;
  vWorld = wp;
  vec4 vp = viewMatrix * vec4(displace(wp), 1.0);
  gl_Position = snap(projectionMatrix * vp);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform vec3 uAmbient;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform vec3 uCamPos;
varying vec2 vQ;
varying vec4 vLife;
varying vec3 vTint;
varying vec3 vWorld;
varying vec3 vRight;
varying vec3 vUp;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
${NOISE_GLSL}
float billow(vec2 p) { return vnoise(p) * 0.6 + vnoise(p * 2.3 + 5.1) * 0.28 + vnoise(p * 5.1 + 9.7) * 0.12; }
void main() {
  float r = length(vQ);
  if (r > 1.0) discard;
  float c = cos(vLife.z), s = sin(vLife.z);
  vec2 q = mat2(c, s, -s, c) * vQ;
  vec2 at = q * 1.7 + vLife.y * 37.0 + vec2(0.0, -vLife.x * 0.9);
  float n = billow(at);
  float body = (1.0 - r * r) * 0.95 + (n - 0.5) * 1.15;
  float worn = body - mix(0.3, 1.08, vLife.x * vLife.x * 0.55 + vLife.x * 0.45); // eaten from its edges as it ages
  worn -= 1.3 * (1.0 - smoothstep(4.0, 11.0, distance(uCamPos, vWorld))); // and before the lens, so that none ever fills the view
  ivec2 b = ivec2(gl_FragCoord.xy) & 1;
  if (worn < 0.07 * float(b.x ^ b.y)) discard; // (a pixel's softness at the rim)
  vec2 g = vec2(billow(at + vec2(0.18, 0.0)) - n, billow(at + vec2(0.0, 0.18)) - n) * mat2(c, s, -s, c) * 2.6;
  vec2 lean = vQ * 0.85 - g;
  vec3 normal = normalize(vRight * lean.x + vUp * lean.y + cross(vRight, vUp) * sqrt(max(0.05, 1.0 - r * r)));
  vec3 light = uAmbient * (0.75 + 0.5 * normal.y) + uLightColor * (0.25 * uMoonRound + 0.75 * max(dot(normal, normalize(uLightDir)), 0.0));
  light += lampLight(vWorld, normal, 0.6) + uLanternColor * lanternFalloff(length(uLanternPos - vWorld)) * 0.6;
  vec3 col = vTint * mix(light, vec3(1.0 + 0.5 * worn), vLife.w) * (0.72 + 0.5 * n);
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount * (1.0 - vLife.w)), 1.0);
}
`;

export interface Billow {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  life: number; // seconds
  size: number; // metres across as it is born...
  grow?: number; // ...times this as it goes
  tint: Rgb;
  drag?: number; // per second
  fall?: number; // m/s² downward
  glow?: number; // how far it is its own light (a flash)
}

export interface Smoke {
  readonly mesh: THREE.InstancedMesh;
  puff(b: Billow): void;
  update(dt: number): void;
  dispose(): void;
}

type Aloft = Required<Billow> & { age: number; seed: number; turn: number; spin: number };

export function createSmoke(most = 220): Smoke {
  const geo = new THREE.PlaneGeometry(1, 1);
  const attribute = (name: string, n: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(most * n), n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [at, life, tint] = [attribute('aAt', 4), attribute('aLife', 4), attribute('aTint', 3)];
  const material = new THREE.ShaderMaterial({ uniforms: { ...worldUniforms }, vertexShader: VERT, fragmentShader: FRAG });
  const mesh = new THREE.InstancedMesh(geo, material, most);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.name = 'smoke';
  const aloft: Aloft[] = [];
  return {
    mesh,
    puff(b) {
      if (aloft.length >= most) aloft.shift();
      aloft.push({ vx: 0, vy: 0, vz: 0, grow: 1, drag: 0, fall: 0, glow: 0, ...b, age: 0, seed: Math.random(), turn: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.7 });
    },
    update(dt) {
      let n = 0;
      for (const p of aloft) {
        p.age += dt;
        if (p.age >= p.life) continue;
        const k = Math.exp(-p.drag * dt);
        p.vx *= k;
        p.vy = p.vy * k - p.fall * dt;
        p.vz *= k;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const t = p.age / p.life;
        at.setXYZW(n, p.x, p.y, p.z, p.size * (1 + (p.grow - 1) * (1 - (1 - t) ** 2)));
        life.setXYZW(n, t, p.seed, p.turn + p.spin * p.age, p.glow);
        tint.setXYZ(n, ...p.tint);
        aloft[n++] = p;
      }
      aloft.length = n;
      mesh.count = n;
      mesh.visible = n > 0;
      for (const a of [at, life, tint]) a.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
