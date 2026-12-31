/**
 * The breaking wave of a tidal surge (2026-12-23; docs/WATER.md): it was a solid wall in the water's texture. It is a breaker now, its lip
 * thrown forward over a hollow face, its crest never still; the water is drawn up its face in streaks, what light there is comes through it
 * where it is thin, and it is white where it breaks. It gives a little light of itself, for it has to be seen coming on any ground at night.
 * It lights itself as all the water does (shaders/water.ts), but mirrors only the sky: a wall is no level mirror. Render only.
 */

import { SURGE } from '../../data/waterTuning';
import { LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './common';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';
import { WATER_GLSL } from './water';

const f = (n: number): string => n.toFixed(4);

export const SURGE_VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;
varying vec3 vFace; // across it and up its profile, metres; its height, a share of the crest's
varying vec3 vAcross;
varying float vFog;
void main() {
  float wide = length(modelMatrix[0].xyz);
  float tall = length(modelMatrix[1].xyz);
  float along = position.x * wide;
  float h = position.y;
  float lift = 1.0 + 0.05 * sin(along * 0.9 + uTime * 3.1) + 0.03 * sin(along * 2.1 - uTime * 4.7);
  vec3 at = vec3(position.x, h * mix(1.0, lift, h), position.z + h * h * 0.02 * sin(along * 2.7 + uTime * 6.1));
  vec4 wp = modelMatrix * vec4(at, 1.0);
  vWorld = wp.xyz;
  vFace = vec3(along, uv.y * tall, h);
  vAcross = normalize(modelMatrix[0].xyz);
  wp.xyz = displace(wp.xyz);
  vec4 vp = viewMatrix * wp;
  gl_Position = snap(projectionMatrix * vp);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

export const SURGE_FRAG = /* glsl */ `
#define NO_MIRROR
uniform vec3 uCamPos;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform vec3 uAmbient;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uTime;
varying vec3 vWorld;
varying vec3 vFace;
varying vec3 vAcross;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
${NOISE_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${WATER_GLSL}
void main() {
  vec3 v = normalize(uCamPos - vWorld);
  vec3 flat0 = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (dot(flat0, v) < 0.0) flat0 = -flat0;
  vec3 up = normalize(cross(flat0, vAcross));
  if (up.y < 0.0) up = -up;
  float h = vFace.z;
  vec2 q = vec2(vFace.x, vFace.y - uTime * ${f(SURGE.climb)}); // the water climbs its face
  float s2;
  vec2 r = smallWaves(q * 1.7, uTime, footOf(q) * 1.7, s2) * 1.6;
  vec3 n = normalize(flat0 - vAcross * r.x - up * r.y);
  float lace = foamLace(q, 2.6, vec2(0.0, 1.0), 4.5);
  float fine = foamLace(q + 5.3, 1.3, vec2(0.0, 1.0), 2.0);

  // Thin at its lip, where what light there is comes through; deep and dark at its foot.
  float thin = smoothstep(0.25, 1.0, h);
  float through = pow(clamp(dot(-v, normalize(uLightDir)) * 0.5 + 0.5, 0.0, 1.0), 2.0);
  vec3 tint = mix(${`vec3(${SURGE.deep.map(f).join(', ')})`}, ${`vec3(${SURGE.thin.map(f).join(', ')})`}, thin);
  float lit = 0.5 + 0.5 * dot(n, normalize(uLightDir));
  vec3 body = tint * (uAmbient * 1.6 + uLightColor * uMoonRound * (0.25 + 0.7 * lit + 0.6 * through * thin) + ${f(SURGE.glow)});

  float foam = smoothstep(0.62, 0.95, h + (lace - 0.4) * 0.5); // the crest breaks
  foam = max(foam, smoothstep(0.45, 0.75, lace) * (0.12 + 0.4 * h * h)); // the streaks drawn up its face
  foam = max(foam, (1.0 - smoothstep(0.02, 0.2, h)) * smoothstep(0.3, 0.55, fine)); // and what it drives before it
  foam = clamp(foam * (0.6 + 0.6 * fine), 0.0, 0.92);

  vec3 cold, warm;
  float fres;
  shadeWater(vWorld, v, n, flat0, s2, 1.0, body, 0.05 + tint * 0.6, foam, vec3(0.8, 0.88, 0.9), cold, warm, fres);
  cold += foam * ${f(SURGE.glow)} * vec3(0.5, 0.58, 0.6);
  float shows = max(mix(0.94, 0.7, thin), foam);
  gl_FragColor = vec4(mix(keepWhole(cold, warm, 0.0), uFogColor, vFog * uFogAmount), shows);
}
`;
