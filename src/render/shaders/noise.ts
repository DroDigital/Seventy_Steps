/** The hash and the value noise that the game's shaders share. On its own, for the water under the title and between two places is drawn in a worker that loads nothing of the world's (render/deep). */
export const NOISE_GLSL = /* glsl */ `
float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
`;

/** The same in whole numbers (2026-12-31): world/shaderNoise.ts cellHash and cellNoise, to the bit, on any card and in either stage. For what must be agreed on: where water stands, where a drop falls. */
export const CELL_GLSL = /* glsl */ `
#ifndef CELL_HASH
#define CELL_HASH
float cellHash(ivec2 c, int k) {
  highp uint h = uint(c.x) * 1597334677u + uint(c.y) * 3812015801u + uint(k) * 2798796415u;
  h = (h ^ (h >> 15)) * 2246822519u;
  h = (h ^ (h >> 13)) * 3266489917u;
  return float((h ^ (h >> 16)) >> 8) / 16777216.0;
}
float cellNoise(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = p - floor(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(cellHash(i, 0), cellHash(i + ivec2(1, 0), 0), u.x), mix(cellHash(i + ivec2(0, 1), 0), cellHash(i + ivec2(1, 1), 0), u.x), u.y);
}
#endif
`;
