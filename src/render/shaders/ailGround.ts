/**
 * What an affliction leaves on the ground (2027-01-02, docs/AFFLICTION_LOOKS.md §4; render/ails/groundMarks.ts lays it): rime that spreads in ferns and melts from its tips, soot with ash in it and a few grains that still glow, bile that seethes, and dries to a
 * yellow rim. Flat marks by texels of one size in the world, lit as the ground is, each fading by the dither. None of it glows at its rim as what does harm does (render/spatPools.ts): this is only left there.
 */

import { GORE_FX } from '../../data/gore';
import { LAMPS_GLSL, LANTERN_GLSL } from './common';
import { AIL_NOISE } from './ailLayers';
import { SHADOW_GLSL } from './shadow';

export const AIL_GROUND_VERT = /* glsl */ `
uniform float uTime;
uniform float uFogNear;
uniform float uFogFar;
uniform float uClipY;
attribute vec4 aMark; // born, seconds it spreads, seconds it lasts, its seed
attribute float aKind; // 0 rime, 1 soot, 2 bile
varying vec2 vQ;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vMark; // how far it has spread, how much of its life is gone, its seed, texels to half its breadth
varying float vKind;
varying float vOld; // seconds
varying float vFog;
void main() {
  vec4 wp = instanceMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(instanceMatrix) * vec3(0.0, 1.0, 0.0));
  vQ = uv * 2.0 - 1.0;
  vOld = uTime - aMark.x;
  float g = clamp(vOld / max(aMark.y, 0.01), 0.0, 1.0), life = clamp(vOld / max(aMark.z, 0.01), 0.0, 1.0);
  vMark = vec4(1.0 - (1.0 - g) * (1.0 - g), life, aMark.w, max(3.0, length(instanceMatrix[0].xyz) * 0.5 / ${GORE_FX.grain}));
  vKind = aKind;
  vec4 vp = viewMatrix * wp;
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = life < 1.0 && wp.y > uClipY ? projectionMatrix * vp : vec4(0.0, 0.0, 2.0, 1.0);
}
`;

