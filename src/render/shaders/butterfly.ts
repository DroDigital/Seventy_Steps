/**
 * A butterfly (2027-01-01; render/wonders/butterflies.ts; its form: butterflyForm.ts): four wings that hinge at its body and bend as they beat, painted here by how far out and how far round a point of
 * them lies. The mourning-cloak: nearly black, a pale hem, and a row of dull blue before it. The white one: chalk, and thin enough for the light to come through. One that sits goes with the leaf it
 * sits on, by the wind's own numbers. Render only.
 */

import { WIND_GLSL } from './wind';
import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const BUTTERFLY_VERT = /* glsl */ `
attribute vec4 aPart; // what it is of (0 body, 1 fore wing, 2 hind wing, 3 a feeler), which side, how far out (0..1), how far round (0..1)
attribute vec4 aAt; // where it is, and how wide it is from tip to tip
attribute vec4 aWay; // which way it looks (the sine, the cosine), how its head is raised, how it leans, radians
attribute vec4 aWing; // how far its fore wings and its hind wings are raised (radians), how they bend, a chance of its own
attribute vec2 aRide; // how far a gust leans what it sits on, and how much of it is there
uniform float uWind;
varying vec4 vPart;
varying vec3 vN;
varying vec2 vOwn; // a chance of its own, how much of it is there
${WONDER_VERT_GLSL}
${WIND_GLSL}
void main() {
  vec3 p = position, n = normal;
  float side = aPart.y;
  if (aPart.x > 0.5 && aPart.x < 2.5) {
    float up = aPart.x < 1.5 ? aWing.x : aWing.y;
    up += aWing.z * aPart.z * aPart.z;
    float s = sin(up), c = cos(up), out1 = p.x * side;
    p = vec3(side * (0.012 + out1 * c), p.y + out1 * s, p.z);
    n = vec3(-side * s, c, 0.0);
  }
  float s = sin(aWay.w), c = cos(aWay.w);
  p.xy = mat2(c, s, -s, c) * p.xy;
  n.xy = mat2(c, s, -s, c) * n.xy;
  s = sin(aWay.z);
  c = cos(aWay.z);
  p.yz = mat2(c, -s, s, c) * p.yz;
  n.yz = mat2(c, -s, s, c) * n.yz;
  mat3 turn = mat3(aWay.y, 0.0, -aWay.x, 0.0, 1.0, 0.0, aWay.x, 0.0, aWay.y);
  vec3 at = aAt.xyz;
  if (aRide.x + aWind.y > 0.0) {
    float gust;
    at += windMove(at, aRide.x, aWind, vec3(0.0, 1.0, 0.0), uWind, gust);
  }
  vN = turn * n;
  vPart = aPart;
  vOwn = vec2(aWing.w, aRide.y);
  wonderLight(at + turn * p * aAt.w);
}
`;

const SKIN = {
  cloak: /* glsl */ `
vec3 wingSkin(bool hind, float u, float v, bool upper, out float through) {
  through = 0.06;
  float grain = vnoise(vec2(v * 34.0 + vOwn.x * 20.0, u * 30.0)), edge = 0.865 + 0.03 * sin(v * 37.0 + vOwn.x * 9.0) + 0.03 * (grain - 0.5);
  float w = fwidth(u) + 0.012, hem = smoothstep(edge - w, edge + w, u);
  float vein = smoothstep(0.30, 0.0, abs(fract(v * 6.0) - 0.5)) * smoothstep(0.2, 0.5, u);
  if (!upper) {
    vec3 under = mix(vec3(0.075, 0.066, 0.062), vec3(0.135, 0.118, 0.105), step(0.55, vnoise(vec2(v * 9.0, u * 46.0))));
    return mix(under, vec3(0.44, 0.40, 0.31) * (0.72 + 0.5 * grain), hem);
  }
  vec3 c = mix(vec3(0.17, 0.092, 0.066), vec3(0.125, 0.052, 0.046), smoothstep(0.1, 0.6, u));
  c *= 0.82 + 0.3 * grain - 0.22 * vein;
  float band = smoothstep(0.66 - w, 0.70 + w, u);
  c = mix(c, vec3(0.034, 0.030, 0.033), band);
  vec2 dot1 = vec2((fract(v * (hind ? 6.0 : 7.0)) - 0.5) * 1.15, (u - 0.775) * 8.5);
  c = mix(c, vec3(0.30, 0.40, 0.60), (1.0 - smoothstep(0.24, 0.24 + w * 7.0, length(dot1))) * band);
  if (!hind) c = mix(c, vec3(0.74, 0.69, 0.50), smoothstep(0.07, 0.05, v) * smoothstep(0.03, 0.0, min(abs(u - 0.56), abs(u - 0.76)) - 0.02));
  return mix(c, vec3(0.80, 0.745, 0.545) * (0.74 + 0.42 * grain), hem);
}
const vec3 BODY = vec3(0.10, 0.082, 0.072);
`,
  white: /* glsl */ `
vec3 wingSkin(bool hind, float u, float v, bool upper, out float through) {
  through = 0.5;
  float grain = vnoise(vec2(v * 20.0 + vOwn.x * 20.0, u * 18.0));
  float vein = smoothstep(0.34, 0.06, abs(fract(v * 5.0) - 0.5)) * smoothstep(0.16, 0.5, u);
  vec3 c = mix(vec3(0.90, 0.91, 0.90), vec3(0.93, 0.90, 0.82), vOwn.x * vOwn.x);
  c = mix(c, vec3(0.60, 0.66, 0.70), 0.42 * smoothstep(0.45, 0.0, u));
  c *= 1.0 - 0.13 * vein;
  if (!hind) c = mix(c, vec3(0.40, 0.43, 0.48), 0.7 * smoothstep(0.84, 0.97, u) * smoothstep(0.55, 0.05, v));
  if (!upper) c = mix(c, vec3(0.66, 0.72, 0.66), hind ? 0.5 * step(0.5, grain) + 0.12 : 0.12);
  return c;
}
const vec3 BODY = vec3(0.42, 0.43, 0.45);
`,
} as const;

export type Plumage = keyof typeof SKIN;

export const butterflyFrag = (of: Plumage): string => /* glsl */ `
varying vec4 vPart;
varying vec3 vN;
varying vec2 vOwn;
uniform float uPale; // the share of its own colour it gives back in the dark
${WONDER_FRAG_GLSL}
${SKIN[of]}
void main() {
  if (vOwn.y < 0.999 && bayer4(gl_FragCoord.xy) >= vOwn.y) discard;
  vec3 N = normalize(vN), eye = normalize(uCamPos - vWorld);
  bool upper = dot(N, eye) > 0.0;
  if (!upper) N = -N;
  float through = 0.0;
  vec3 skin = BODY;
  if (vPart.x > 0.5 && vPart.x < 2.5) skin = wingSkin(vPart.x > 1.5, vPart.z, vPart.w, upper, through);
  vec4 c = wonderShade(skin, N, through, skin * uPale);
  gl_FragColor = vec4(c.rgb, 0.75);
}
`;
