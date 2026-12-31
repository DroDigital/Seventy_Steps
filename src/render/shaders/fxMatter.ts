/**
 * What the sheets of a horror's blows share (docs/FX_FIDELITY.md; render/bodyTrails.ts, render/fxSheets.ts): the light that falls on thrown
 * matter (the sky's, the moon's, the lantern's, the lamps' and the flashes', whole on both its faces, for it is thin), and the picture's own
 * dither, by which a thing half gone lets every other pixel of what is behind it through and needs no sorting.
 */

import { LAMP_SLOTS, NOISE_GLSL, SPACE_GLSL } from './common';

/** For a vertex shader: `matterLight(p)`; with SPACE_GLSL (uTime, uSnap, displace, snap) and the noise. */
export const MATTER_VERT_GLSL = /* glsl */ `
${SPACE_GLSL}
${NOISE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform vec3 uLanternPos;
uniform vec3 uLanternColor;
uniform float uLanternRange;
uniform float uLanternDecay;
uniform vec4 uLamps[${LAMP_SLOTS}];
uniform vec3 uLampColors[${LAMP_SLOTS}];
float matterFalloff(float d, float range) {
  float x = clamp(d / max(range, 0.001), 0.0, 1.0);
  float win = 1.0 - x * x * x * x;
  return win * win / (1.0 + uLanternDecay * d * d);
}
vec3 matterLight(vec3 p) {
  vec3 near = uLanternColor * matterFalloff(length(uLanternPos - p), uLanternRange);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) if (uLamps[i].w > 0.0) near += uLampColors[i] * matterFalloff(length(uLamps[i].xyz - p), uLamps[i].w);
  near /= 1.0 + 0.55 * max(max(near.r, near.g), near.b);
  return uAmbient * 1.5 + uLightColor * uMoonRound * 0.8 + near * 0.8;
}
float matterFog(vec4 vp) {
  return clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
/** Nought at the lens, whole a few metres off: a wall of water that passes over the eye thins, and does not white the picture out. */
float matterNear(vec4 vp) {
  return smoothstep(1.5, 6.0, -vp.z);
}
`;

export const MATTER_FRAG_GLSL = /* glsl */ `
${NOISE_GLSL}
uniform vec3 uFogColor;
uniform float uFogAmount;
float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}
`;
