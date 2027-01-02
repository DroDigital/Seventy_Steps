/**
 * The tail of a magah bird (2027-01-01; render/wonders/magahTail.ts): a feather as a strip along its shaft, its seven colours going down it as it is carried and turning over as it is turned to the eye,
 * its barbs combed toward its end, and at the end a disc with an eye in it. Cut out by its own edge, never see-through. Render only.
 */

import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const MAGAH_VERT = /* glsl */ `
attribute vec3 aSide; // from the shaft to its edge, of the unit
attribute vec4 aFeather; // which side of the shaft (-1, 0, 1), how far down it (0..1), which colour it has come to, how much of it is there
attribute float aWide; // metres from the shaft to the edge here
varying vec4 vFeather;
varying vec3 vSide;
varying vec3 vAlong;
attribute vec3 aAlong;
${WONDER_VERT_GLSL}
void main() {
  vec3 to = uCamPos - position;
  // never so thin that it is lost between two points of the picture, neither far off nor where its edge is turned to the eye
  float least = 0.0026 * length(to) * mix(0.4, 1.0, smoothstep(0.0, 0.16, aFeather.y));
  vec3 face = normalize(cross(aAlong, to) + aSide * 1e-4);
  float flat_ = dot(aSide, face);
  float wide = max(aWide, least);
  vec3 off = aSide * wide + face * (flat_ < 0.0 ? -1.0 : 1.0) * max(0.0, least - abs(flat_) * wide);
  vFeather = aFeather;
  vSide = aSide;
  vAlong = aAlong;
  wonderLight(position + off * aFeather.x);
}
`;

export const MAGAH_FRAG = /* glsl */ `
uniform vec3 uSeven[7];
uniform vec4 uTail; // how many colours it goes through as it is turned, how much it gives back of itself, and how much more where a flash runs down it, one to so many colours
varying vec4 vFeather;
varying vec3 vSide;
varying vec3 vAlong;
${WONDER_FRAG_GLSL}
// the seven there and back again, so that the last never runs straight into the first
vec3 sevenAt(float t) {
  t = mod(t, 12.0);
  t = t > 6.0 ? 12.0 - t : t;
  float k = min(floor(t), 5.0), f = smoothstep(0.0, 1.0, t - k);
  vec3 a = uSeven[0], b = uSeven[1];
  for (int i = 0; i < 6; i++) if (float(i) == k) {
    a = uSeven[i];
    b = uSeven[i + 1];
  }
  return mix(a, b, f);
}
void main() {
  float u = abs(vFeather.x), v = vFeather.y;
  if (vFeather.w < 0.999 && bayer4(gl_FragCoord.xy) >= vFeather.w) discard;
  float comb = fract(v * 46.0 - u * 2.6);
  if (u > 0.80 + 0.20 * comb && v < 0.985) discard; // (its edge is the ends of its barbs)
  vec3 along = normalize(vAlong), side = normalize(vSide), eye = normalize(uCamPos - vWorld);
  vec3 N = normalize(cross(side, along) + side * vFeather.x * 0.55); // (each half of it is laid back from the shaft)
  if (dot(N, eye) < 0.0) N = -N;
  float turned = dot(N, eye);
  float t = vFeather.z + v * 5.2 - u * 0.75 + uTail.x * (1.0 - turned) + 0.25 * step(0.5, comb);
  float disc = smoothstep(0.845, 0.865, v), ring = length(vec2(u * 0.95, (v - 0.932) * 15.0));
  vec3 skin = sevenAt(t);
  skin = mix(skin, sevenAt(t + 3.4), disc * smoothstep(0.66, 0.58, ring));
  skin = mix(skin, uSeven[0] * 0.34, disc * smoothstep(0.38, 0.30, ring));
  skin *= 0.84 + 0.26 * comb;
  skin = mix(skin, skin * 0.45, smoothstep(0.16, 0.05, u) * (1.0 - disc));
  float flame = smoothstep(0.03, 0.4, dot(vNear, vec3(0.34))); // (its seven colours are the day's: by night, where no lantern reaches it, it keeps a breath of them, and is no streak of blue light on a bough. 2027-01-02)
  skin = mix(mix(vec3(dot(skin, vec3(0.3, 0.55, 0.15))), skin, 0.42), skin, flame);
  vec3 L = normalize(uLightDir), H = normalize(L + eye), T = normalize(vNearTo);
  float glance = pow(abs(dot(N, H)), 14.0) * 0.8 + pow(1.0 - turned, 3.0) * 0.5;
  float flash = pow(0.5 + 0.5 * sin((vFeather.z - v * 1.6) * 6.2832 / uTail.w), 6.0);
  vec3 own = skin * (uTail.y * (0.5 + 0.5 * flame) * (0.55 + 0.9 * glance + uTail.z * flash)) + skin * vNear * 0.5 * pow(max(dot(N, normalize(T + eye)), 0.0), 10.0);
  vec4 c = wonderShade(skin, N, 0.45, own);
  gl_FragColor = vec4(c.rgb, 0.75);
}
`;
