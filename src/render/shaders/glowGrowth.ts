/**
 * What shines of itself in a wood or a garden (2026-12-31; docs/SKIES.md, Part II; render/wonders/glowGrowths.ts; its forms are render/growths.ts's). By the moon it has a skin of its own; the
 * light in it is brightest where its form says (under a cap's rim, along a shelf's edge), swells and sinks as it is told, and comes through its thin parts. Its stalks stir. Render only.
 */

import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const GLOW_GROWTH_VERT = /* glsl */ `
attribute vec4 aGlow; // how it is lit within, there (its hue and strength), and how much of that is its own light (soil: 0)
attribute vec4 aAt; // where it stands, and its size
attribute vec4 aWay; // which way it is turned (the sine and the cosine), how bright it is now, a chance of its own
varying vec3 vN;
varying vec4 vGlow;
varying float vLit;
varying vec3 vObj;
uniform float uWind;
${WONDER_VERT_GLSL}
void main() {
  vec3 p = position;
  float sway = 0.018 * p.y * p.y * (0.6 + 0.4 * uWind);
  p.x += sway * sin(uTime * 0.9 + aWay.w * 40.0 + p.z * 2.0);
  p.z += sway * cos(uTime * 0.73 + aWay.w * 30.0 + p.x * 2.0);
  p *= aAt.w * (1.0 + 0.02 * sin(uTime * 0.8 + aWay.w * 25.0) * aGlow.w);
  mat3 turn = mat3(aWay.y, 0.0, -aWay.x, 0.0, 1.0, 0.0, aWay.x, 0.0, aWay.y);
  vN = turn * normal;
  vGlow = aGlow;
  vLit = aWay.z;
  vObj = position;
  wonderLight(aAt.xyz + turn * p);
}
`;

export const GLOW_GROWTH_FRAG = /* glsl */ `
uniform vec3 uTone;
uniform vec3 uSkin;
uniform vec3 uSoil;
varying vec3 vN;
varying vec4 vGlow;
varying float vLit;
varying vec3 vObj;
${WONDER_FRAG_GLSL}
void main() {
  vec3 eye = normalize(uCamPos - vWorld), N = normalize(vN);
  if (dot(N, eye) < 0.0) N = -N;
  float grain = 0.8 + 0.4 * vnoise(vObj.xz * 23.0 + vObj.y * 9.0);
  float up = dot(vGlow.rgb, vec3(0.333));
  vec3 skin = mix(uSoil, uSkin * (0.55 + 0.6 * up), step(0.02, vGlow.w)) * grain;
  float f = max(dot(N, eye), 0.0);
  vec3 own = uTone * vGlow.w * up * (0.7 + 0.5 * (1.0 - f)) * vLit * grain;
  own += (vec3(1.0) - uTone) * 0.35 * own * own; // (whiter where it is brightest)
  gl_FragColor = wonderShade(skin, N, 0.5 * step(0.02, vGlow.w), own);
}
`;
