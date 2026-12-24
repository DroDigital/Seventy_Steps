/**
 * Screen-space diffuse transport. A nearby surface above the receiver's tangent plane blocks
 * skylight (SSAO) and returns some of its own radiance (one bounce of SSGI). Both use the same
 * spiral of visible samples. Work in view metres so a tilt of the camera cannot shade a flat floor.
 */
export const INDIRECT_GLSL = /* glsl */ `
uniform vec3 uAo; // strength, radius, far fade
uniform vec2 uGi; // bounce gain, radius

// rgb: reflected light, alpha: ambient visibility. Skip the sky and never spread the Colour.
vec4 indirectLight(vec2 uv, vec3 p, vec3 n, float jitter, bool person) {
  vec4 clear = vec4(0.0, 0.0, 0.0, 1.0);
  if (-p.z >= uAo.z || (uAo.x <= 0.0 && uGi.x <= 0.0)) return clear;
  float fade = 1.0 - smoothstep(0.55 * uAo.z, uAo.z, -p.z);
  float scale = 0.5 * uRes.y * uProj[1][1] / max(-p.z, 0.001);
  float radius = clamp(max(uAo.y, uGi.y) * scale, 2.0, 0.075 * uRes.y);
  float occ = 0.0;
  vec3 bounce = vec3(0.0);
  const int taps = 12;
  float angle = jitter * 2.39996;
  vec2 axis = vec2(cos(angle), sin(angle));
  for (int i = 0; i < taps; ++i) {
    float f = (float(i) + 0.5) / float(taps);
    vec2 s = (floor(uv * uRes + axis * (1.0 + f * radius)) + 0.5) / uRes;
    axis = mat2(-0.73737, 0.67549, -0.67549, -0.73737) * axis;
    if (any(lessThan(s, vec2(0.0))) || any(greaterThan(s, vec2(1.0)))) continue;
    float ds = texture(tDepth, s).r;
    if (ds >= 0.99999) continue;
    vec4 source = texture(tScene, s);
    if (source.a > 1.5) continue; // a flame: no body stands there, and it lights by its own lamp (render/flames.ts FLAME_MARK)
    vec3 q = contactView(s, ds);
    vec3 delta = q - p;
    float dist = max(length(delta), 0.001);
    float cosine = max(0.0, (dot(n, delta) - 0.012) / dist - 0.06);
    occ += cosine * (1.0 - smoothstep(0.3 * uAo.y, uAo.y, dist));
    if (person || uGi.x <= 0.0 || cosine <= 0.0 || dist >= uGi.y) continue;
    if (source.a < 0.9) continue;
    // Reject a sample hidden by intervening geometry. Perspective-correct midpoint.
    vec3 mid = 0.5 * (p + q);
    vec2 m = (uv * p.z + s * q.z) / (p.z + q.z);
    if (contactView(m, texture(tDepth, m).r).z > mid.z + 0.04 + 0.12 * dist) continue;
    float facing = max(0.0, dot(contactNormal(s, q), -delta) / dist);
    float weight = cosine * facing * (1.0 - smoothstep(0.0, uGi.y, dist));
    bounce += toneMap(source.rgb) * weight;
  }
  float share = fade / float(taps);
  float ao = clamp(2.0 * occ * share, 0.0, 1.0);
  return vec4(bounce * (uGi.x * share), 1.0 - uAo.x * ao * (person ? 0.4 : 1.0));
}
`;
