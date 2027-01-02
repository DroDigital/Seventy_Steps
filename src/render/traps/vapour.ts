/**
 * The cloud a vent breathes (2026-12-31): it was a heap of flat discs. It is a body now, looked through from where the eye stands to whatever stands behind it: billows that
 * roll out along the floor to the very edge of where the breath is taken and curl over there, thickest under the waist, lit by the lantern and the lamps on the side
 * they fall on. Each vent's has its own way of moving (`FORMS`): the hill's heaves and winds inward, Curwen's dust all but gathers into a man and falls, the fungi's
 * bursts up and rolls over, the bog's creeps, the nitre's goes up from who lies there toward the chimney. Render only.
 */

import * as THREE from 'three';
import type { VapourLook } from '../../data/trapLooksBreath';
import { mistNoise, MIST_NOISE_GLSL } from '../mistNoise';
import { LAMPS_GLSL, LANTERN_GLSL } from '../shaders/common';
import { LIGHT_KEEP_GLSL } from '../shaders/lightKeep';
import { TONE_GLSL } from '../shaders/tone';
import { drawnSoftly, SOFT_GLSL } from '../softParticles';
import { worldUniforms } from '../worldMaterial';

export type VapourForm = 'fissure' | 'jar' | 'fungi' | 'bog' | 'nitre';
const STEPS = 26;

