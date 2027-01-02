/**
 * Cloth that was laid ahead of time, where it is drawn (2026-12-27; render/film/clothNet.ts, filmCloth.ts): the points of its nets are a small picture, a row of a net to a row of it, and
 * every corner knows where on its net it lies, how far it stands off the cloth there and which way it faces. The smooth surface through the points (a cubic B-spline) is worked out here,
 * so that a room full of people costs the machine some thousand numbers a frame. A whole coat (CLOTH_FACES; render/film/clothFaces.ts, wornCoat.ts) has no rows: every corner knows the four points of the
 * mesh it lies on, and the surface over that is rounded by the way they look. The vertex stage alone.
 */

export const CLOTH_VERT = /* glsl */ `
#ifdef CLOTH_FACES
attribute vec4 aFace; // the four points of its mesh
#endif
attribute vec4 aCloth; // where on its net: across, along (in points, the rim's with them); the row of uCloth its net begins at; how much of it is skin yet (1: no cloth)
attribute vec4 aOff; // off the cloth: across it, along it, out of it; and how far out from the middle of a sleeve it lies (1: on its cloth)
attribute vec3 aWay; // the way it faces, in the same frame
uniform highp sampler2D uCloth; // the points, in the frame of whoever wears them; last in each row, its middle
vec3 clothSure(vec3 v, vec3 other) { // (where a mesh was laid into a sharp fold its corners may look away from each other, or lie on each other: no way at all, and whatever mirrored it was as bright as the sun)
  float l = dot(v, v);
  return l > 1e-10 ? v * inversesqrt(l) : other;
}
#ifdef CLOTH_FACES
vec4 clothPoint(float n) {
  int wide = textureSize(uCloth, 0).x, at = int(n + 0.5);
  return texelFetch(uCloth, ivec2(at % wide, at / wide), 0);
}
vec3 clothLooks(float told) { // (clothFaces.ts paged)
  float x = floor(told / 4096.0);
  vec2 o = vec2(x, told - x * 4096.0) / 2047.5 - 1.0;
  vec3 n = vec3(o, 1.0 - abs(o.x) - abs(o.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.y < 0.0 ? -1.0 : 1.0);
  return normalize(n);
}
void clothPlace(out vec3 clothAt, out vec3 clothWay) { // (clothFaces.ts surface)
  vec2 f = aCloth.xy, g = 1.0 - f;
  vec4 w = vec4(g.x * g.y, f.x * g.y, f.x * f.y, g.x * f.y);
  vec4 a = clothPoint(aFace.x), b = clothPoint(aFace.y), c = clothPoint(aFace.z), d = clothPoint(aFace.w);
  vec3 na = clothLooks(a.w), nb = clothLooks(b.w), nc = clothLooks(c.w), nd = clothLooks(d.w);
  vec3 flat_ = a.xyz * w.x + b.xyz * w.y + c.xyz * w.z + d.xyz * w.w;
  vec3 over = na * dot(flat_ - a.xyz, na) * w.x + nb * dot(flat_ - b.xyz, nb) * w.y + nc * dot(flat_ - c.xyz, nc) * w.z + nd * dot(flat_ - d.xyz, nd) * w.w;
  vec3 face = clothSure(na * w.x + nb * w.y + nc * w.z + nd * w.w, na);
  vec3 weft = b.xyz + c.xyz - a.xyz - d.xyz;
  vec3 side = clothSure(weft - face * dot(weft, face), normalize(cross(face, abs(face.y) < 0.7 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)))), up = cross(face, side);
  clothAt = flat_ - 0.75 * over + side * aOff.x + up * aOff.y + face * aOff.z;
  clothWay = side * aWay.x + up * aWay.y + face * aWay.z;
}
#else
void clothPlace(out vec3 clothAt, out vec3 clothWay) {
  ivec2 i = ivec2(floor(aCloth.xy));
  vec2 f = aCloth.xy - vec2(i), g = 1.0 - f;
  i.y += int(aCloth.z + 0.5);
  vec4 across = vec4(g.x * g.x * g.x, (3.0 * f.x - 6.0) * f.x * f.x + 4.0, ((3.0 - 3.0 * f.x) * f.x + 3.0) * f.x + 1.0, f.x * f.x * f.x) / 6.0;
  vec4 along = vec4(g.y * g.y * g.y, (3.0 * f.y - 6.0) * f.y * f.y + 4.0, ((3.0 - 3.0 * f.y) * f.y + 3.0) * f.y + 1.0, f.y * f.y * f.y) / 6.0;
  vec4 leans = vec4(-g.x * g.x, (3.0 * f.x - 4.0) * f.x, (2.0 - 3.0 * f.x) * f.x + 1.0, f.x * f.x) / 2.0;
  vec4 climbs = vec4(-g.y * g.y, (3.0 * f.y - 4.0) * f.y, (2.0 - 3.0 * f.y) * f.y + 1.0, f.y * f.y) / 2.0;
  vec3 place = vec3(0.0), weft = vec3(0.0), warp = vec3(0.0);
  for (int j = 0; j < 4; j++) {
    vec3 a = texelFetch(uCloth, i + ivec2(0, j), 0).xyz, b = texelFetch(uCloth, i + ivec2(1, j), 0).xyz;
    vec3 c = texelFetch(uCloth, i + ivec2(2, j), 0).xyz, d = texelFetch(uCloth, i + ivec2(3, j), 0).xyz;
    vec3 row = a * across.x + b * across.y + c * across.z + d * across.w;
    place += along[j] * row;
    weft += along[j] * (a * leans.x + b * leans.y + c * leans.z + d * leans.w);
    warp += climbs[j] * row;
  }
  vec3 face = normalize(cross(weft, warp)), up = normalize(warp), side = cross(up, face);
  clothAt = place + side * aOff.x + up * aOff.y + face * aOff.z;
  if (aOff.w < 1.0) {
    vec3 middle = vec3(0.0);
    int last = textureSize(uCloth, 0).x - 1;
    for (int j = 0; j < 4; j++) middle += along[j] * texelFetch(uCloth, ivec2(last, i.y + j), 0).xyz;
    clothAt = middle + (place - middle) * aOff.w;
  }
  clothWay = side * aWay.x + up * aWay.y + face * aWay.z;
}
#endif
`;
