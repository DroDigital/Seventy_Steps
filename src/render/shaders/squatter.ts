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
  vec2 skull = vec2(0.20 + 0.14 * turn, 0.60);
  float d = joined(length((q - vec2(-0.14, 0.50)) / vec2(1.0, 0.92)) - 0.32, limb(q, vec2(0.0, 0.15), vec2(-0.1, 0.48), 0.23, 0.27), 0.10); // the hump of its back...
  d = joined(d, limb(q, vec2(-0.02, 0.64), skull, 0.15, 0.11), 0.09); // ...its neck stretched out past it, its skull, and a long jaw
  d = joined(d, length((q - skull) * vec2(1.0, 0.82)) - 0.150, 0.04);
  d = joined(d, limb(q, skull + vec2(0.02, -0.10), skull + vec2(0.05, -0.23), 0.07, 0.03), 0.04);
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    vec2 horn = skull + vec2(s * 0.21, 0.27 + s * breath); // horns that curve inward
    d = min(d, min(limb(q, skull + vec2(s * 0.09, 0.08), horn, 0.058, 0.034), limb(q, horn, horn + vec2(-s * 0.10, 0.17), 0.034, 0.008)));
    vec2 knee = vec2(s * 0.66, 0.50 + breath), elbow = vec2(s * 0.50, 0.24), hand = vec2(s * 0.36, -0.06);
    d = min(d, min(limb(q, vec2(s * 0.16, 0.12), knee, 0.10, 0.055), limb(q, knee, vec2(s * 0.40, -0.02), 0.055, 0.035))); // knees as high as its back, as a toad's or a gargoyle's
    d = min(d, min(limb(q, vec2(s * 0.20, 0.50), elbow, 0.07, 0.04), limb(q, elbow, hand, 0.04, 0.05)));
    for (int f = 0; f < 3; f++) { // and long fingers that come down over the brow, never still
      float k = float(f), tap = 0.045 * sin(t * (2.1 + 0.6 * k) + k * 2.0 + seed * s);
      vec2 joint = hand + vec2(s * (0.05 - 0.09 * k), -0.20 - 0.05 * k + tap);
      d = min(d, min(limb(q, hand, joint, 0.038, 0.028), limb(q, joint, joint + vec2(-s * 0.05, -0.22 - tap), 0.028, 0.010)));
    }
  }
  float smoke = ailNoise(vec3(q.x * 4.5 + seed, q.y * 3.0 - t * 0.9, t * 0.35)) - 0.5;
  float fine = ailNoise(vec3(q.x * 11.0, q.y * 7.0 - t * 1.7, seed)) - 0.5;
  float whole = smoothstep(0.0, 0.75, much);
  d += (smoke * 0.10 + fine * 0.06) * (0.30 + 1.6 * (1.0 - whole)); // (it comes together out of smoke, and goes into it)
  float trails = smoothstep(0.75, 1.1, smoke + 0.5 + 0.35 * (1.0 - abs(q.x + 0.1))) * smoothstep(0.55, 0.85, q.y) * (1.0 - smoothstep(0.95, 1.35, q.y)) * step(abs(q.x + 0.12), 0.34); // and what goes up off its back
  float there = max(smoothstep(0.022, -0.022, d + 0.30 * (1.0 - whole)), 0.55 * trails) * smoothstep(0.0, 0.25, much);
  if (there < bayer4(gl_FragCoord.xy)) discard;
  vec3 col = vec3(0.016, 0.013, 0.020) + vec3(0.020, 0.022, 0.034) * smoothstep(-0.10, 0.0, d); // darker than any night behind it
  vec2 e = q - skull - vec2(0.02 * turn, 0.03);
  float shut = step(0.90, hash12(vec2(beat, 9.0))) * step(into, 0.2);
  float eye = 1.0 - smoothstep(0.030, 0.042, length(vec2(abs(e.x) - 0.062, (e.y - 0.35 * (abs(e.x) - 0.062)) * 1.6)));
  col = mix(col, vec3(0.86, 0.80, 0.58), eye * (1.0 - shut) * smoothstep(0.5, 0.9, much));
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), uMarkCharacters > 0.5 ? 0.75 : 1.0);
}
`;
