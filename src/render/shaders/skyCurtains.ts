/**
 * The aurora (2026-12-31; docs/SKIES.md): it was a smear in a box low in the north. Curtains as they are: a thin sheet of light that hangs along the lines of the earth, seen from under it, folded and
 * folded again, running along itself in rays; brightest at the hem, where it ends sharply, and going up into the dark in another colour. A ray is walked up through the height it hangs in.
 */
export const SKY_CURTAINS_GLSL = /* glsl */ `
uniform vec3 uCurtainLow;
uniform vec3 uCurtainHigh;
#define CURTAIN_STEPS 18
// how much of a curtain stands over a place of the ground (its fold is a line of slow noise, its rays quick noise along it)
float curtainAt(vec2 p, float t) {
  vec2 w = vec2(sn(p * 0.55 + vec2(t * 0.016, 0.0), 1.0), sn(p * 0.55 + vec2(9.0, -t * 0.013), 1.0)) - 0.5;
  vec2 q = p + 2.3 * w;
  float n = sn(q * 0.42 + 4.0, 3.0 + t * 0.006) + 0.32 * sn(q * 1.25, 7.0 - t * 0.009);
  float line = 1.0 - smoothstep(0.0, 0.075, abs(n - 0.66)); // where the noise passes one height: a line that winds and closes
  float second = 1.0 - smoothstep(0.0, 0.05, abs(n - 0.86));
  float along = sn(vec2(q.x - q.y, q.x + q.y) * 2.6 + vec2(t * 0.21, 0.0), 5.0);
  float rays = 0.35 + 0.65 * smoothstep(0.3, 0.8, sn(q * 7.5 + vec2(t * 0.1, 0.0), 6.0));
  return (line + 0.6 * second) * rays * smoothstep(0.24, 0.7, along);
}
vec3 curtains(vec3 d, float t) {
  if (d.y < 0.02) return vec3(0.0);
  vec3 light = vec3(0.0);
  float grain = 0.5 * fract(sin(dot(d.xz, vec2(1271.3, 3117.7))) * 4375.5);
  for (int i = 0; i < CURTAIN_STEPS; i++) {
    float k = (float(i) + grain) / float(CURTAIN_STEPS); // from its hem up
    float high = 1.0 + 1.5 * k * k + 0.35 * k;
    vec2 p = d.xz * (high / (d.y + 0.09)) * 1.05;
    float c = curtainAt(p, t);
    if (c <= 0.0) continue;
    float up = smoothstep(0.0, 0.05, k) * exp(-k * 3.0);
    light += c * up * mix(uCurtainLow, uCurtainHigh, smoothstep(0.06, 0.5, k));
  }
  float reach = smoothstep(0.02, 0.16, d.y) * (0.5 + 0.5 * smoothstep(-0.7, 0.5, d.z)); // fullest toward the pole
  return light * (4.6 / float(CURTAIN_STEPS)) * reach;
}
`;
