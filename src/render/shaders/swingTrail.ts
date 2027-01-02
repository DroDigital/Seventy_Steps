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
attribute vec2 aAcross; // 0 toward the hand, 1 at the point; and metres along the track
varying float vAge;
varying vec2 vAcross;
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
varying vec2 vAcross;
varying float vFog;
${NOISE_GLSL}
${FLAME_RAMP_GLSL}
float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}
void main() {
  if (vAge >= 1.0) discard;
  float a, mark = 1.0, sieve = bayer4(gl_FragCoord.xy);
  vec3 col;
  int oil = int(floor(uTrack.x + 0.5));
  float young = 1.0 - vAge;
  vec2 p = vec2(vAcross.y, (1.0 - vAcross.x) * uTrack.z); // metres along it, and in from the point
  vec3 light = max(uAmbient * 1.4 + uLightColor * uMoonRound * 0.7, vec3(0.34));
  light = min(light, vec3(1.0));
  if (oil < 0) {
    a = pow(young, 1.5) * uTrack.y * mix(0.1, 1.0, vAcross.x * vAcross.x); // brightest at the point, a ghost toward the hand
    col = uColor * mix(0.75, 1.15, vAcross.x);
  } else if (oil == 0) { // strings of it, drawn out along the blow
    float strings = vnoise(vec2(p.x * 3.2, p.y * 30.0)) * 0.62 + vnoise(vec2(p.x * 9.0, p.y * 64.0)) * 0.38;
    float keeps = strings + 0.34 * vAcross.x - 0.20 - 0.86 * pow(vAge, 0.8);
    a = smoothstep(0.02, 0.14, keeps) * uTrack.y;
    col = mix(${v3(OIL_LOOK.leech.rgb)} * 1.15, ${v3(OIL_LOOK.leech.deep)}, smoothstep(0.1, 0.42, keeps)) * (0.5 + 0.8 * light);
    col += vec3(0.5, 0.36, 0.32) * light * smoothstep(0.10, 0.03, abs(keeps - 0.2)) * 0.5 * young; // (wet)
  } else if (oil == 1) { // a veil that curdles into specks
    float veil = vnoise(p * vec2(6.0, 15.0)), specks = vnoise(p * vec2(34.0, 44.0) + 7.0);
    a = (mix(0.55 * veil + 0.2, 1.5 * smoothstep(0.52, 0.72, specks), smoothstep(0.05, 0.45, vAge)) * pow(young, 0.9)) * mix(0.25, 1.0, vAcross.x) * uTrack.y;
    col = mix(${v3(OIL_LOOK.aconite.rgb)}, ${v3(OIL_LOOK.aconite.deep)}, vAge) * (0.35 + 0.75 * light);
  } else if (oil == 2) { // flame, eaten from behind, with tongues that run on after the blade
    float tongues = vnoise(vec2(p.x * 5.0 - uTime * 2.0, p.y * 13.0)) * 0.6 + vnoise(vec2(p.x * 13.0 - uTime * 5.0, p.y * 27.0 + uTime * 3.0)) * 0.4;
    float heat = (young * 1.25 + 0.55 * (tongues - 0.5)) * mix(0.55, 1.0, vAcross.x) * uTrack.y - 0.16 - 0.3 * vAge;
    a = step(0.1, heat) * 1.2;
    col = flameRamp(${HUE_ORDER.indexOf('white')}, clamp(heat * 1.15, 0.0, 1.0)) * flameShine(heat * 0.9);
    mark = 2.0;
  } else if (oil == 3) { // dust of ice: it hangs in the air, and each grain of it glints for itself
    vec2 cell = floor(p * 46.0);
    float grain = hash12(cell), glints = step(0.55, hash12(cell + floor(uTime * 11.0 + grain * 7.0)));
    vec2 mid = abs(fract(p * 46.0) - 0.5);
    float grains = step(grain, 0.34 * young) * step(max(mid.x, mid.y), 0.42);
    float veil = (0.3 + 0.55 * vnoise(p * vec2(7.0, 20.0))) * pow(young, 3.0);
    a = max(grains * (0.55 + glints), veil) * mix(0.35, 1.0, vAcross.x) * uTrack.y * 1.2;
    col = mix(${v3(OIL_LOOK.rime.rgb)} * (0.5 + 0.6 * light), vec3(0.95, 0.99, 1.0), grains * (0.35 + 0.65 * glints));
  } else { // the edge, and after it the other
    float wavers = 0.03 * sin(p.x * 9.0 + uTime * 3.0);
    float edge = smoothstep(0.055, 0.0, p.y) * pow(young, 1.3);
    float at_ = (vAge - 0.42) / 0.16;
    float again = exp(-at_ * at_) * smoothstep(0.30, 0.05, p.y + wavers);
    float line_ = smoothstep(0.035, 0.0, abs(p.y - 0.10 - wavers * 1.5)) * step(0.1, vAge) * young;
    a = max(max(edge, again * 0.75), line_ * 0.9) * uTrack.y;
    col = mix(${v3(OIL_LATE.rgb)}, ${v3(OIL_LOOK.moontree.deep)}, clamp(max(again, line_) * 1.2 - edge * 0.5, 0.0, 1.0)) * (0.62 + 0.5 * light);
  }
  a *= 1.0 - vFog;
  if (a < sieve) discard;
  gl_FragColor = vec4(col, mark);
}
`;
