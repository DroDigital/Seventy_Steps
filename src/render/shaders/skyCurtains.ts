/**
 * The aurora (docs/SKIES.md): it was a smear in a box low in the north; then a sheet met with the eye's line, which had an outline and hung in the air like cloth. It is light, and it is made of rays (2027-01-01,
 * asked): a winding band of soft shafts, no two alike, each a bundle of three to eight fine rays about a bright heart, here crowded, there nearly out, so that the plain sky or only the faintest sheet is seen
 * between. They wander along the band, come up and die down. Their feet are ragged, each at its own height, with a narrow hem in another colour; upward they have no end, they thin into the stars. They all
 * point to the magnetic zenith, a little way from the true one, so that overhead they are a crown.
 * And beams: light that comes down out of a sky in directions that do not agree.
 */
export const SKY_CURTAINS_GLSL = /* glsl */ `
uniform vec3 uCurtainLow;
uniform vec3 uCurtainHigh;
uniform vec3 uCurtainHem;
uniform vec4 uBands[3]; // each band: the bearing of its middle, half its length, how high its feet stand (radians), and its strength
uniform vec3 uRays; // how broad its rays are (1: as thin as they come), how tall (radians to a third of their light), how quick
uniform float uBeams;
#define SHAFT_GAP 0.15
#define SHAFT_TAPS 6
#define SHAFT_REACH 0.36
// where the rays point, and the bearings about it
const vec3 POLE_UP = vec3(-0.1037, 0.9686, -0.2261);
const vec3 POLE_ON = vec3(-0.0241, 0.2248, 0.9741);
const vec3 POLE_BY = vec3(0.9943, 0.1064, 0.0);
// how far the band has wound to one side at s along it, and how its feet rise and sink with that
vec2 windAt(float s, float t, float c) {
  float side = 0.1 * sin(s * 2.7 + t * 0.031 + c * 2.1) + 0.05 * sin(s * 6.3 - t * 0.047 + c * 4.7);
  return vec2(side, 0.15 * sin(s * 1.9 + t * 0.009 + c * 3.0) + 0.07 * sin(s * 4.3 - t * 0.017 + c));
}
vec3 curtains(vec3 d, float t) {
  float high = dot(d, POLE_UP);
  float el = asin(clamp(high, -1.0, 1.0));
  float r = sqrt(max(1.0 - high * high, 1e-4));
  float az = atan(dot(d, POLE_BY), dot(d, POLE_ON));
  float px = 0.75 * skyPx / max(r, 0.08);
  float close = 1.0 / max(r, 0.22); // near the zenith a ray is as broad as anywhere, and the bearing it covers is more
  float q = t * uRays.z;
  vec3 light = vec3(0.0);
  for (int b = 0; b < 3; b++) {
    vec4 B = uBands[b];
    if (B.w <= 0.0 || el < B.z - 0.55) continue;
    float x = turnTo(az, B.x);
    if (abs(x) > B.y + SHAFT_REACH) continue;
    float c = float(b) + B.x;
    float drift = q * (b == 1 ? -0.0042 : 0.0055); // they go along the band, the second's the other way
    float k0 = floor((x - SHAFT_REACH - drift) / SHAFT_GAP);
    for (int j = 0; j < SHAFT_TAPS; j++) {
      float k = k0 + float(j);
      float h = hash(vec3(k, c, 1.0));
      float h2 = fract(h * 61.7);
      float h3 = fract(h * 437.3);
      float h4 = fract(h * 2917.1);
      float s = (k + 0.95 * h) * SHAFT_GAP + drift;
      float ends = smoothstep(SHAFT_REACH, SHAFT_REACH * 0.7, abs(s - x)) * smoothstep(B.y, B.y * 0.6, abs(s)) * B.w;
      if (ends < 0.002) continue;
      vec2 wind = windAt(s, q, c);
      float foot = el - B.z - wind.y - 0.15 * (h3 - 0.5); // over the shaft's feet
      if (foot < -0.3) continue;
      float mid = s + wind.x - x;
      float lit = smoothstep(0.3, 0.8, 0.45 * h2 + 0.65 * sn(vec2(s * 1.6 - q * 0.013, c * 7.0), 3.0 + q * 0.012)); // some are all but out
      lit *= 0.6 + 0.4 * sin(q * (0.07 + 0.12 * h4) + h * 50.0);
      float up = max(foot, 0.0);
      float tall = uRays.y * (0.45 + 0.75 * h3) * (h4 > 0.8 ? 1.9 : 1.0); // one in five goes up twice as far
      vec3 tint = mix(uCurtainLow, uCurtainHigh, smoothstep(0.05, 1.1, up / tall));
      float fade = exp(-up / tall);
      float near = mid / (0.1 * close);
      light += ends * 0.14 * (0.35 + 0.65 * lit) * exp(-near * near) * smoothstep(-0.2, 0.16, foot) * fade * tint; // the faint sheet
      float wide = (0.016 + 0.062 * h2 * h2) * mix(1.0, uRays.x, 0.5) * close;
      float off = mid / wide;
      if (lit < 0.01 || abs(off) > 2.6) continue;
      float body = exp(-off * off);
      float hung = foot - 0.05 * min(off * off, 4.0); // the soft body of it ends round
      float shaft = body * smoothstep(-0.16, 0.15, hung) * fade;
      float hem = 0.17 * body * smoothstep(-0.14, -0.02, hung) * exp(-max(hung + 0.02, 0.0) / 0.09);
      float fine = 0.0;
      float many = 3.0 + floor(5.99 * fract(h * 911.3));
      for (int i = 0; i < 8; i++) {
        if (float(i) >= many) break;
        float g = hash(vec3(k, c, 2.0 + float(i)));
        float g2 = fract(g * 71.3);
        float g3 = fract(g * 523.9);
        float g4 = fract(g * 3301.7);
        float at = 2.0 * g - 1.0;
        float thin = (mid + at * wide * 1.3 + 0.006 * sin(q * (0.05 + 0.09 * g2) + g3 * 40.0)) / max((0.003 + 0.012 * g2 * g2) * uRays.x * close, px);
        if (abs(thin) > 3.0) continue;
        float own = (0.15 + 0.85 * g4 * (0.5 + 0.5 * sin(q * (0.18 + 0.5 * g3) + g4 * 43.0))) * exp(-1.2 * at * at - thin * thin); // brightest at the heart; it flickers
        float reach = tall * (0.45 + 0.9 * g3 * g3);
        float over = foot - 0.28 * reach * (g4 - 0.4); // and each has its own foot
        own *= smoothstep(-0.06, 0.05, over);
        fine += own * exp(-max(over, 0.0) / reach);
        hem += 0.45 * own * exp(-max(over, 0.0) / 0.045);
      }
      light += ends * lit * ((0.52 * shaft + 0.8 * fine) * tint + hem * uCurtainHem);
    }
  }
  light *= smoothstep(0.02, 0.14, d.y) * mix(0.3, 1.0, smoothstep(0.03, 0.4, r)); // none of them comes to the zenith itself
  return light / (1.0 + 0.5 * max(light.r, max(light.g, light.b)));
}
// Beams: each from its own side, across one another, soft all along; they feel their way about, and come and go.
const vec4 BEAM_FROM[7] = vec4[7](vec4(0.35, 1.25, 0.06, 1.0), vec4(-1.15, 0.95, 0.045, 0.8), vec4(2.3, 1.05, 0.07, 0.9), vec4(-2.6, 0.8, 0.05, 0.75), vec4(1.35, 0.25, 0.04, 0.6), vec4(-0.5, 0.05, 0.05, 0.55), vec4(-2.9, 1.0, 0.055, 0.8)); // the bearing and the height they come out of, how wide they begin, how bright
const vec2 BEAM_TO[7] = vec2[7](vec2(-0.55, -0.1), vec2(0.5, 0.0), vec2(0.95, -0.1), vec2(-1.5, 0.05), vec2(0.1, 0.75), vec2(-1.7, 0.95), vec2(2.5, -0.05)); // where they go: two of them upward
vec3 wayOf(float az, float el) { return vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el)); }
vec3 beams(vec3 d, float t) {
  vec3 light = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec4 F = BEAM_FROM[i];
    vec3 from = wayOf(F.x + 0.05 * sin(t * 0.037 + fi * 2.0), F.y);
    vec3 to = wayOf(BEAM_TO[i].x + 0.16 * sin(t * 0.043 + fi * 1.9) + 0.06 * sin(t * 0.11 + fi), BEAM_TO[i].y);
    vec3 n = normalize(cross(from, to));
    vec3 on = cross(n, from);
    float along = atan(dot(d, on), dot(d, from)); // how far down it
    if (along <= 0.0 || along > 2.4) continue;
    float across = asin(clamp(dot(d, n), -1.0, 1.0)) / (F.z * (0.8 + 1.1 * along));
    float body = exp(-across * across);
    if (body < 0.01) continue;
    float grain = 0.62 + 0.76 * sn(vec2(across * 1.6 + fi * 5.0, along * 0.7 - t * 0.02), fi + t * 0.02); // brighter and dimmer down its length, as through cloud that is not there
    float there = 0.35 + 0.65 * smoothstep(-0.5, 0.7, sin(t * (0.05 + 0.011 * fi) + fi * 2.4));
    vec3 tint = mix(vec3(0.62, 0.68, 0.74), vec3(0.76, 0.72, 0.64), 0.5 + 0.5 * sin(t * 0.06 + fi * 1.7 + along * 1.5)); // no colour one could name: it is never the one it was
    light += tint * body * grain * there * smoothstep(0.0, 0.35, along) * smoothstep(2.4, 1.6, along) * exp(-along * 1.15) * F.w;
  }
  return light * 0.5 * smoothstep(-0.02, 0.1, d.y);
}
`;
