import { MOON_FACE } from '../../data/moonlight';

/**
 * The moon (2026-12-31; docs/SKIES.md): it was a white disc in every realm. The earth's has its seas where they are and the rays of its young craters; another has seas nobody here has
 * named; one is blotched like a fungus. Each is lit from one side as far as its age says, its dark part a breath over the sky. And what ice and drops of water in the air make of its
 * light: the halo of twenty-two degrees, the mock moons to either side at its height, a pillar over and under it, and the coloured rings close about it.
 */
export const SKY_MOON_GLSL = /* glsl */ `
uniform vec4 uMoonLook; // whose face, its age (radians), the halo, the corona
uniform vec4 uMoonMore; // the mock moons, the pillar, and (0, 0)
const vec4 SEAS[11] = vec4[11](vec4(-0.26, 0.5, 0.33, 0.29), vec4(0.29, 0.43, 0.2, 0.18), vec4(0.46, 0.13, 0.25, 0.2), vec4(0.8, 0.29, 0.1, 0.13), vec4(0.74, -0.08, 0.14, 0.2),
  vec4(0.55, -0.27, 0.11, 0.11), vec4(-0.2, -0.33, 0.24, 0.17), vec4(-0.58, -0.4, 0.13, 0.12), vec4(-0.66, 0.12, 0.26, 0.42), vec4(0.0, 0.83, 0.5, 0.06), vec4(0.06, 0.17, 0.1, 0.09));
// what of its light a place of the disc gives back (p: the disc, one across its half)
float moonGround(vec2 p) {
  float z = sqrt(max(1.0 - dot(p, p), 0.0));
  float rough = sn(p * 7.0 + 3.0, 1.0) - 0.5;
  float fine = sn(p * 17.0 + 9.0, 4.0) - 0.5;
  if (uMoonLook.x > 1.5) { // blotches, each with a paler rim
    float blot = 0.0;
    vec2 q = p * 3.1 / (0.6 + 0.4 * z);
    vec2 cell = floor(q);
    for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
      vec2 c = cell + vec2(float(i), float(j));
      vec2 at = c + 0.5 + 0.7 * (vec2(hash(vec3(c, 4.0)), hash(vec3(c, 9.0))) - 0.5);
      float r = 0.24 + 0.42 * hash(vec3(c, 2.0));
      float e = length(q - at) + 0.3 * rough;
      blot = max(blot, (1.0 - smoothstep(r * 0.72, r, e)) * (0.55 + 0.45 * hash(vec3(c, 6.0))));
      blot -= 0.22 * exp(-pow((e - r) / 0.07, 2.0));
    }
    return 0.92 - 0.44 * clamp(blot, -0.4, 1.0) + 0.14 * fine;
  }
  float sea = 0.0;
  if (uMoonLook.x > 0.5) {
    vec2 q = p * spun(0.6);
    float n = sf(q * 1.9 + vec2(2.0, 11.0) + 0.5 * rough, 6.0);
    sea = smoothstep(0.5, 0.6, n) * (0.8 + 0.5 * sn(q * 5.0, 2.0));
    float r = length(q - vec2(0.34, -0.42));
    float young = smoothstep(0.62, 0.9, sn(vec2(atan(q.y + 0.42, q.x - 0.34) * 3.2, 1.0), 8.0)) * exp(-r * 2.4) * step(0.07, r);
    return 0.95 - 0.5 * sea + 0.22 * young + 0.12 * fine - 0.14 * exp(-pow((r - 0.07) / 0.03, 2.0));
  }
  vec2 q = p * spun(0.35) + 0.09 * vec2(rough, fine);
  for (int i = 0; i < 11; i++) {
    vec2 e = (q - SEAS[i].xy) / SEAS[i].zw;
    sea = max(sea, 1.0 - smoothstep(0.75, 1.12, length(e)));
  }
  vec2 t = q - vec2(-0.14, -0.7);
  float ray = smoothstep(0.58, 0.86, sn(vec2(atan(t.y, t.x) * 3.0, 2.0), 3.0)) * exp(-length(t) * 1.7);
  float spots = exp(-dot(t, t) * 90.0) + 0.7 * exp(-dot(q - vec2(-0.33, 0.16), q - vec2(-0.33, 0.16)) * 120.0);
  return 0.92 - 0.5 * sea * (0.85 + 0.5 * fine) + 0.22 * ray * (1.0 - 0.5 * sea) + 0.18 * spots + 0.12 * fine;
}
// the disc in its light; dark: what its unlit part shows of itself
vec3 moonDisc(vec2 p, vec3 mc) {
  float r2 = min(dot(p, p), 1.0);
  vec3 n = vec3(p, sqrt(1.0 - r2));
  vec3 l = vec3(sin(uMoonLook.y), 0.18 * sin(uMoonLook.y), cos(uMoonLook.y));
  float day = smoothstep(-0.02, 0.32, dot(n, normalize(l)));
  float ground = pow(max(moonGround(p), 0.0), mix(${MOON_FACE.seas[0].toFixed(2)}, ${MOON_FACE.seas[1].toFixed(2)}, smoothstep(${MOON_FACE.from[0].toFixed(3)}, ${MOON_FACE.from[1].toFixed(3)}, uMoon))); // (her seas are dark on a great one, which shines; a small one is a lamp with a shadow on it)
  vec3 tone = mc * mix(vec3(1.0), vec3(1.04, 0.95, 0.82), uMoonLook.x > 1.5 ? 1.0 : 0.25);
  return tone * ground * (0.8 + 0.2 * n.z) * (0.045 + 0.955 * day);
}
// what the air makes of it: a: how far off the pixel lies, mr: its own half width, p: where, in its half widths, to the right and up
vec3 moonAir(vec3 d, vec3 m, float a, float mr, vec2 p, vec3 mc) {
  vec3 light = vec3(0.0);
  if (uMoonLook.w > 0.0) { // the corona: a pale blue-white disc of light with a tan edge, and one fainter round it
    float k = a / mr;
    vec3 first = mix(vec3(0.86, 0.95, 1.0), vec3(0.8, 0.5, 0.28), smoothstep(2.2, 4.0, k)) * smoothstep(4.9, 3.1, k) * 0.34;
    vec3 second = mix(vec3(0.5, 0.72, 0.78), vec3(0.62, 0.38, 0.26), smoothstep(5.6, 7.4, k)) * smoothstep(4.7, 6.0, k) * smoothstep(8.6, 7.0, k) * 0.13;
    light += (first + second) * mc * uMoonLook.w;
  }
  if (uMoonLook.z > 0.0 && a < 0.62) { // the halo: sharp and a little red within, going off softly to blue without
    float x = a - 0.384;
    float thin = 0.72 + 0.56 * sn(p * 0.32 + uTime * 0.01, 5.0); // the ice is not alike all round
    vec3 ring = mix(vec3(1.0, 0.8, 0.62), vec3(0.78, 0.88, 1.0), smoothstep(-0.008, 0.03, x)) * smoothstep(-0.016, 0.0, x) * exp(-max(x, 0.0) * 21.0);
    light += ring * mc * 0.2 * thin * uMoonLook.z * smoothstep(-0.02, 0.12, d.y);
    light -= vec3(0.018) * smoothstep(0.37, 0.2, a) * uMoonLook.z; // and the sky within it darker than without
  }
  if (uMoonMore.x > 0.0) {
    float level = (d.y - m.y) / 0.02;
    float along = abs(p.x * mr) - 0.392;
    float dog = exp(-level * level) * (exp(-pow(along / 0.014, 2.0)) + 0.42 * smoothstep(0.0, 0.01, along) * exp(-max(along, 0.0) * 11.0));
    light += mix(vec3(1.0, 0.72, 0.5), vec3(0.9, 0.95, 1.0), smoothstep(-0.012, 0.012, along)) * mc * dog * 0.6 * uMoonMore.x * step(a, 0.9);
    light += mc * 0.05 * uMoonMore.x * exp(-level * level * 2.0) * smoothstep(1.5, 0.2, a); // the level circle that joins them
  }
  if (uMoonMore.y > 0.0) light += mc * 0.22 * uMoonMore.y * exp(-pow(p.x * mr / 0.017, 2.0)) * exp(-abs(p.y * mr) * 5.5) * (0.7 + 0.6 * sn(vec2(p.y * 1.3, uTime * 0.05), 2.0));
  return light;
}
`;