const VERT = /* glsl */ `
uniform vec3 uFoot;
varying vec3 vAt;
varying float vFog;
uniform float uFogNear;
uniform float uFogFar;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vAt = wp.xyz - uFoot;
  gl_Position = projectionMatrix * viewMatrix * wp;
  vFog = clamp((-(viewMatrix * vec4(uFoot, 1.0)).z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

/** A person's shape, from the feet at 0 to the crown at 1.75, metres from its skin (less than 0 inside). */
const FIGURE = /* glsl */ `
float limb(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float person(vec3 p) {
  float d = length((p - vec3(0.0, 1.58, 0.04)) * vec3(1.15, 0.9, 1.0)) - 0.13;
  d = min(d, limb(p, vec3(0.0, 1.36, 0.0), vec3(0.0, 0.92, 0.0), 0.17, 0.13));
  d = min(d, limb(p, vec3(-0.19, 1.37, 0.0), vec3(0.19, 1.37, 0.0), 0.08, 0.08));
  d = min(d, limb(p, vec3(0.1, 0.9, 0.0), vec3(0.15, 0.1, 0.0), 0.11, 0.07));
  d = min(d, limb(p, vec3(-0.1, 0.9, 0.0), vec3(-0.15, 0.1, 0.0), 0.11, 0.07));
  d = min(d, limb(p, vec3(0.24, 1.36, 0.0), vec3(0.42, 1.02, 0.12), 0.065, 0.05));
  d = min(d, limb(p, vec3(0.42, 1.02, 0.12), vec3(0.34, 1.12, 0.42), 0.05, 0.045));
  d = min(d, limb(p, vec3(-0.24, 1.36, 0.0), vec3(-0.44, 1.0, 0.08), 0.065, 0.05));
  d = min(d, limb(p, vec3(-0.44, 1.0, 0.08), vec3(-0.4, 1.22, 0.36), 0.05, 0.045));
  return d;
}
`;

/**
 * What each does of its own: `drift(p, r)`, m/s its billows go at p, `crown(r, k)`, how high it stands there (`k`: the share of the way out), and `over(p, r)`, what there is of it besides,
 * 0..1. `uAge`: seconds since it was breathed; `uStage`: how far it is open, 0..1.
 */
const FORMS: Readonly<Record<VapourForm, string>> = {
  fissure: /* glsl */ `
vec3 drift(vec3 p, float r) { // it winds in on itself, and up
  vec2 out2 = p.xz / max(r, 0.2);
  return vec3(-out2.y, 0.0, out2.x) * (0.9 - 0.18 * r) - vec3(out2.x, 0.0, out2.y) * 0.55 * smoothstep(0.2, 1.2, r) + vec3(0.0, 0.32, 0.0);
}
float crown(float r, float k) {
  float heave = 0.82 + 0.2 * sin(uAge * 3.6 - r * 1.1);
  return uHigh * heave * (0.62 + 0.5 * smoothstep(0.35, 0.85, k) + 0.55 * exp(-r * r * 3.0));
}
float over(vec3 p, float r) { // and one arm of it goes up out of the crack, twisting
  float a = p.y * 2.6 - uAge * 2.2;
  vec2 c = vec2(sin(a), cos(a)) * 0.16 * p.y;
  return smoothstep(0.34, 0.06, length(p.xz - c) + 0.1 * p.y) * smoothstep(uTall, uTall * 0.5, p.y) * 0.7;
}`,
  jar: FIGURE + /* glsl */ `
vec3 drift(vec3 p, float r) {
  return vec3(p.x, 0.0, p.z) / max(r, 0.25) * 0.24 + vec3(0.0, 0.12, 0.0);
}
float crown(float r, float k) {
  return uHigh * (0.75 + 0.35 * smoothstep(0.9, 0.2, k));
}
float over(vec3 p, float r) { // it all but stands up, and sinks where it stood
  float come = smoothstep(0.35, 1.5, uAge) * (1.0 - smoothstep(2.5, 3.1, uAge));
  float fall = smoothstep(2.3, 3.1, uAge);
  if (come <= 0.0) return 0.0;
  vec3 q = p;
  float turn = uSeed + 0.35 * sin(uAge * 1.3);
  q.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q.xz;
  q.y = q.y / (1.0 - 0.72 * fall);
  q.x += 0.05 * sin(q.y * 5.0 + uAge * 6.0) * (1.4 - come);
  float melts = 0.13 + 0.3 * (1.0 - come) + 0.25 * fall;
  float n = fogNoise(vec3(q.x * 7.0, q.y * 5.0 - uAge * (0.8 - 5.0 * fall), q.z * 7.0));
  return smoothstep(melts, -0.05, person(q) + (n - 0.45) * (0.16 + 0.3 * (1.0 - come))) * come * 1.9;
}`,
  fungi: /* glsl */ `
vec3 drift(vec3 p, float r) { // up in the middle, out over the top, and under again at the rim
  float up = smoothstep(1.3, 0.1, r);
  return vec3(p.x, 0.0, p.z) / max(r, 0.25) * (0.75 * smoothstep(0.1, 0.7, p.y) + 0.1) + vec3(0.0, 0.9 * up - 0.45 * smoothstep(1.4, 2.4, r), 0.0);
}
float crown(float r, float k) {
  float early = exp(-uAge * 1.6);
  return uHigh * (0.62 + 0.42 * smoothstep(0.35, 0.8, k) * (0.6 + early) + 0.75 * exp(-r * r * 1.7) * (0.35 + early));
}
float over(vec3 p, float r) { // the plumes as the skins burst
  float puff = exp(-uAge * 1.9);
  float h = min(uTall, uAge * 6.5);
  float wide = 0.09 + 0.3 * smoothstep(0.0, uTall, p.y);
  float a = 0.0;
  for (int i = 0; i < 4; i++) {
    float t = float(i) * 1.9 + uSeed;
    vec2 foot = vec2(sin(t), cos(t)) * (0.12 + 0.12 * float(i));
    a = max(a, smoothstep(wide, wide * 0.4, length(p.xz - foot * (1.0 + 0.9 * p.y))) * smoothstep(h, h * 0.7, p.y + 0.18 * float(i)));
  }
  return a * puff * 1.7;
}`,
  bog: /* glsl */ `
vec3 drift(vec3 p, float r) { // it creeps out, slow and low, and hangs
  return vec3(p.x, 0.0, p.z) / max(r, 0.25) * 0.3 + vec3(0.12, 0.05, -0.08);
}
float crown(float r, float k) {
  float a = atan(p2.y, p2.x);
  return uHigh * (0.7 + 0.3 * sin(a * 3.0 + uAge * 0.7 + uSeed) * k + 0.35 * exp(-r * r));
}
float over(vec3 p, float r) { // and strands of it stand up off it here and there
  float n = fogNoise(vec3(p.x * 1.7 + uSeed, p.y * 0.5 - uAge * 0.35, p.z * 1.7));
  return smoothstep(0.66, 0.88, n) * smoothstep(uTall, 0.3, p.y) * smoothstep(uR, uR * 0.6, r) * 0.6;
}`,
  nitre: /* glsl */ `
vec3 drift(vec3 p, float r) { // along the floor out of it, and then up over whoever lies there
  float up = smoothstep(1.0, 0.0, r);
  return vec3(p.x, 0.0, p.z) / max(r, 0.25) * 0.28 * (1.0 - up) + vec3(0.0, 0.75 * up + 0.05, 0.0);
}
float crown(float r, float k) {
  return uHigh * (0.8 + 0.25 * smoothstep(0.4, 0.9, k));
}
float blob(vec3 p, vec3 c, vec3 r) { return 1.0 - length((p - c) / r); }
float over(vec3 p, float r) { // a bent back, a head sunk between its shoulders, knees drawn up: and the draught takes it, up toward the flue
  float rise = 0.34 * uAge;
  vec3 q = p;
  q.xz = mat2(cos(uSeed), sin(uSeed), -sin(uSeed), cos(uSeed)) * q.xz;
  float sway = 0.14 * sin(p.y * 2.4 - uAge * 1.9);
  q.x += sway * p.y * 0.6;
  q.y -= rise * 0.35;
  float s = blob(q, vec3(0.0, 0.72, 0.0), vec3(0.42, 0.52, 0.36));
  s = max(s, blob(q, vec3(0.2, 1.24, 0.1), vec3(0.19, 0.22, 0.19)));
  s = max(s, blob(q, vec3(0.38, 0.55, 0.05), vec3(0.3, 0.26, 0.3)));
  s = max(s, blob(q, vec3(0.3, 0.98, 0.12), vec3(0.32, 0.13, 0.2)));
  float shape = smoothstep(-0.28, 0.3, s) * smoothstep(0.15, 0.9, uAge);
  float stem = smoothstep(0.34, 0.05, length(p.xz - vec2(sway, 0.1 * sin(p.y * 1.7 + uAge)) * p.y * 0.5) - 0.03 * p.y) * smoothstep(0.4, 1.4, p.y) * smoothstep(uTall, uTall * 0.55, p.y) * min(1.0, uAge);
  return max(shape * 1.35, stem * 0.55);
}`,
};

const FRAG = (form: VapourForm): string => /* glsl */ `
#include <packing>
precision highp sampler3D;
uniform vec3 uCamPos;
uniform vec3 uFoot;
uniform vec3 uAmbient;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uR; // metres it is felt within
uniform float uHigh;
uniform float uTall;
uniform float uThick;
uniform float uSize;
uniform float uRagged;
uniform float uCrisp;
uniform float uAge;
uniform float uStage;
uniform float uShare; // of it that is there: it thins as it goes
uniform float uSink; // metres it has sunk
uniform float uSeed;
uniform float uGlitter;
uniform vec3 uEdge;
uniform vec3 uHeart;
uniform vec3 uGlow;
uniform vec4 uWisp; // a light in it: where, and how strong
uniform vec3 uWispColor;
varying vec3 vAt;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${SOFT_GLSL}
${MIST_NOISE_GLSL}
vec2 p2; // where it is asked about, on the floor
${FORMS[form]}

float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}
const float TURN = 1.7; // seconds a picture of the billows is carried along before it is begun again under the other
float billow(vec3 p) { return 1.0 - abs(2.0 * fogNoise(p) - 1.0); }

