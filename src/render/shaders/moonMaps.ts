/** Shared coordinates and cascade fades for opaque surfaces and the air between them. */
export const MOON_MAPS = /* glsl */ `
#ifndef MOON_MAPS
#define MOON_MAPS
uniform highp sampler2DShadow uShadowMap;
uniform mat4 uShadowMat;
uniform vec4 uShadow; // strength, texel, depth bias, normal offset (m)
uniform highp sampler2DShadow uShadowFarMap;
uniform mat4 uShadowFarMat;
uniform vec4 uShadowFar;

float cascadeWeight(vec3 c, float start) {
  vec2 edge = abs(c.xy * 2.0 - 1.0);
  if (c.z <= 0.0 || c.z >= 1.0) return 0.0;
  return 1.0 - smoothstep(start, 0.98, max(edge.x, edge.y));
}
#endif
`;
