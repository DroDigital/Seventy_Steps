/**
 * The track of a blow as the card draws it (render/swingTrails.ts): of bare steel a pale ribbon, sieved, brightest at the point; of an oiled blade (2027-01-02, docs/AFFLICTION_LOOKS.md "The oils") the oil itself, torn into its own
 * shapes by noise before the sieve: dark strings that part and sag, milk in specks, a sheet of pale flame that is eaten from behind, ice dust that hangs and glints, and an edge that is followed by another, late. Render only.
 */

import { OIL_LATE, OIL_LOOK } from '../../data/oilLook';
import { FLAME_RAMP_GLSL, HUE_ORDER } from '../flameRamp';
import { NOISE_GLSL } from './noise';

const v3 = (c: readonly number[]): string => `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`;

export const SWING_VERT = /* glsl */ `
uniform float uFogNear;
uniform float uFogFar;
attribute float aAge; // 0 as it is laid, 1 as it goes
attribute vec3 aAcross; // 0 toward the hand, 1 at the point; metres along the track; and metres from where its blow began
varying float vAge;
varying vec3 vAcross;
varying float vFog;
void main() {
  vAge = aAge;
  vAcross = aAcross;
  vec4 vp = viewMatrix * modelMatrix * vec4(position, 1.0);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * vp;
}
`;

export const SWING_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uTrack; // which oil (under 0: none), how thick it is laid, metres from one side of the track to the other
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform float uMoonRound;
uniform float uTime;
varying float vAge;
varying vec3 vAcross;
varying float vFog;
${NOISE_GLSL}
${FLAME_RAMP_GLSL}
float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}
/** What is left of an oil in the track, by a noise of its own: over 0 where there is any. Most of it lies out at the point and by the blade, and there are gaps in it: who stands behind a blow is seen through it. */
float torn(float noise, float body, float within) {
  return 1.6 * (noise - 0.5) + 0.50 * body - 0.47 - 0.42 * vAge - 0.3 * (1.0 - uTrack.y) - 0.5 * (1.0 - within);
}
void main() {
  if (vAge >= 1.0) discard;
  float a, mark = 1.0, sieve = bayer4(gl_FragCoord.xy);
  vec3 col;
  int oil = int(floor(uTrack.x + 0.5));
  float young = 1.0 - vAge;
  float begun = smoothstep(0.0, 1.3, vAcross.z);
  float body = vAcross.x - max(0.9 * (1.0 - begun), 0.75 * vAge * vAge); // the crescent it stands in: it comes up out of a point, and thins away to the edge that drew it
  float within = smoothstep(0.0, 0.16, body);
  vec2 p = vec2(vAcross.y, (1.0 - vAcross.x) * uTrack.z); // metres along it, and in from the point
  vec3 light = max(uAmbient * 1.4 + uLightColor * uMoonRound * 0.7, vec3(0.34));
  light = min(light, vec3(1.0));
  if (oil < 0) {
    a = pow(young, 1.5) * uTrack.y * mix(0.1, 1.0, vAcross.x * vAcross.x); // brightest at the point, a ghost toward the hand
    col = uColor * mix(0.75, 1.15, vAcross.x);
  } else if (oil == 0) { // strings of it, drawn out along the blow
    float strings = vnoise(vec2(p.x * 3.2, p.y * 30.0)) * 0.62 + vnoise(vec2(p.x * 9.0, p.y * 64.0)) * 0.38;
    float keeps = torn(strings, body, within);
    a = smoothstep(0.0, 0.07, keeps) * 1.1;
    col = mix(${v3(OIL_LOOK.leech.rgb)} * 1.3, ${v3(OIL_LOOK.leech.deep)}, 0.8 * smoothstep(0.1, 0.38, keeps)) * (0.55 + 0.8 * light);
    col += vec3(0.5, 0.36, 0.32) * light * smoothstep(0.05, 0.015, abs(keeps - 0.14)) * 0.5 * young; // (wet)
  } else if (oil == 1) { // a veil that curdles, and parts into its curds
    float curds = vnoise(p * vec2(7.0, 24.0)) * 0.55 + vnoise(p * vec2(30.0, 52.0) + 7.0) * 0.45;
    float keeps = torn(curds, body, within) - 0.04;
    a = smoothstep(-0.03, 0.06, keeps) * 1.1;
    col = mix(${v3(OIL_LOOK.aconite.rgb)}, ${v3(OIL_LOOK.aconite.deep)}, smoothstep(0.1, 0.34, keeps)) * (0.24 + 0.72 * light);
  } else if (oil == 2) { // flame, torn into tongues that run on after the blade, and eaten from behind
    float tongues = vnoise(vec2(p.x * 4.0 - uTime * 2.0, p.y * 17.0)) * 0.55 + vnoise(vec2(p.x * 12.0 - uTime * 5.0, p.y * 40.0 + uTime * 3.0)) * 0.45;
    float heat = torn(tongues, body, within);
    a = step(0.0, heat) * 1.2;
    heat = clamp(0.36 + 1.15 * heat, 0.0, 0.9);
    col = flameRamp(${HUE_ORDER.indexOf('white')}, heat) * flameShine(heat * 0.7);
    mark = 2.0;
  } else if (oil == 3) { // ice: splinters that hang where the blade was, all leaning one way, each with its own glint; and the cold drawn out between them
    vec2 q = vec2(p.x + 0.55 * p.y, p.y) * vec2(21.0, 40.0), cell = floor(q);
    float grain = hash12(cell), glints = step(0.6, hash12(cell + floor(uTime * 11.0 + grain * 7.0)));
    vec2 mid = abs(fract(q) - 0.5);
    float splinter = step(grain, (0.62 * young * uTrack.y) * smoothstep(0.0, 0.5, body)) * step(mid.x + mid.y * 1.2, 0.30 + 0.24 * hash12(cell + 3.0));
    float cold = vnoise(p * vec2(4.0, 46.0)) + 0.3 * body - 0.66 - 0.9 * vAge - 0.5 * (1.0 - within);
    a = max(splinter * 1.1, smoothstep(0.0, 0.12, cold) * 0.8);
    col = mix(${v3(OIL_LOOK.rime.rgb)} * (0.5 + 0.6 * light), vec3(0.95, 0.99, 1.0), splinter * (0.3 + 0.7 * glints));
  } else { // the edge, and after it the other
    float wavers = 0.03 * sin(p.x * 9.0 + uTime * 3.0);
    float edge = smoothstep(0.055, 0.0, p.y) * pow(young, 1.3);
    float at_ = (vAge - 0.42) / 0.16;
    float again = exp(-at_ * at_) * smoothstep(0.30, 0.05, p.y + wavers);
    float line_ = smoothstep(0.035, 0.0, abs(p.y - 0.10 - wavers * 1.5)) * step(0.1, vAge) * young;
    a = max(max(edge, again * 0.75), line_ * 0.9) * uTrack.y * within;
    col = mix(${v3(OIL_LATE.rgb)}, ${v3(OIL_LOOK.moontree.deep)}, clamp(max(again, line_) * 1.2 - edge * 0.5, 0.0, 1.0)) * (0.62 + 0.5 * light);
  }
  a *= 1.0 - vFog;
  if (a < sieve) discard;
  gl_FragColor = vec4(col, mark);
}
`;