// How much of it there is at p (metres from its foot): \`fine\` with the small billows, else the large alone.
float dense(vec3 p, bool fine) {
  p.y += uSink;
  float r = length(p.xz);
  p2 = p.xz;
  float front = uR * uStage;
  float k = r / max(front, 0.05);
  float own = over(p, r);
  float top = crown(r, k) * smoothstep(1.06, 0.82, k) * min(1.0, uStage * 1.6);
  float lies = min((front - r) * 1.4, (top - p.y) * 1.7); // metres in from its skin
  if (lies < -uRagged && own <= 0.0) return 0.0;
  vec3 v = drift(p, r);
  float a = fract(uAge / TURN), b = fract(a + 0.5);
  vec3 q = p / uSize + uSeed;
  float n = mix(billow(q - v * (a - 0.5) * TURN / uSize), billow(q - v * (b - 0.5) * TURN / uSize + 11.3), abs(1.0 - 2.0 * a));
  if (fine) n = n * 0.68 + 0.32 * billow(q * 2.6 - v * uAge * 0.8 / uSize);
  float body = clamp((lies + (n - 0.62) * uRagged) * uCrisp, 0.0, 1.0);
  float thin = mix(1.0, 0.3, smoothstep(0.55, 1.25, p.y)); // (thickest under the waist: who stands in it is to see over it)
  return max(body * thin, own * clamp(0.15 + n * 1.15, 0.0, 1.0));
}

