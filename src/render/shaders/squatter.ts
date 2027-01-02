/**
 * A shadow that squats on a head (render/ails/squatter.ts): one dark shape by distances, its edge eaten by smoke, two pale slits in it that blink. It breathes, turns its head by jerks, and its fingers move on the brow. What there is of it is dithered, as every effect is.
 */

import { AIL_NOISE } from './ailLayers';

export const SQUATTER_VERT = /* glsl */ `
attribute vec4 aAt; // the head it sits on, and its own size (metres)
attribute vec4 aHow; // how much of it has come, its seed
uniform float uFogNear;
uniform float uFogFar;
uniform float uClipY;
uniform vec4 uGone;
varying vec2 vQ;
varying vec2 vHow;
varying float vFog;
void main() {
  vec3 to = cameraPosition - aAt.xyz;
  vec3 level = normalize(vec3(to.x, 0.0, to.z) + 1e-5), right = vec3(level.z, 0.0, -level.x);
  float size = aAt.w * (0.35 + 0.65 * aHow.x);
  vQ = position.xy * vec2(1.0, 1.1) + vec2(0.0, 0.42);
  vec3 at = aAt.xyz + right * vQ.x * size * 0.5 + vec3(0.0, vQ.y * size * 0.5, 0.0) + normalize(to) * aAt.w * 0.30; // (before the head: it holds it)
  vHow = aHow.xy;
  vec4 vp = viewMatrix * vec4(at, 1.0);
  vFog = clamp((length(vp.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = at.y < uClipY || dot(at, uGone.xyz) > uGone.w ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vp;
}
`;

export const SQUATTER_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uMarkCharacters;
varying vec2 vQ;
varying vec2 vHow;
varying float vFog;
${AIL_NOISE}
float limb(vec2 p, vec2 a, vec2 b, float ra, float rb) { // from a to b, so thick at either end
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(p - a - ab * t) - mix(ra, rb, t);
}
float joined(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
void main() {
  float much = vHow.x, seed = vHow.y * 37.0, t = uTime;
  vec2 q = vQ;
  float breath = 0.03 * sin(t * 1.6 + seed);
  q.y -= breath * smoothstep(0.1, 1.0, q.y);
  float beat = floor(t * 1.3 + seed), into = fract(t * 1.3 + seed);
  float turn = mix(hash12(vec2(beat - 1.0, 3.0)), hash12(vec2(beat, 3.0)), smoothstep(0.0, 0.12, into)) * 2.0 - 1.0; // (its head goes by jerks)
  vec2 skull = vec2(0.10 + 0.16 * turn, 0.66 + 0.03 * abs(turn));
  float d = joined(length((q - vec2(0.0, 0.38)) / vec2(1.05, 1.0)) - 0.30, limb(q, vec2(-0.04, 0.60), skull, 0.19, 0.15), 0.12); // the hump of its back, its neck drawn in
  d = joined(d, length((q - skull) * vec2(1.0, 0.86)) - 0.155, 0.05);
  d = min(d, limb(q, skull + vec2(-0.10, 0.08), skull + vec2(-0.25, 0.25 + breath), 0.055, 0.004)); // what it has for ears
  d = min(d, limb(q, skull + vec2(0.10, 0.08), skull + vec2(0.23, 0.23 - breath), 0.055, 0.004));
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    vec2 hip = vec2(s * 0.18, 0.18), knee = vec2(s * 0.50, 0.50 + breath), foot = vec2(s * 0.34, 0.02);
    d = joined(d, min(limb(q, hip, knee, 0.11, 0.055), limb(q, knee, foot, 0.055, 0.04)), 0.05); // knees higher than its back, as a toad's or a gargoyle's
    vec2 elbow = vec2(s * 0.44, 0.16), hand = vec2(s * 0.27, -0.10);
    d = min(d, min(limb(q, vec2(s * 0.22, 0.52), elbow, 0.07, 0.04), limb(q, elbow, hand, 0.04, 0.045)));
    for (int f = 0; f < 3; f++) { // and long fingers that come down over the brow, never still
      float k = float(f);
      float tap = 0.05 * sin(t * (2.1 + 0.6 * k) + k * 2.0 + seed * s);
      vec2 joint = hand + vec2(-s * (0.02 + 0.07 * k), -0.13 - 0.03 * k + tap);
      d = min(d, min(limb(q, hand, joint, 0.032, 0.022), limb(q, joint, joint + vec2(-s * 0.05, -0.15 - tap), 0.022, 0.006)));
    }
  }
  float smoke = ailNoise(vec3(q.x * 4.5 + seed, q.y * 3.0 - t * 0.9, t * 0.35)) - 0.5;
  float fine = ailNoise(vec3(q.x * 11.0, q.y * 7.0 - t * 1.7, seed)) - 0.5;
  float loose = smoothstep(0.15, 1.0, q.y); // it smokes upward, and is firm where it holds
  d += (smoke * 0.16 + fine * 0.08) * (0.35 + loose);
  float there = smoothstep(0.03 + 0.10 * loose, -0.05, d) * smoothstep(0.0, 0.9, much);
  if (there < bayer4(gl_FragCoord.xy)) discard;
  vec3 col = vec3(0.016, 0.013, 0.020) + vec3(0.020, 0.022, 0.034) * smoothstep(-0.10, 0.0, d); // darker than any night behind it
  vec2 e = q - skull - vec2(0.03 * turn, -0.01);
  float shut = step(0.90, hash12(vec2(beat, 9.0))) * step(into, 0.2);
  float eye = smoothstep(0.045, 0.028, length(vec2(abs(e.x) - 0.060, (e.y - 0.25 * (abs(e.x) - 0.060)) * 2.2)));
  col = mix(col, vec3(0.86, 0.80, 0.58), eye * (1.0 - shut) * smoothstep(0.5, 0.9, much));
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), uMarkCharacters > 0.5 ? 0.75 : 1.0);
}
`;
