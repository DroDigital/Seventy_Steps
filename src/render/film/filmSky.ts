/**
 * What is seen past a film's windows (2026-12-25): a dome with its own two colours, stars, a moon with its glow and a bank of thin
 * cloud before it. No fog lies on it: the set says what the far air is. Render only.
 */

import * as THREE from 'three';

const VERT = /* glsl */ `
varying vec3 vWay;
void main() {
  vWay = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position = p.xyww;
}
`;

const FRAG = /* glsl */ `
varying vec3 vWay;
uniform float uTime;
uniform vec3 uTop;
uniform vec3 uLow;
uniform vec4 uMoon; // the way to it, and its radius (radians)
uniform vec3 uMoonTone;
uniform float uStars;
uniform float uRound; // stars under it too: it has no ground
uniform float uCloud;
uniform float uVeil; // a slow curtain of light, as over the dream
uniform vec3 uVeilTone;
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y);
  float b = mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y);
  return mix(a, b, f.z);
}
void main() {
  vec3 w = normalize(vWay);
  float up = clamp(w.y * 1.6 + 0.08, 0.0, 1.0);
  vec3 c = mix(uLow, uTop, pow(up, 0.6));
  vec3 cell = floor(w * 150.0);
  float star = hash(cell);
  float spot = length(fract(w * 150.0) - 0.5);
  float lit = step(0.9925, star) * smoothstep(0.42, 0.05, spot) * (0.55 + 0.45 * sin(uTime * (1.0 + 3.0 * hash(cell + 3.0)) + star * 90.0));
  float cloud = smoothstep(0.35, 0.95, noise(vec3(w.xz / max(w.y + 0.25, 0.08) * 1.7 + uTime * 0.012, 0.0)) * 0.62 + noise(vec3(w.xz / max(w.y + 0.25, 0.08) * 4.6 - uTime * 0.02, 4.0)) * 0.4) * uCloud;
  c += vec3(0.85, 0.9, 1.0) * lit * uStars * (1.0 - cloud * (1.0 - uRound)) * max(uRound, smoothstep(-0.02, 0.2, w.y));
  float off = acos(clamp(dot(w, normalize(uMoon.xyz)), -1.0, 1.0));
  if (uMoon.w > 0.0) {
    float disc = smoothstep(uMoon.w, uMoon.w * 0.94, off);
    float sea = 0.72 + 0.4 * noise(w * 60.0 / (uMoon.w * 14.0));
    c = mix(c, uMoonTone * sea, disc * (1.0 - 0.45 * cloud));
    c += uMoonTone * (0.16 * exp(-off / (uMoon.w * 1.5)) + 0.07 * exp(-off / (uMoon.w * 6.0))) * (1.0 - disc);
  }
  c = mix(c, uLow * 1.35 + uMoonTone * 0.12 * exp(-off * 2.2), cloud * 0.6);
  if (uVeil > 0.0) {
    float fold = noise(vec3(w.x * 5.0 + uTime * 0.05, w.y * 0.8, w.z * 5.0 - uTime * 0.03));
    float curtain = smoothstep(0.45, 0.8, fold) * smoothstep(0.02, 0.3, w.y) * smoothstep(0.95, 0.35, w.y);
    c += uVeilTone * curtain * uVeil * (0.6 + 0.4 * noise(vec3(w.x * 40.0, uTime * 0.4, w.z * 40.0)));
  }
  gl_FragColor = vec4(c, 1.0);
}
`;

export interface FilmSky {
  readonly mesh: THREE.Mesh;
  readonly look: {
    uTime: { value: number };
    uTop: { value: THREE.Vector3 };
    uLow: { value: THREE.Vector3 };
    uMoon: { value: THREE.Vector4 };
    uMoonTone: { value: THREE.Vector3 };
    uStars: { value: number };
    uRound: { value: number };
    uCloud: { value: number };
    uVeil: { value: number };
    uVeilTone: { value: THREE.Vector3 };
  };
}

export function filmSky(): FilmSky {
  const look: FilmSky['look'] = {
    uTime: { value: 0 },
    uTop: { value: new THREE.Vector3(0.006, 0.009, 0.026) },
    uLow: { value: new THREE.Vector3(0.03, 0.04, 0.075) },
    uMoon: { value: new THREE.Vector4(-0.3, 0.5, -1, 0) },
    uMoonTone: { value: new THREE.Vector3(1.1, 1.12, 1.05) },
    uStars: { value: 1 },
    uRound: { value: 0 },
    uCloud: { value: 0.5 },
    uVeil: { value: 0 },
    uVeilTone: { value: new THREE.Vector3(0.2, 0.45, 0.35) },
  };
  const material = new THREE.ShaderMaterial({ uniforms: look, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, look };
}
