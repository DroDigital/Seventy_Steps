/**
 * What stands between a point and the sky the rain falls from (2026-12-31; docs/RAIN.md): read out of the map that render/rainShelter.ts draws along the
 * rain's own slant. The drops stop at it, the landings are lifted onto it, the eaves drip where it falls away, and the ground under it is dry. For either stage.
 */

import { RAIN } from '../../data/rainTuning';

const f = (x: number): string => x.toFixed(5);
const S = RAIN.shelter;

export const SHELTER_GLSL = /* glsl */ `
uniform sampler2D uShelterMap; // the depth of the first thing the rain meets
uniform mat4 uShelterMat; // from the world into it, 0..1
uniform vec4 uShelter; // whether there is one (0: open everywhere), and the way the rain falls (a unit vector)

// The metres, up the rain's own way, from p to the topmost thing that keeps it off; 0: none does.
float shelterOver(vec3 p) {
  if (uShelter.x < 0.5) return 0.0;
  vec3 at = (uShelterMat * vec4(p, 1.0)).xyz;
  if (any(lessThan(at, vec3(0.002))) || any(greaterThan(at, vec3(0.998)))) return 0.0;
  float over = (at.z - textureLod(uShelterMap, at.xy, 0.0).r) * ${f(S.depth - 1)};
  return over > ${f(S.over)} ? over : 0.0;
}

// How open the ground at p is to the rain, 0..1, over a hand's breadth at a roof's edge.
float openSky(vec3 p) {
  if (uShelter.x < 0.5) return 1.0;
  vec3 at = (uShelterMat * vec4(p, 1.0)).xyz;
  if (any(lessThan(at, vec3(0.002))) || any(greaterThan(at, vec3(0.998)))) return 1.0;
  vec2 q = at.xy * ${f(S.size)} - 0.5;
  ivec2 c = ivec2(floor(q));
  vec2 k = q - floor(q);
  float under = at.z - ${f(S.over / (S.depth - 1))};
  vec4 open = step(vec4(under), vec4(texelFetch(uShelterMap, c, 0).r, texelFetch(uShelterMap, c + ivec2(1, 0), 0).r, texelFetch(uShelterMap, c + ivec2(0, 1), 0).r, texelFetch(uShelterMap, c + ivec2(1, 1), 0).r));
  float edge = smoothstep(0.0, 0.06, min(min(at.x, at.y), min(1.0 - at.x, 1.0 - at.y))); // (it ends before the map does)
  return mix(1.0, mix(mix(open.x, open.y, k.x), mix(open.z, open.w, k.x), k.y), edge);
}
`;
