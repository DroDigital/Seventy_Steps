/**
 * A shadow that squats on a head (render/ails/squatter.ts): one dark shape by distances, its edge eaten by smoke, two pale slits in it that blink. It breathes, turns its head by jerks, and its fingers move on the brow. It has no half-tones: a thing so dark and so lean is read by its outline alone.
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
  vQ = position.xy * vec2(1.0, 1.05) + vec2(0.0, 0.30);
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
  // Lean, for at the size it has on the screen only what one sees the night through tells its limbs apart: a bowed back between two knees as high as its head, as a toad's or a gargoyle's.
  vec2 skull = vec2(0.10 + 0.16 * turn, 0.62);
  float d = joined(limb(q, vec2(0.0, 0.10), vec2(-0.05, 0.42), 0.15, 0.19), limb(q, vec2(-0.05, 0.42), vec2(0.02, 0.56), 0.19, 0.10), 0.06);
  d = joined(d, length((q - skull) * vec2(1.0, 0.80)) - 0.135, 0.03);
  d = joined(d, limb(q, skull + vec2(0.01 * turn, -0.09), skull + vec2(0.05 * turn, -0.24), 0.065, 0.02), 0.03); // a long jaw
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    vec2 horn = skull + vec2(s * 0.20, 0.20 + s * breath); // horns that go out and then up
    d = min(d, min(limb(q, skull + vec2(s * 0.08, 0.07), horn, 0.050, 0.032), limb(q, horn, horn + vec2(s * 0.02, 0.24), 0.032, 0.006)));
    vec2 knee = vec2(s * 0.58, 0.60 + breath), heel = vec2(s * 0.42, -0.06), elbow = vec2(s * 0.36, 0.20), hand = vec2(s * 0.24, -0.10);
    d = min(d, min(limb(q, vec2(s * 0.10, 0.10), knee, 0.085, 0.045), min(limb(q, knee, heel, 0.045, 0.030), limb(q, heel, heel + vec2(s * 0.14, -0.10), 0.030, 0.012))));
    d = min(d, min(limb(q, vec2(s * 0.16, 0.46), elbow, 0.050, 0.032), limb(q, elbow, hand, 0.032, 0.042)));
    for (int f = 0; f < 3; f++) { // and long fingers that come down over the brow, never still
      float k = float(f), tap = 0.045 * sin(t * (2.1 + 0.6 * k) + k * 2.0 + seed * s);
      vec2 joint = hand + vec2(s * (0.07 - 0.09 * k), -0.20 - 0.05 * k + tap);
      d = min(d, min(limb(q, hand, joint, 0.032, 0.024), limb(q, joint, joint + vec2(-s * 0.05, -0.24 - tap), 0.024, 0.008)));
    }
  }
  float smoke = ailNoise(vec3(q.x * 4.5 + seed, q.y * 3.0 - t * 0.9, t * 0.35)) - 0.5;
  float fine = ailNoise(vec3(q.x * 11.0, q.y * 7.0 - t * 1.7, seed)) - 0.5;
  float whole = smoothstep(0.0, 0.75, much);
  d += (smoke * 0.10 + fine * 0.06) * (0.20 + 1.4 * (1.0 - whole)) + 0.14 * (1.0 - whole); // (it comes together out of smoke, and goes into it)
  if (d > 0.0) discard;
  vec3 col = mix(vec3(0.016, 0.013, 0.020), vec3(0.095, 0.105, 0.150), smoothstep(-0.050, -0.020, d)); // darker than any night behind it, with the least of a light about its edge
  vec2 e = q - skull - vec2(0.03 * turn, 0.0);
  float shut = step(0.90, hash12(vec2(beat, 9.0))) * step(into, 0.2);
  float eye = 1.0 - smoothstep(0.034, 0.044, length(vec2(abs(e.x) - 0.060, (e.y - 0.35 * (abs(e.x) - 0.060)) * 1.5)));
  col = mix(col, vec3(0.94, 0.86, 0.56), eye * (1.0 - shut) * smoothstep(0.3, 0.6, much));
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), uMarkCharacters > 0.5 ? 0.75 : 1.0);
}
`;
