/** How a water's face throws back a light (2026-12-23, of shaders/water.ts; 2026-12-31: a puddle's too, shaders/puddle.ts). */
export const GLITTER_GLSL = /* glsl */ `
// How brightly a surface of mean normal n, its slopes spread by s2, throws a light at direction l to the eye at direction v:
// the share of its facets turned to do it, by how much of a mirror each is there.
float glitter(vec3 v, vec3 n, vec3 l, float s2) {
  vec3 h = v + l;
  if (h.y <= 0.001) return 0.0;
  vec2 z = h.xz / h.y - n.xz / n.y;
  float d = exp(-dot(z, z) / (2.0 * s2)) / (6.28318 * s2);
  float graze = 1.0 - clamp(dot(normalize(h), v), 0.0, 1.0);
  return d * (0.02 + 0.98 * pow(graze, 5.0)) / (4.0 * max(dot(n, v), 0.12));
}
vec3 heldGlitter(vec3 c, float most) {
  return c / (1.0 + max(max(c.r, c.g), c.b) / most);
}
`;
