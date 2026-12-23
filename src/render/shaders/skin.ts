export const SKIN_HEADER = 32;
export const SKIN_BONE = { plain: 2, swollen: 4 };
export const SKIN_BLEND = /* glsl */ `
vec3 skinTurn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

/** One bone's share of a vertex: as a matrix would carry it (lp, ln), and into the dual quaternion (b0 its turn, be its place). */
#ifdef SKIN_SCALES
#define SKIN_STEP ${SKIN_BONE.swollen}
#else
#define SKIN_STEP ${SKIN_BONE.plain}
#endif
void skinBone(float bone, int row, float w, vec3 p, vec3 n, inout vec4 b0, inout vec4 be, inout vec3 lp, inout vec3 ln, inout float size, inout vec4 sp, inout vec3 sn) {
  int x = ${SKIN_HEADER} + int(bone + 0.5) * SKIN_STEP;
  vec4 q = texelFetch(uBones, ivec2(x, row), 0);
  vec4 t = texelFetch(uBones, ivec2(x + 1, row), 0);
  size = t.w;
#ifdef SKIN_SCALES
  vec3 sw = texelFetch(uBones, ivec2(x + 2, row), 0).xyz; // its swell about its joint, along the rest axes
  p = sw * p + texelFetch(uBones, ivec2(x + 3, row), 0).xyz;
  n = n / max(abs(sw), vec3(1e-3)); // (a normal goes by the swell's inverse)
  sp += vec4(w * p, w);
  sn += w * n;
#endif
  lp += w * (t.w * skinTurn(q, p) + t.xyz);
  ln += w * skinTurn(q, n);
  if (dot(q, b0) < 0.0) q = -q; // the same turn by its nearer sign
  vec3 at = t.xyz / t.w;
  b0 += w * q;
  be += w * 0.5 * vec4(at * q.w + cross(at, q.xyz), -dot(at, q.xyz));
}

#ifdef FIGURE_FORM
vec4 skinnedTurn; // the turn its bones came to, for the page of forms (shaders/playerShade.ts)
#endif
/** A vertex from its bones, measured from the body's place: dual of the way by dual quaternions. */
void skinBlend(vec3 p, vec3 n, int row, vec4 index, vec4 weight, float dual, out vec3 at, out vec3 nrm) {
  vec4 b0 = vec4(0.0), be = vec4(0.0);
  vec3 lp = vec3(0.0), ln = vec3(0.0);
  float size = 1.0;
  vec4 sp = vec4(0.0);
  vec3 sn = vec3(0.0);
  skinBone(index.x, row, weight.x, p, n, b0, be, lp, ln, size, sp, sn);
  if (weight.y > 0.0) skinBone(index.y, row, weight.y, p, n, b0, be, lp, ln, size, sp, sn);
  if (weight.z > 0.0) skinBone(index.z, row, weight.z, p, n, b0, be, lp, ln, size, sp, sn);
  if (weight.w > 0.0) skinBone(index.w, row, weight.w, p, n, b0, be, lp, ln, size, sp, sn);
  float len = max(length(b0), 1e-5);
  b0 /= len; be /= len;
#ifdef FIGURE_FORM
  skinnedTurn = b0;
#endif
#ifdef SKIN_SCALES
  p = sp.xyz / max(sp.w, 1e-5); // (the dual quaternions turn the point swollen as its bones swell it, blended: tools/creatures/scales.py pre)
  n = sn;
#endif
  vec3 dp = size * (skinTurn(b0, p) + 2.0 * (b0.w * be.xyz - be.w * b0.xyz + cross(b0.xyz, be.xyz)));
  at = mix(lp, dp, dual);
  nrm = normalize(mix(ln, skinTurn(b0, n), dual));
}
`;
