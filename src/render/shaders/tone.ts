/**
 * The picture's highlights (2026-12-12; docs/DECISIONS.md): the world is drawn into a target that holds more than white, and this is how the
 * brightest of it comes back to the screen. Up to `HDR.knee` a colour is as drawn, so nothing authored before is moved; past it the pixel is
 * scaled down by its brightest channel along a soft shoulder, so a wall in lamplight is a bright warm wall and not a patch clipped to cream;
 * and only a light's own core, several times white, loses its hue toward white. The post pass tones every scene sample before it is graded, and
 * the world shader asks the same curve what brightness a pixel will be graded at (shaders/lightKeep.ts). Pure GLSL and its mirror in TypeScript.
 */

import { HDR } from '../../data/fxTuning';

const f = (n: number): string => n.toFixed(4);

export const TONE_GLSL = /* glsl */ `
// What an HDR colour is multiplied by to come within the screen's white: 1 below the knee.
float toneScale(vec3 c) {
  float p = max(max(c.r, c.g), c.b);
  if (p <= ${f(HDR.knee)}) return 1.0;
  float over = (p - ${f(HDR.knee)}) / ${f(1 - HDR.knee)};
  return (${f(HDR.knee)} + ${f(1 - HDR.knee)} * (1.0 - exp(-over * ${f(HDR.rate)}))) / p;
}

// The colour as shown: scaled within white, its hue kept, and a light's core blanched.
vec3 toneMap(vec3 c) {
  float p = max(max(c.r, c.g), c.b);
  vec3 t = c * toneScale(c);
  float hot = smoothstep(${f(HDR.white[0])}, ${f(HDR.white[1])}, p) * ${f(HDR.blanch)};
  return mix(t, vec3(max(max(t.r, t.g), t.b)), hot);
}
`;

/** `toneScale`, in TypeScript (the tests and the palette read it). */
export function toneScale(peak: number): number {
  if (peak <= HDR.knee) return 1;
  const over = (peak - HDR.knee) / (1 - HDR.knee);
  return (HDR.knee + (1 - HDR.knee) * (1 - Math.exp(-over * HDR.rate))) / peak;
}
