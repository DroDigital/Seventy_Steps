/**
 * Inland water (2026-12-23; docs/WATER.md): a court's pool, a river, the black water under a dungeon's bridge, what stands on a flooded
 * floor, the foot of a well, a horror's flood. They were the world's own surfaces with a sliding texture, opaque and level, each like a
 * painted floor; they are lit as the sea is now (shaders/water.ts). Each vertex says which way its water runs, how far in from the
 * waterline it is and how deep it lies. The current carries two pictures of the waves, each begun again while the other is at its fullest,
 * so nothing stretches however long it runs. Render only.
 */

import { SHEET } from '../../data/waterTuning';
import { RIPPLES_GLSL } from '../seaRipples';
import { LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './common';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';
import { WATER_GLSL } from './water';

const f = (n: number): string => n.toFixed(4);

export const SHEET_VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
attribute vec4 aWater; // the way it runs (x, z m/s), metres in from the waterline, metres deep
varying vec3 vWorld;
varying vec3 vTint;
varying vec4 vWater;
varying float vFog;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vTint = color;
  vWater = aWater;
  wp.xyz = displace(wp.xyz);
  vec4 vp = viewMatrix * wp;
  gl_Position = snap(projectionMatrix * vp);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

export const SHEET_FRAG = /* glsl */ `
uniform vec3 uCamPos;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform vec3 uAmbient;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uTime;
uniform float uRain;
uniform vec3 uFoam; // the colour of its foam
uniform float uGlow; // how much light it gives of itself
uniform vec2 uDrift; // how fast that light goes along in it: one way and one pace for all of the sheet, though its current is slack at the bank (a pace of each point's own, by the time, sheared it into lines)
uniform float uOpen; // 1 under the sky, 0 under a roof: the moon and the rain reach it or do not
uniform float uMurk; // how quickly it hides its bed, by the metre
uniform float uWhole; // 1: what it hides the most of it hides altogether (see SheetLook.keeps)
uniform float uCover; // the most it hides of what lies under it (a flood is seen through, or it would hide the marks on the ground)
varying vec3 vWorld;
varying vec3 vTint;
varying vec4 vWater;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
${NOISE_GLSL}
${RIPPLES_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${WATER_GLSL}

void main() {
  float depth = vWater.w;
  float edge = vWater.z;
  if (depth <= 0.0) discard;
  vec2 p = vWorld.xz;
  vec3 view = uCamPos - vWorld;
  float dist = length(view);
  vec3 v = view / max(dist, 0.001);
  float pace = length(vWater.xy);
  vec2 way = pace > 0.01 ? vWater.xy / pace : vec2(0.94, 0.34);
  float foot = footOf(p);

  float s2;
  vec2 r;
  float lace, streak;
  if (pace > 0.01) {
    float turn = uTime * ${f(SHEET.phase)} + vnoise(p * 0.09) * 0.7;
    float a = fract(turn), b = fract(turn + 0.5);
    vec2 pa = p - vWater.xy * ((a - 0.5) / ${f(SHEET.phase)});
    vec2 pb = p - vWater.xy * ((b - 0.5) / ${f(SHEET.phase)}) + 13.7;
    float k = abs(1.0 - 2.0 * a); // the second picture's share: whole as the first begins again
    float other;
    vec2 ra = smallWaves(pa, uTime * 0.5, foot, s2);
    r = (ra * (1.0 - k) + smallWaves(pb, uTime * 0.5, foot, other) * k) / sqrt(k * k + (1.0 - k) * (1.0 - k));
    r *= 1.0 + 0.5 * min(pace, 1.0);
    lace = mix(foamLace(pa, 3.1, way, 1.6), foamLace(pb, 3.1, way, 1.6), k);
    streak = mix(foamLace(pa, 4.6, way, 5.0), foamLace(pb, 4.6, way, 5.0), k);
  } else {
    r = smallWaves(p, uTime * 0.6, foot, s2);
    lace = foamLace(p + uTime * 0.05, 3.1, way, 1.2);
    streak = 0.0;
  }
  float stir = ${f(SHEET.stir)} * mix(0.45, 1.0, smoothstep(0.0, 0.6, depth)) * mix(0.55, 1.0, max(uOpen, min(pace, 1.0))); // (what stands under a roof has no wind on it)
  r *= stir;
  s2 *= stir * stir;
  float near = 1.0 - smoothstep(16.0, 44.0, dist);
  vec3 rings = rippleRings(p, uTime);
  float falling = uRain * uOpen;
  vec2 rain = falling > 0.01 && near > 0.0 ? rainRings(p, foot, falling, s2) * near : vec2(0.0);
  s2 += 0.012 * min(falling, 1.0) * (1.0 - near);
  vec3 n = normalize(vec3(-r.x - rings.x - rain.x, 1.0, -r.y - rings.y - rain.y));

  // What it is of itself: its tint by what falls on it, darker as it deepens, and a slow light turning in it where it has one.
  float slope = 0.5 + 0.5 * dot(n, normalize(uLightDir));
  float veil = vnoise(p * 0.23 - uDrift * uTime) * 0.65 + vnoise(p * 0.61 + vec2(uTime * 0.17, -uTime * 0.11)) * 0.35;
  vec3 body = vTint * (uAmbient * 1.5 + uLightColor * uMoonRound * (0.15 + 0.75 * slope) * mix(0.3, 1.0, uOpen) + 0.05) * mix(1.25, 0.6, smoothstep(0.0, 0.9, depth));
  body += vTint * uGlow * smoothstep(0.32, 0.8, veil) * (0.55 + 0.45 * smoothstep(0.0, 0.5, depth));

  // Its foam: a fringe where it frets at its bank, and the lines a current draws out along itself.
  float fringe = 1.0 - smoothstep(0.12, 0.75, edge + 0.16 * sin(uTime * 0.8 + p.x * 0.9 + p.y * 1.3) + 0.1 * sin(uTime * 1.7 - p.y * 2.1));
  float foam = fringe * smoothstep(0.2, 0.52, lace) * mix(0.4, 0.85, min(pace * ${f(SHEET.rush)}, 1.0));
  foam = max(foam, smoothstep(0.42, 0.75, streak) * smoothstep(0.42, 0.62, vnoise(p * 0.17 + 3.1)) * min(pace * ${f(SHEET.rush)}, 1.0) * 0.4);
  foam = clamp(max(foam, rings.z * 0.8), 0.0, 0.8);

  vec3 cold, warm;
  float fres;
  shadeWater(vWorld, v, n, vec3(0.0, 1.0, 0.0), s2, uOpen, body, 0.035 + vTint * 0.35, foam, uFoam, cold, warm, fres);

  float shows = max(1.0 - exp(-depth * uMurk), max(fres, foam * 0.9)) * smoothstep(0.0, 0.05, depth);
  shows += uWhole * smoothstep(0.78, 0.89, shows) * (1.0 - shows);
  shows = min(shows, uCover); // (never more, at any angle, foam or no: tests/floodWater.test.ts)
  gl_FragColor = vec4(mix(keepWhole(cold, warm, 0.0), uFogColor, vFog * uFogAmount), shows);
}
`;