void main() {
  if (uSoft <= 0.0) discard; // (a mirror's picture has no depth to end it at)
  vec3 eye = uCamPos - uFoot;
  vec3 way = normalize(vAt - eye);
  vec3 fore = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float stop = sceneMetres() / max(dot(way, fore), 0.05);
  // the upright round it lies in
  float R = uR + 0.45;
  float a = dot(way.xz, way.xz), b = dot(eye.xz, way.xz), c = dot(eye.xz, eye.xz) - R * R;
  float disc = b * b - a * c;
  if (disc <= 0.0) discard;
  disc = sqrt(disc);
  float t0 = max((-b - disc) / a, 0.12), t1 = min((-b + disc) / a, stop);
  float y0 = (-0.02 - eye.y) / way.y, y1 = (uTall + 0.15 - eye.y) / way.y;
  t0 = max(t0, min(y0, y1));
  t1 = min(t1, max(y0, y1));
  if (t1 <= t0) discard;
  float dt = (t1 - t0) / ${STEPS}.0;
  float t = t0 + dt * bayer4(gl_FragCoord.xy);
  vec3 lamp = uLanternPos - uFoot;
  vec3 cold = vec3(0.0), warm = vec3(0.0), seen = vec3(0.0);
  float left = 1.0, sum = 0.0, thickSum = 0.0;
  vec3 at = vec3(0.0);
  for (int i = 0; i < ${STEPS}; i++) {
    vec3 p = eye + way * t;
    float d = dense(p, true) * uShare;
    if (d > 0.004) {
      d *= smoothstep(0.35, 1.7, t); // (right before the lens there is none)
      vec3 to = lamp - p;
      float far = length(to);
      vec3 toward = normalize(to / max(far, 0.01) + vec3(0.0, 0.55, 0.0));
      float open = clamp(0.62 + 1.15 * (d - dense(p + toward * uSize * 0.42, false) * uShare), 0.12, 1.5); // the side of a billow that looks into the light, and the hollow behind it
      vec3 tint = mix(uEdge, uHeart, smoothstep(0.1, 0.85, d));
      float hides = left * (1.0 - exp(-d * uThick * dt));
      cold += hides * tint * uAmbient * 1.5 * (0.55 + 0.6 * open) + hides * uGlow * (0.4 + 0.9 * d);
      vec3 light = uLanternColor * lanternFalloff(far) * open;
      if (uGlitter > 0.0) { // grains of it that catch the light, and lose it
        vec3 g = floor(p * 26.0 + vec3(0.0, -uAge * 3.0, 0.0));
        float h = fract(sin(dot(g, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        light *= 1.0 + uGlitter * step(0.955, h) * step(0.55, fract(h * 91.7 + uAge * 1.9));
      }
      warm += hides * tint * light;
      vec3 w = p - uWisp.xyz;
      warm += hides * uWispColor * uWisp.w / (1.0 + 26.0 * dot(w, w));
      at += p * hides;
      sum += hides;
      left -= hides;
      if (left < 0.04) break;
    }
    t += dt;
  }
  if (sum < 0.01) discard;
  at = at / sum + uFoot;
  vec3 tint = mix(uEdge, uHeart, 0.4);
  warm += lampLight(at, vec3(0.0, 1.0, 0.0), 0.25) * tint * sum;
  vec3 col = keepWhole(cold / sum, warm / sum, 0.0);
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), min(sum, 0.93));
}
`;

export interface Vapour {
  mesh: THREE.Mesh;
  /** `age` seconds since it was breathed, `gone` 0..1 of the way to nothing (it is not drawn at 1). */
  set(age: number, gone: number): void;
  /** A light in it, from its foot, and how strong. */
  wisp(x: number, y: number, z: number, power: number): void;
  drop(): void;
}

export interface VapourPlace { foot: { x: number; y: number; z: number }; radius: number; seed: number; glitter?: number; wisp?: readonly [number, number, number] }

/** A vent's cloud, its middle on the floor at `foot`; its mesh is stood at the vent's root. */
export function makeVapour(form: VapourForm, L: VapourLook, { foot, radius, seed, glitter = 0, wisp = [0, 0, 0] }: VapourPlace): Vapour {
  const own = {
    uFoot: { value: new THREE.Vector3(foot.x, foot.y, foot.z) }, uR: { value: radius }, uHigh: { value: L.high }, uTall: { value: L.tall }, uThick: { value: L.thick }, uSize: { value: L.size }, uRagged: { value: L.ragged },
    uCrisp: { value: L.crisp }, uAge: { value: 0 }, uStage: { value: 0 }, uShare: { value: 0 }, uSink: { value: 0 }, uSeed: { value: (seed % 628) / 100 }, uGlitter: { value: glitter },
    uEdge: { value: new THREE.Vector3(...L.edge) }, uHeart: { value: new THREE.Vector3(...L.heart) }, uGlow: { value: new THREE.Vector3(...L.glow) }, uWisp: { value: new THREE.Vector4(0, 0, 0, 0) }, uWispColor: { value: new THREE.Vector3(...wisp) },
    uSoftDepth: { value: null as THREE.Texture | null }, uSoft: { value: 0 }, tMist: { value: mistNoise() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, ...own }, vertexShader: VERT, fragmentShader: FRAG(form), side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // (the picture's alpha says what each pixel is: render/blend.ts)
  });
  const wide = (radius + 0.45) * 2;
  const mesh = drawnSoftly(new THREE.Mesh(new THREE.BoxGeometry(wide, L.tall + 0.2, wide).translate(0, (L.tall + 0.2) / 2 - 0.03, 0), material));
  mesh.visible = false;
  return {
    mesh,
    set(age, gone) {
      mesh.visible = age > 0 && gone < 1;
      own.uAge.value = age;
      own.uStage.value = 1 - Math.exp((-3.4 * age) / L.opens);
      own.uShare.value = (1 - gone) ** 1.5 * Math.min(1, age / 0.08);
      own.uSink.value = gone * L.high * 0.45;
    },
    wisp: (x, y, z, power) => void own.uWisp.value.set(x, y, z, power),
    drop: () => material.dispose(),
  };
}
