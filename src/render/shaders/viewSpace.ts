/**
 * A picture's points in the lens's own space, for what works on the picture once it is drawn (the shadows at things' feet: shaders/grounding.ts;
 * wet ground: shaders/wetReflect.ts; a petrifying gaze: shaders/stoneGaze.ts): a pixel's point from the scene's depth, and the way its surface
 * faces. Needs, before it: tDepth, uProjInv and uRes.
 */

export const VIEW_SPACE_GLSL = /* glsl */ `
uniform mat4 uProj; // the camera's view to clip, and the world to its view
uniform mat4 uView;

vec3 contactView(vec2 uv, float d) {
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return v.xyz / v.w;
}

// The surface's normal at p (view space) from the depth about it. Of the two neighbours on an axis the one that lies on p's own surface is
// taken: a flat surface's depth is a straight line across the picture, so the line through a neighbour and the one past it says which side p
// belongs to. (The nearer neighbour was taken, 2026-12-27: where a floor is seen aslant, the bottom of a hole in it is as near as the floor is.)
vec3 contactNormal(vec2 uv, vec3 p) {
  vec2 px = 1.0 / uRes;
  float c = textureLod(tDepth, uv, 0.0).r;
  vec2 l = vec2(textureLod(tDepth, uv - vec2(px.x, 0.0), 0.0).r, textureLod(tDepth, uv - vec2(2.0 * px.x, 0.0), 0.0).r);
  vec2 r = vec2(textureLod(tDepth, uv + vec2(px.x, 0.0), 0.0).r, textureLod(tDepth, uv + vec2(2.0 * px.x, 0.0), 0.0).r);
  vec2 d = vec2(textureLod(tDepth, uv - vec2(0.0, px.y), 0.0).r, textureLod(tDepth, uv - vec2(0.0, 2.0 * px.y), 0.0).r);
  vec2 u = vec2(textureLod(tDepth, uv + vec2(0.0, px.y), 0.0).r, textureLod(tDepth, uv + vec2(0.0, 2.0 * px.y), 0.0).r);
  vec4 miss = abs(vec4(2.0 * l.x - l.y, 2.0 * r.x - r.y, 2.0 * d.x - d.y, 2.0 * u.x - u.y) - c) + vec4(lessThan(vec4(uv, 1.0 - uv).xzyw, 2.0 * px.xxyy)); // (past the picture's rim there is no neighbour)
  vec3 dx = miss.y < miss.x ? contactView(uv + vec2(px.x, 0.0), r.x) - p : p - contactView(uv - vec2(px.x, 0.0), l.x);
  vec3 dy = miss.w < miss.z ? contactView(uv + vec2(0.0, px.y), u.x) - p : p - contactView(uv - vec2(0.0, px.y), d.x);
  vec3 normal = cross(dx, dy);
  vec3 n = dot(normal, normal) > 1e-18 ? normalize(normal) : normalize(-p);
  return dot(n, p) > 0.0 ? -n : n; // (toward the lens)
}
`;
