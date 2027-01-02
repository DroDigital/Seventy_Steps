/**
 * How a solid wonder takes the light (2026-12-31; render/wonders/): the sky's, the moon's on the side it comes from and, through what is thin, from behind it, and the lantern's and the
 * lamps' (fxMatter.ts, as whatever is thrown has them). The light it gives of itself keeps its own colour through the realm's grade (lightKeep.ts). It is drawn into the picture's depth, so
 * the mist, the rain and the dark lie on it as on the land. Render only.
 */

import { LAMP_SLOTS } from './common';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './fxMatter';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { FILL_VERT } from './material';
import { MOON_FALLS_GLSL } from './moonFalls';
import { MOON_MAPS } from './moonMaps';
import { MOON_TAPS_GLSL } from './shadow';
import { TONE_GLSL } from './tone';

/** For the vertex shader: `wonderLight(at)` sets what the lantern and the lamps give there, and where from. */
export const WONDER_VERT_GLSL = /* glsl */ `
${MATTER_VERT_GLSL}
varying vec3 vNear;
varying vec3 vNearTo;
varying vec3 vWorld;
varying float vFog;
void wonderLight(vec3 at) {
  vec3 sum = vec3(0.0), to = vec3(0.0), away = uLanternPos - at;
  vec3 one = uLanternColor * matterFalloff(length(away), uLanternRange);
  sum += one;
  to += normalize(away) * dot(one, vec3(0.33));
  for (int i = 0; i < ${LAMP_SLOTS}; i++) if (uLamps[i].w > 0.0) {
    away = uLamps[i].xyz - at;
    one = uLampColors[i] * matterFalloff(length(away), uLamps[i].w);
    sum += one;
    to += normalize(away) * dot(one, vec3(0.33));
  }
  vNear = sum / (1.0 + 0.55 * max(max(sum.r, sum.g), sum.b));
  vNearTo = to + vec3(0.0, 1e-4, 0.0);
  vWorld = at;
  vec4 vp = viewMatrix * vec4(at, 1.0);
  vFog = matterFog(vp);
  gl_Position = projectionMatrix * vp;
}
`;

/**
 * For the fragment shader: `wonderShade(skin, N, through, own)`: its colour there, which way it faces, how much light comes through it from behind, and the light it gives of itself.
 * 2027-01-02 (asked: that nothing generated looks out of place by another light): the same light as the world's stone and a creature have, term for term (shaders/world.ts `gouraud`, shaders/material.ts): the
 * sky's by which way a face is turned, the moon's with her cloud and her shadows, her fill on what is turned away. tests/oneLight.test.ts holds the two to each other.
 */
export const WONDER_FRAG_GLSL = /* glsl */ `
${MATTER_FRAG_GLSL}
uniform vec3 uCamPos;
uniform vec3 uAmbient;
uniform vec2 uHemi;
uniform vec3 uFill;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uMoonRound;
varying vec3 vNear;
varying vec3 vNearTo;
varying vec3 vWorld;
varying float vFog;
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${MOON_MAPS}
${MOON_TAPS_GLSL}
${MOON_FALLS_GLSL}
${FILL_VERT}
/** The sky's and the moon's light on a face. */
vec3 wonderSky(vec3 N, float through) {
  float bare = max(dot(N, uLightDir), 0.0), moon = moonFalls(N) + through * 0.7 * max(-dot(N, uLightDir), 0.0);
  float reaches = uShadow.x > 0.0 ? mix(1.0, moonReaches(vWorld, N, bare), uShadow.x) : 1.0;
  return uAmbient * mix(uHemi.x, uHemi.y, 0.5 + 0.5 * N.y) + uLightColor * moon * reaches + moonFill(N);
}
/** The lantern's and the lamps', which come, all of them, from where the most of it does. */
vec3 wonderNear(vec3 N, float through) {
  vec3 T = normalize(vNearTo);
  return vNear * (0.1 + 0.9 * max(dot(N, T), 0.0) + through * 0.5 * max(-dot(N, T), 0.0));
}
vec4 wonderShade(vec3 skin, vec3 N, float through, vec3 own) {
  vec3 c = keepWhole(skin * wonderSky(N, through), skin * wonderNear(N, through) + own, 0.0);
  return vec4(mix(c, uFogColor, vFog * uFogAmount), 1.0);
}
`;
