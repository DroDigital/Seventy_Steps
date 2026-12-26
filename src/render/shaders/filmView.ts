/** What every pass over a film's picture reads by (2026-12-26; render/film/filmPass.ts): where a pixel stands before the lens, and the light in the measure light adds up in. Pure GLSL. */

export const VIEW_VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** `metres(uv)`: how far before the lens; `viewAt(uv)`: where, in its own frame. */
export const VIEW_GLSL = /* glsl */ `
uniform sampler2D tDepth;
uniform vec2 uRes;
uniform mat4 uProjInv;
vec3 viewAt(vec2 uv) {
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, texture(tDepth, uv).r * 2.0 - 1.0, 1.0);
  return v.xyz / v.w;
}
float metres(vec2 uv) {
  return -viewAt(uv).z;
}
`;

/** The game's colours are the screen's own from end to end. Light is added up, spread by a lens and thrown back by a wall in the measure it has in the world: about their square. */
export const LIGHT_GLSL = /* glsl */ `
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
vec3 lightOf(vec3 c) { return c * c; }
vec3 shownOf(vec3 c) { return sqrt(max(c, 0.0)); }
`;

export const HASH_GLSL = /* glsl */ `
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
`;
