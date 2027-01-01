/**
 * The aurora (docs/SKIES.md): it was a smear in a box low in the north; then a sheet met with the eye's line, which had a hem but also an outline, and hung in the air like cloth. It is light, and it is made of rays
 * (2027-01-01, asked): thin upright streaks, crowded here and wanting there, each as bright, as tall and as low as its own chance has it, that wander along a winding band, come up and die down. A
 * soft light lies about each, and that is all the sheet there is: where the band turns toward the eye the rays stand closer and add up, and nothing has an edge. Their feet are ragged, narrow and brighter,
 * in another colour; upward they have no end, they thin into the stars. They all point to the magnetic zenith, a little way from the true one, so that overhead they are a crown.
 * And beams: light that comes down out of a sky in directions that do not agree.
 */
export const SKY_CURTAINS_GLSL = /* glsl */ `
uniform vec3 uCurtainLow;
uniform vec3 uCurtainHigh;
uniform vec3 uCurtainHem;
uniform vec4 uBands[3]; // each band: the bearing of its middle, half its length, how high its feet stand (radians), and its strength
uniform vec3 uRays; // how broad its rays are (1: as thin as they come), how tall (radians to a third of their light), how quick
uniform float uBeams;
#define RAY_GAP 0.026
#define RAY_TAPS 23
#define RAY_REACH 0.29
// where the rays point, and the bearings about it
const vec3 POLE_UP = vec3(-0.1037, 0.9686, -0.2261);
const vec3 POLE_ON = vec3(-0.0241, 0.2248, 0.9741);
const vec3 POLE_BY = vec3(0.9943, 0.1064, 0.0);
// how far the band has wound to one side at s along it, and how it rises and falls with that
vec2 windAt(float s, float t, float c) {
  float a = s * 2.7 + t * 0.031 + c * 2.1;
  float b = s * 6.3 - t * 0.047 + c * 4.7;
  return vec2(0.125 * sin(a) + 0.07 * sin(b), 0.055 * cos(a + 0.5) + 0.03 * cos(b) + 0.03 * sin(s * 1.3 + c));
}
vec3 curtains(vec3 d, float t) {
  float high = dot(d, POLE_UP);
  float el = asin(clamp(high, -1.0, 1.0));
  float r = sqrt(max(1.0 - high * high, 1e-4));
  float az = atan(dot(d, POLE_BY), dot(d, POLE_ON));
  float px = skyPx / max(r, 0.08);
  float close = 1.0 / max(r, 0.22); // near the zenith a ray is as broad as anywhere, and the bearing it covers is more
  vec3 light = vec3(0.0);
  for (int b = 0; b < 3; b++) {
    vec4 B = uBands[b];
    if (B.w <= 0.0 || el < B.z - 0.22) continue;
    float x = turnTo(az, B.x);
    if (abs(x) > B.y + RAY_REACH) continue;
    float c = float(b) + B.x;
    float drift = t * uRays.z * (b == 1 ? -0.0042 : 0.0055); // they go along the band, the second's the other way
    float k0 = floor((x - RAY_REACH - drift) / RAY_GAP);
    for (int j = 0; j < RAY_TAPS; j++) {
      float k = k0 + float(j);
      float h = hash(vec3(k, c, 1.0));
      float h2 = fract(h * 61.7);
      float h3 = fract(h * 437.3);
      float h4 = fract(h * 2917.1);
      float s = (k + 0.9 * h) * RAY_GAP + drift;
      vec2 wind = windAt(s, t * uRays.z, c);
      float off = s + wind.x - x;
      if (abs(off) > RAY_REACH - 0.02) continue;
      float over = el - (B.z + wind.y + 0.05 * (h3 - 0.5)); // over its own foot
      float crowd = smoothstep(0.34, 0.68, sn(vec2(s * 1.9 - t * uRays.z * 0.011, c * 7.0), 3.0 + t * uRays.z * 0.009)); // here many, and there none: the plain sky between
      float alive = 0.5 + 0.5 * sin(t * uRays.z * (0.16 + 0.42 * h2) + h * 43.0); // it comes up and dies down
      float own = crowd * smoothstep(B.y, B.y * 0.6, abs(s)) * (0.12 + 0.88 * h4 * h4 * alive) * B.w;
      if (own < 0.002) continue;
      float wide = max((0.0042 + 0.014 * h2 * h2) * uRays.x * close, px * 0.8);
      float near = off / (0.062 * close);
      float thin = exp(-off * off / (wide * wide));
      float about1 = 0.13 * exp(-near * near);
      float tall = uRays.y * (0.45 + 1.1 * h3 * h3 + 0.5 * h4);
      float up = max(over, 0.0);
      float ray = 0.78 * exp(-up / tall) + 0.22 * exp(-up / (tall * 2.6));
      float foot = smoothstep(-0.02 * uRays.x, 0.012 * uRays.x, over);
      float hem = exp(-up / 0.026) * foot;
      vec3 tint = mix(uCurtainLow, uCurtainHigh, smoothstep(0.02, 1.5, over / tall));
      light += own * (tint * ray * (thin * foot + about1 * smoothstep(-0.11, 0.09, over)) + uCurtainHem * hem * (0.55 * thin + 0.9 * about1));
    }
  }
  light *= smoothstep(0.02, 0.14, d.y) * mix(0.3, 1.0, smoothstep(0.03, 0.4, r)); // none of them comes to the zenith itself
  return light / (1.0 + 0.5 * max(light.r, max(light.g, light.b)));
}
// (to be compared: the sheet walked through, with a hem)
#define CURTAIN_STEPS 18
vec3 curtainAt(vec2 p, float t) { // how much of a curtain stands over a place of the ground, where its feet are there, and how bright they
  vec2 w = vec2(sn(p * 0.55 + vec2(t * 0.016, 0.0), 1.0), sn(p * 0.55 + vec2(9.0, -t * 0.013), 1.0)) - 0.5;
  vec2 q = p + 2.3 * w;
  float n = sn(q * 0.42 + 4.0, 3.0 + t * 0.006) + 0.32 * sn(q * 1.25, 7.0 - t * 0.009);
  float line = 1.0 - smoothstep(0.0, 0.075, abs(n - 0.66)); // where the noise passes one height: a line that winds and closes
  float second = 1.0 - smoothstep(0.0, 0.05, abs(n - 0.86));
  float all = line + 0.6 * second;
  if (all <= 0.0) return vec3(0.0);
  float along = sn(vec2(q.x - q.y, q.x + q.y) * 2.6 + vec2(t * 0.21, 0.0), 5.0);
  float ray = sn(q * 7.5 + vec2(t * 0.16, t * 0.05), 6.0 + t * 0.02);
  float fine = sn(q * 19.0 + vec2(t * 0.3, 0.0), 9.0 + t * 0.05);
  float rays = 0.16 + 1.0 * smoothstep(0.34, 0.78, 0.7 * ray + 0.3 * fine);
  return vec3(all * rays * smoothstep(0.24, 0.7, along), 0.1 * (1.0 - ray) + 0.06 * fine, line);
}
vec3 marched(vec3 d, float t) {
  if (d.y < 0.02) return vec3(0.0);
  vec3 light = vec3(0.0);
  float grain = fract(sin(dot(d.xz, vec2(1271.3, 3117.7))) * 4375.5);
  float last = 0.0;
  for (int i = 0; i < CURTAIN_STEPS; i++) {
    float u = (float(i) + 0.7 * grain + 0.15) / float(CURTAIN_STEPS);
    float k = pow(u, 1.45); // from its hem up, closer together down there
    float dk = 1.45 * pow(u, 0.45) / float(CURTAIN_STEPS);
    float high = 1.0 + 1.5 * k * k + 0.35 * k;
    vec2 p = d.xz * (high / (d.y + 0.09)) * 1.05;
    vec3 c = curtainAt(p, t);
    if (c.x <= 0.0) continue;
    float over = k - c.y; // its rays end each at its own height
    float up = smoothstep(0.0, 0.035, over) * exp(-max(over, 0.0) * 2.8);
    float hem = smoothstep(0.0, 0.02, over) * exp(-max(over, 0.0) * 16.0);
    light += c.x * dk * (up * mix(uCurtainLow, uCurtainHigh, smoothstep(0.06, 0.5, over)) + 1.5 * hem * uCurtainHem);
  }
  float reach = smoothstep(0.02, 0.16, d.y) * (0.5 + 0.5 * smoothstep(-0.7, 0.5, d.z)); // fullest toward the pole
  return light * 4.6 * reach;
}
// Beams: each from its own side, across one another, soft all along; they feel their way about, and come and go.
const vec4 BEAM_FROM[6] = vec4[6](vec4(0.35, 1.25, 0.06, 1.0), vec4(-1.15, 0.95, 0.045, 0.8), vec4(2.3, 1.05, 0.07, 0.9), vec4(-2.6, 0.8, 0.05, 0.75), vec4(1.35, 0.25, 0.04, 0.6), vec4(-0.5, 0.05, 0.05, 0.55)); // the bearing and the height they come out of, how wide they begin, how bright
const vec2 BEAM_TO[6] = vec2[6](vec2(-0.55, -0.1), vec2(0.5, 0.0), vec2(0.95, -0.1), vec2(-1.5, 0.05), vec2(0.1, 0.75), vec2(-1.7, 0.95)); // where they go: two of them upward
vec3 wayOf(float az, float el) { return vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el)); }
vec3 beams(vec3 d, float t) {
  vec3 light = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec4 F = BEAM_FROM[i];
    vec3 from = wayOf(F.x + 0.05 * sin(t * 0.037 + fi * 2.0), F.y);
    vec3 to = wayOf(BEAM_TO[i].x + 0.16 * sin(t * 0.043 + fi * 1.9) + 0.06 * sin(t * 0.11 + fi), BEAM_TO[i].y);
    vec3 n = normalize(cross(from, to));
    vec3 on = cross(n, from);
    float along = atan(dot(d, on), dot(d, from)); // how far down it
    if (along <= 0.0 || along > 2.4) continue;
    float across = asin(clamp(dot(d, n), -1.0, 1.0)) / (F.z * (1.0 + 1.5 * along));
    float body = exp(-across * across);
    if (body < 0.01) continue;
    float grain = 0.62 + 0.76 * sn(vec2(across * 1.6 + fi * 5.0, along * 0.7 - t * 0.02), fi + t * 0.02); // brighter and dimmer down its length, as through cloud that is not there
    float there = 0.35 + 0.65 * smoothstep(-0.5, 0.7, sin(t * (0.05 + 0.011 * fi) + fi * 2.4));
    vec3 tint = mix(vec3(0.62, 0.68, 0.74), vec3(0.76, 0.72, 0.64), 0.5 + 0.5 * sin(t * 0.06 + fi * 1.7 + along * 1.5)); // no colour one could name: it is never the one it was
    light += tint * body * grain * there * smoothstep(0.0, 0.35, along) * smoothstep(2.4, 1.6, along) * exp(-along * 1.15) * F.w;
  }
  return light * 0.3 * smoothstep(-0.02, 0.1, d.y);
}
`;
