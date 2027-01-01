/**
 * The Milky Way as it is (2026-12-31; docs/SKIES.md), in the frame of the galaxy itself: broad and warm about its heart, thin and cold away from it, clotted with star clouds, and split along its middle by the
 * dark rift, and all of it stars, too many and too faint to tell apart; the two clouds of Magellan beside it in the south; and the zodiacal light, dust about the sun, that leans up out of the west after dusk.
 * Where there is no air at all the nebulae hang over the land as well: balls of a hundred thousand suns, and the two clouds again, great as hills.
 */
export const SKY_GALAXY_GLSL = /* glsl */ `
uniform mat3 uGalM; // a direction of the sky in the galaxy's frame (x its heart, z its north)
uniform vec4 uGalaxy; // its tint and its strength
uniform vec2 uZodiac; // its bearing and its strength
uniform float uSouth; // whether the clouds of Magellan are over it
uniform float uNebulae; // the globular nebulae, and the clouds
vec3 milkyRoad(vec3 d) {
  vec3 g = uGalM * d;
  float b = g.z;
  float l = atan(g.y, g.x); // from its heart, along it
  float heart = exp(-l * l / 0.55);
  vec3 q = vec3(g.xy * 3.0, b * 5.2); // (by the direction, not by l: that runs out behind it, and the noise with it)
  vec3 col = vec3(0.0);
  float near = smoothstep(0.62, 0.34, abs(b));
  if (near > 0.0) {
    float wisp = sf3(q * 1.15 + 4.0);
    float wide = mix(0.075, 0.17, heart) * (0.75 + 0.6 * fogNoise(vec3(g.xy * 1.7, 2.0)));
    float body = exp(-pow(b / wide, 2.0)) + 0.3 * exp(-abs(b) / (wide * 1.9));
    float fine = fogNoise(q * 11.0 + 9.0);
    float clots = 0.34 + 1.6 * smoothstep(0.36, 0.72, wisp) * (0.45 + 0.7 * fogNoise(q * 3.4 + 9.0) + 0.45 * fine);
    float way = b + 0.035 * sin(l * 2.0 + 0.8) + 0.085 * (sf3(vec3(g.xy * 2.6, b * 3.0) + 7.0) - 0.5) + 0.014 * (fine - 0.5); // the rift wanders along its middle, and throws branches out of it
    float rift = exp(-pow(way / (0.024 + 0.03 * fogNoise(vec3(g.xy * 4.0, 5.0))), 2.0)) * smoothstep(-0.9, 0.1, cos(l - 0.45));
    float lanes = smoothstep(0.52, 0.66, sf3(q * vec3(1.0, 1.0, 1.9) + 21.0) + 0.05 * (fine - 0.5)) * exp(-b * b / 0.02);
    float light = body * clots * (1.0 - 0.9 * clamp(rift + 0.75 * lanes, 0.0, 1.0)) * (0.5 + 1.1 * heart + 0.18 * cos(l));
    vec3 tint = uGalaxy.rgb * mix(vec3(0.86, 0.96, 1.16), vec3(1.16, 0.99, 0.8), clamp(heart * 1.1, 0.0, 1.0));
    float dens = clamp(light * 0.42, 0.0, 0.6);
    vec2 at = vec2(l, asin(clamp(b, -1.0, 1.0)));
    float dust = sparks(at * 128.0, dens, skyPx * 128.0, 2.0) + 0.6 * sparks(at * 197.0 + 31.0, dens, skyPx * 197.0, 6.0);
    col = tint * (light * 0.15 + dust * (0.12 + 0.2 * min(light, 1.0))) * near * uGalaxy.a;
  }
  if (uSouth > 0.0) {
    vec3 lmc = vec3(0.1424, -0.8213, -0.5525); // (galactic l 279.8, b -33.5)
    vec3 smc = vec3(0.3869, -0.5936, -0.7056);
    float r1 = length(g - lmc) / 0.075;
    float r2 = length(g - smc) / 0.045;
    float lie = exp(-r1 * r1) * 0.13 + exp(-r2 * r2) * 0.1;
    if (lie > 0.002) col += uGalaxy.rgb * lie * (0.35 + 0.9 * sf(g.xy * 26.0, 2.0) + 3.2 * sparks(g.xy * 128.0, lie * 4.0, skyPx * 128.0, 4.0)) * uSouth * uGalaxy.a;
  }
  return col;
}
// (bearing, height, half its width, how thick it stands with suns)
const vec4 BALLS[4] = vec4[4](vec4(-1.72, 0.5, 0.17, 1.0), vec4(-2.28, 0.86, 0.055, 0.7), vec4(1.36, 0.62, 0.07, 0.8), vec4(2.62, 0.4, 0.045, 0.7));
const vec4 SHOALS[2] = vec4[2](vec4(1.96, 0.5, 0.2, 1.0), vec4(2.5, 0.84, 0.1, 0.7));
vec3 nebulae(vec3 d) {
  vec3 light = vec3(0.0);
  float az = atan(d.x, d.z);
  float el = asin(clamp(d.y, -1.0, 1.0));
  for (int i = 0; i < 6; i++) {
    bool ball = i < 4;
    vec4 N = ball ? BALLS[i] : SHOALS[i - 4];
    vec2 p = vec2(turnTo(az, N.x) * cos(el), el - N.y);
    if (abs(p.x) > N.z * 1.7 || abs(p.y) > N.z * 1.7) continue;
    vec2 q = p / N.z;
    float r = length(q);
    float fi = float(i);
    float dens;
    float glow;
    vec3 tint;
    if (ball) { // thick at the middle, and thinning out with no edge
      dens = pow(1.0 + r * r * 15.0, -1.25) * smoothstep(1.65, 0.7, r);
      glow = 0.5 * pow(1.0 + r * r * 34.0, -1.1) + 0.12 * exp(-r * r * 5.0);
      tint = mix(vec3(1.0, 0.86, 0.66), vec3(0.84, 0.86, 1.0), smoothstep(0.05, 0.9, r));
    } else { // a bar, and ragged shoals of light about it, with a knot where suns are being made
      vec2 b = q * spun(0.5 + fi);
      float rag = sf(q * 1.9 + fi * 7.0, 4.0);
      float body = exp(-dot(b * vec2(1.25, 3.4), b * vec2(1.25, 3.4))) + 0.6 * exp(-r * r * 2.6) * smoothstep(0.4, 0.66, rag);
      vec2 knot = b - vec2(0.62, 0.34);
      dens = 0.55 * body * (0.4 + rag);
      glow = 0.17 * body * (0.4 + 1.1 * rag) + 0.24 * exp(-dot(knot, knot) * 90.0);
      tint = mix(vec3(0.72, 0.8, 0.98), vec3(0.98, 0.82, 0.72), smoothstep(0.35, 0.7, rag));
    }
    float dust = sparks(p * 150.0 + fi * 13.0, min(dens * 2.2, 0.85), skyPx * 150.0, 3.0 + fi) + 0.7 * sparks(p * 236.0 + fi * 29.0, min(dens * 2.6, 0.9), skyPx * 236.0, 11.0 + fi);
    light += tint * (glow * 0.5 + dust * (0.34 + 0.4 * dens)) * N.w;
  }
  return light;
}
vec3 zodiacal(vec3 d) {
  float up = asin(clamp(d.y, 0.0, 1.0));
  float off = turnTo(atan(d.x, d.z), uZodiac.x) * cos(up) + up * 0.42; // it leans
  float wide = 0.32 * exp(-up * 1.25) + 0.03;
  return vec3(0.92, 0.82, 0.68) * exp(-off * off / (wide * wide)) * exp(-up * 1.7) * smoothstep(0.0, 0.12, up) * 0.24 * uZodiac.y;
}
`;
