/**
 * The noise the sky's forms are cut from (2026-12-31; docs/SKIES.md): octaves of the mist's own lattice (render/mistNoise.ts), one look at a texture each where a hashed one took eight sines.
 * Everything here and in the forms can be asked by a vertex shader too (render/starField.ts: how much cloud lies before a star), so nothing takes a derivative.
 */
export const SKY_NOISE_GLSL = /* glsl */ `
float sn(vec2 p, float z) { return fogNoise(vec3(p, z)); }
float sf(vec2 p, float z) {
  return 0.5 * fogNoise(vec3(p, z)) + 0.27 * fogNoise(vec3(p * 2.13 + 5.2, z + 3.7)) + 0.15 * fogNoise(vec3(p * 4.41 + 1.3, z + 7.1)) + 0.08 * fogNoise(vec3(p * 9.1 + 8.1, z + 12.3));
}
mat2 spun(float a) { float c = cos(a); float s = sin(a); return mat2(c, s, -s, c); }
float turnTo(float a, float b) { return atan(sin(a - b), cos(a - b)); } // from bearing b to bearing a, the short way
`;
