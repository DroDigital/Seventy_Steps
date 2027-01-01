/**
 * The noise the sky's forms are cut from (2026-12-31; docs/SKIES.md): octaves of the mist's own lattice (render/mistNoise.ts), one look at a texture each where a hashed one took eight sines.
 * Everything here and in the forms can be asked by a vertex shader too (render/starField.ts: how much cloud lies before a star), so nothing takes a derivative.
 */
export const SKY_NOISE_GLSL = /* glsl */ `
float sn(vec2 p, float z) { return fogNoise(vec3(p, z)); }
float sf(vec2 p, float z) {
  return 0.5 * fogNoise(vec3(p, z)) + 0.27 * fogNoise(vec3(p * 2.13 + 5.2, z + 3.7)) + 0.15 * fogNoise(vec3(p * 4.41 + 1.3, z + 7.1)) + 0.08 * fogNoise(vec3(p * 9.1 + 8.1, z + 12.3));
}
// the same of a place in space: asked by the direction itself, it has no seam where the bearing runs out
float sf3(vec3 p) {
  return 0.5 * fogNoise(p) + 0.27 * fogNoise(p * 2.13 + 5.2) + 0.15 * fogNoise(p * 4.41 + 1.3) + 0.08 * fogNoise(p * 9.1 + 8.1);
}
// Stars too many to be told: in each cell of a plane one spark at the most, as often as dens says. (p: in cells, px: how many of them a pixel spans)
float sparks(vec2 p, float dens, float px, float seed) {
  vec2 c = floor(p);
  float h = hash(vec3(c, seed));
  if (h >= dens) return 0.0;
  vec2 at = 0.5 + 0.4 * (vec2(hash(vec3(c, seed + 1.7)), hash(vec3(c, seed + 3.1))) - 0.5);
  float wide = max(px * 0.62, 0.1);
  float own = h / dens; // (a chance of its own, now that it is one)
  return (0.25 + 0.75 * own * own * own) * (1.0 - smoothstep(wide * 0.45, wide * 1.45, length(p - c - at)));
}
mat2 spun(float a) { float c = cos(a); float s = sin(a); return mat2(c, s, -s, c); }
float turnTo(float a, float b) { return atan(sin(a - b), cos(a - b)); } // from bearing b to bearing a, the short way
`;
