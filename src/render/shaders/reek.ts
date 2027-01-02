/**
 * A thread of smoke on a card (render/ails/reek.ts): two strands that wind about each other with a veil between them, straight where they leave the coals and the looser the higher, carried up at the pace of warm air and aside by the wind. It is lit by the
 * night and by his lantern, reddened at its foot by what it comes from, and sieved as the game's other smoke is.
 */

import { AIL_NOISE } from './ailLayers';
import { LANTERN_GLSL } from './common';

export const REEK_VERT = /* glsl */ `
attribute vec4 aAt; // where it comes from, and how high it stands (metres)
attribute vec4 aHow; // how much of it there is, its seed
uniform float uFogNear;
uniform float uFogFar;
uniform float uWind;
uniform vec2 uWindDir;
uniform float uClipY;
uniform vec4 uGone;
varying vec2 vQ;
varying vec3 vHow;
varying vec3 vWorld;
varying float vFog;
void main() {
  vec3 to = cameraPosition - aAt.xyz;
  vec3 level = normalize(vec3(to.x, 0.0, to.z) + 1e-5), right = vec3(level.z, 0.0, -level.x);
  float high = aAt.w * (0.55 + 0.45 * aHow.x);
  vQ = vec2(position.x, position.y * 0.5 + 0.5); // (-1..1 across, 0..1 up)
  vHow = vec3(aHow.xy, dot(vec3(uWindDir.x, 0.0, uWindDir.y), right) * uWind);
  vWorld = aAt.xyz + right * position.x * aAt.w * 0.30 + vec3(0.0, vQ.y * high, 0.0);
  vec4 vp = viewMatrix * vec4(vWorld, 1.0);
  vFog = clamp((length(vp.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = aAt.y < uClipY || dot(aAt.xyz, uGone.xyz) > uGone.w ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vp;
}
`;

export const REEK_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform float uMoonRound;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uCharacterLight;
varying vec2 vQ;
varying vec3 vHow;
varying vec3 vWorld;
varying float vFog;
${LANTERN_GLSL}
${AIL_NOISE}
float strand(float off, float thick) { off /= thick; return exp(-off * off); }
void main() {
  float much = vHow.x, seed = vHow.y * 31.0, v = vQ.y;
  float rises = v * 3.1 - uTime * 0.62; // (what goes by at one height has gone by lower down before)
  float loose = smoothstep(0.10, 0.62, v);
  float mid = loose * (0.20 * sin(rises * 2.3 + seed) + 0.13 * sin(rises * 4.9 + seed * 1.7)) + (vnoise(vec2(rises * 2.1, seed)) - 0.5) * 0.5 * loose * v;
  mid += clamp(vHow.z * 0.35, -0.5, 0.5) * v * v;
  float apart = (0.015 + 0.24 * loose * v) * sin(rises * 5.3 + seed * 2.3);
  float thick = 0.030 + 0.075 * v;
  float off = vQ.x - mid;
  float a = max(strand(off - apart, thick), strand(off + apart, thick * 0.8) * 0.85);
  float veil = (1.0 - smoothstep(0.0, abs(apart) + thick, abs(off))) * (0.25 + 0.6 * vnoise(vec2(off * 13.0 + seed, rises * 3.4)));
  a = max(a, veil);
  a *= mix(1.0, smoothstep(0.18, 0.62, vnoise(vec2(vQ.x * 5.0 + seed, rises * 4.2))), smoothstep(0.25, 0.9, v)); // (and it comes apart)
  a *= smoothstep(0.0, 0.03, v) * pow(1.0 - v, 0.8) * (1.0 - smoothstep(0.80, 1.0, abs(vQ.x))) * min(1.0, much * 1.6) * 0.95;
  if (a < bayer4(gl_FragCoord.xy)) discard;
  vec3 light = uAmbient + uLightColor * (0.35 + 0.35 * uMoonRound) + uLanternColor * lanternFalloff(length(uLanternPos - vWorld)) * 0.8 * uCharacterLight;
  light /= 1.0 + 0.3 * max(light.r, max(light.g, light.b));
  vec3 col = vec3(0.80, 0.79, 0.80) * (0.36 + 0.64 * light) + vec3(0.50, 0.17, 0.04) * pow(1.0 - v, 9.0) * much;
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), 1.0);
}
`;
