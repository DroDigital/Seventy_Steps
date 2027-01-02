/**
 * A sea-louse (2027-01-01; render/wonders/seaLice.ts): a pale thing of seven plates on many short legs, and the lantern standing in its wet back as in a bead. Its legs go as it goes.
 * Down a crack it is gone into the slab. Render only.
 */

import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const SEA_LICE_VERT = /* glsl */ `
attribute vec3 aPart; // how dark it is there (1: the seam between two plates), which leg it is of (0: none), how far out along that
attribute vec4 aAt; // where it is, and how long
attribute vec4 aWay; // which way it faces (the sine, the cosine), how the ground goes up before it, how far down a crack it is
attribute vec2 aGait; // how far its legs have gone, radians; a chance of its own
varying vec3 vN;
varying vec2 vPart;
${WONDER_VERT_GLSL}
void main() {
  vec3 p = position, n = normal;
  float leg = aPart.y, swing = sin(aGait.x + leg * 1.7) * aPart.z;
  p.z += swing * 0.09;
  p.y += max(cos(aGait.x + leg * 1.7), 0.0) * aPart.z * 0.03 * step(0.5, abs(leg));
  p *= 1.0 - 0.35 * aWay.w;
  p.y -= aWay.w * 0.42;
  p.z += p.y * -0.2 * aWay.w;
  p.y += p.z * aWay.z;
  mat3 turn = mat3(aWay.y, 0.0, -aWay.x, 0.0, 1.0, 0.0, aWay.x, 0.0, aWay.y);
  vN = turn * n;
  vPart = vec2(aPart.x, aGait.y);
  wonderLight(aAt.xyz + turn * p * aAt.w);
}
`;

export const SEA_LICE_FRAG = /* glsl */ `
uniform vec3 uSkin;
uniform vec3 uSeam;
uniform float uGlint;
varying vec3 vN;
varying vec2 vPart;
${WONDER_FRAG_GLSL}
void main() {
  vec3 N = normalize(vN), to = normalize(vNearTo), look = normalize(cameraPosition - vWorld);
  vec3 skin = mix(uSkin, uSeam, vPart.x) * (0.72 + 0.5 * vPart.y);
  float bead = pow(max(dot(N, normalize(to + look)), 0.0), 26.0), cold = pow(max(dot(N, normalize(normalize(uLightDir) + look)), 0.0), 20.0);
  vec4 c = wonderShade(skin, N, 0.25, (vNear * bead + uLightColor * 0.5 * cold) * uGlint * (1.0 - vPart.x));
  gl_FragColor = vec4(c.rgb, 0.75);
}
`;