export const AIL_GROUND_FRAG = /* glsl */ `
#define SOFT_STILL
uniform float uTime;
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform vec3 uLightDir;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uMarkCharacters;
uniform float uCharacterLight;
varying vec2 vQ;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vMark;
varying float vKind;
varying float vOld;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
${SHADOW_GLSL}
${AIL_NOISE}
// How thick the rime lies at q: ferns from the middle out, each a stem with its barbs, and a crust where they begin.
float fernAt(vec2 q, float spread, float seed) {
  float r = length(q), thick = 0.0;
  for (int i = 0; i < 9; i++) {
    float k = float(i) + seed * 41.0;
    float a = (float(i) + 0.7 * hash12(vec2(k, 1.0))) * 0.698, far = (0.55 + 0.45 * hash12(vec2(k, 2.0))) * spread;
    vec2 way = vec2(cos(a), sin(a));
    float u = dot(q, way), v = dot(q, vec2(-way.y, way.x));
    v += 0.10 * sin(u * 5.0 + k) * u; // (none of them straight)
    float along = clamp(u / max(far, 0.01), 0.0, 1.0), side = abs(v);
    if (u < 0.0 || u > far) continue;
    thick = max(thick, (1.0 - along * 0.6) * (1.0 - smoothstep(0.012, 0.034, side * (1.0 + along))));
    float from = (u - side * 0.75) * 11.0, own = hash12(vec2(floor(from), k + sign(v) * 3.0)); // where its barb leaves the stem
    float length1 = (1.0 - clamp(from / 11.0 / max(far, 0.01), 0.0, 1.0)) * far * (0.16 + 0.26 * own);
    float barb = 1.0 - smoothstep(0.16, 0.34, abs(fract(from) - 0.5));
    thick = max(thick, 0.72 * barb * step(0.0, from) * (1.0 - smoothstep(length1 * 0.7, length1, side)));
  }
  float crust = ailNoise(vec3(q * 9.0 + seed * 20.0, 1.0)) * 0.6 + ailNoise(vec3(q * 27.0, seed * 9.0)) * 0.4;
  return max(thick, smoothstep(0.0, 0.25, spread * 0.52 - r + (crust - 0.5) * 0.55) * (0.45 + 0.55 * crust));
}
void main() {
  float spread = vMark.x, gone = vMark.y, seed = vMark.z;
  vec2 q = (floor(vQ * vMark.w) + 0.5) / vMark.w, cell = floor(vQ * vMark.w) + seed * 71.0;
  float r = length(q), grain = hash12(cell);
  float much, wet = 0.0, hot = 0.0;
  vec3 own;
  if (vKind < 0.5) {
    float melts = smoothstep(0.55, 1.0, gone);
    float thick = fernAt(q, spread, seed) - melts * (0.75 + 0.5 * r);
    much = smoothstep(0.05, 0.45, thick);
    wet = melts * (1.0 - smoothstep(0.55, 0.85, r)) * (1.0 - smoothstep(0.92, 1.0, gone)); // it leaves the stone wet
    own = mix(vec3(0.52, 0.64, 0.73), vec3(0.90, 0.95, 0.97), clamp(thick * 0.8 + 0.3 * grain, 0.0, 1.0));
    if (much < 0.3 && wet > 0.2) { own = vec3(0.05, 0.06, 0.07); much = max(much, wet * 0.5); }
  } else if (vKind < 1.5) {
    float ragged = ailNoise(vec3(q * 3.1 + seed * 30.0, 2.0)) * 0.6 + ailNoise(vec3(q * 9.0, seed * 30.0)) * 0.4;
    float a = atan(q.y, q.x), licked = vnoise(vec2(cos(a), sin(a)) * 3.4 + seed * 23.0); // (it is licked outward, farther one way than another)
    float in1 = spread * (0.66 + 0.42 * licked) - r + (ragged - 0.5) * 0.7;
    float clumps = ailNoise(vec3(q * 17.0, seed * 50.0)) * 0.62 + grain * 0.38; // soot lies in grains and clumps of them, as thick as it is: black where it burned longest, and thin and brown where it was only licked
    much = step(0.10 + 0.82 * clumps, smoothstep(-0.16, 0.52, in1) * (1.0 - smoothstep(0.5, 1.0, gone)) * 1.02);
    own = mix(vec3(0.23, 0.19, 0.155), vec3(0.046, 0.040, 0.037), smoothstep(-0.05, 0.50, in1 + 0.16 * (ragged - 0.5))) * (0.75 + 0.5 * grain);
    own = mix(own, vec3(0.34, 0.32, 0.30), step(0.90, hash12(cell + 5.0)) * smoothstep(0.1, 0.5, in1) * 0.75); // ash in the soot
    hot = step(0.90, hash12(cell + 11.0)) * smoothstep(0.15, 0.5, in1) * (1.0 - smoothstep(0.5, 5.0 + 4.0 * grain, vOld)) * (0.6 + 0.4 * sin(uTime * 7.0 + grain * 40.0));
  } else {
    float a = atan(q.y, q.x);
    vec2 round1 = vec2(cos(a), sin(a));
    float edge = spread * (0.50 + 0.34 * vnoise(round1 * 1.8 + seed * 19.0) + 0.14 * vnoise(round1 * 6.0 + seed * 7.0)) - r;
    for (int i = 0; i < 7; i++) { // and what was spat past it
      float k = float(i) + seed * 29.0, t = 6.2832 * hash12(vec2(k, 1.0));
      edge = max(edge, (0.02 + 0.07 * hash12(vec2(k, 3.0))) * spread - length(q - vec2(cos(t), sin(t)) * (0.70 + 0.24 * hash12(vec2(k, 2.0))) * spread));
    }
    much = step(0.0, edge) * (1.0 - smoothstep(0.7, 1.0, gone));
    float dries = smoothstep(0.25, 0.75, gone), deep = smoothstep(0.02, 0.16, edge);
    wet = 1.0 - dries;
    float seethe = 0.0;
    for (int i = 0; i < 2; i++) { // bubbles that rise in it and break
      vec2 p = q * (7.0 + 6.0 * float(i)) + seed * 13.0, c = floor(p);
      vec2 h = vec2(hash12(c + 3.0), hash12(c + 9.0));
      float life = fract(uTime * (0.5 + 0.7 * h.x) + h.y), d = length(fract(p) - 0.3 - 0.4 * h) / (0.10 + 0.24 * life);
      seethe = max(seethe, step(life, 0.9) * smoothstep(0.62, 0.9, d) * (1.0 - smoothstep(0.95, 1.1, d)));
    }
    own = mix(vec3(0.62, 0.56, 0.20), vec3(0.24, 0.235, 0.075), deep); // thin and yellow at its rim, dark where it stands
    own = mix(own, vec3(0.74, 0.70, 0.36), seethe * deep * wet * 0.8);
    own = mix(own, mix(vec3(0.46, 0.38, 0.14), vec3(0.19, 0.16, 0.075), deep), dries);
  }
  if (much <= bayer4(gl_FragCoord.xy)) discard;
  vec3 n = normalize(vNormal), eye = normalize(cameraPosition - vWorld);
  vec3 toLamp = uLanternPos - vWorld;
  float moon = mix(1.0, moonLit(vWorld, n, max(dot(n, uLightDir), 0.0)), uShadow.x), lantern = lanternAt(toLamp) * lanternReaches(vWorld, n);
  vec3 light = uAmbient + uLightColor * moon * max(dot(n, uLightDir), 0.0) + (uLanternColor * lantern + lampLight(vWorld, n, 1.0)) * uCharacterLight;
  light /= 1.0 + 0.45 * max(light.r, max(light.g, light.b));
  vec3 top = normalize(n + (vKind < 0.5 ? 0.9 : 0.06) * (vec3(hash12(cell + 2.0), 0.5, hash12(cell + 17.0)) - 0.5)); // (every needle of the rime has its own way: now one glitters and now another)
  float keen = vKind < 0.5 ? 90.0 : 400.0, shines = vKind < 0.5 ? 0.9 : 0.6 * wet;
  vec3 col = own * light;
  col += shines * (uLanternColor * min(lantern, 1.0) * pow(max(dot(top, normalize(normalize(toLamp) + eye)), 0.0), keen) + uLightColor * moon * moonDisc() * pow(max(dot(top, normalize(uLightDir + eye)), 0.0), keen));
  col += vec3(1.0, 0.36, 0.06) * hot;
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), uMarkCharacters > 0.5 ? 0.75 : 1.0);
}
`;
