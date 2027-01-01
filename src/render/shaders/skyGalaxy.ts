/**
 * The Milky Way as it is (2026-12-31; docs/SKIES.md), in the frame of the galaxy itself: broad and warm about its heart, thin and cold away from it, clotted with star clouds, and split along its middle by the
 * dark rift; the two clouds of Magellan beside it in the south; and the zodiacal light, dust about the sun, that leans up out of the west after dusk.
 */
export const SKY_GALAXY_GLSL = /* glsl */ `
uniform mat3 uGalM; // a direction of the sky in the galaxy's frame (x its heart, z its north)
uniform vec4 uGalaxy; // its tint and its strength
uniform vec2 uZodiac; // its bearing and its strength
uniform float uSouth; // whether the clouds of Magellan are over it
vec3 milkyRoad(vec3 d) {
  vec3 g = uGalM * d;
  float b = g.z;
  vec3 clouds = vec3(0.0);
  float l = atan(g.y, g.x); // from its heart, along it
  float heart = exp(-l * l / 0.55);
  vec2 p = vec2(l * 3.0, b * 5.2);
  float wisp = sf(p * 1.15 + 4.0, 3.0);
  float wide = mix(0.075, 0.17, heart) * (0.75 + 0.6 * sn(vec2(l * 1.7, 2.0), 1.0));
  float body = exp(-pow(b / wide, 2.0)) + 0.3 * exp(-abs(b) / (wide * 1.9));
  float clots = 0.4 + 1.5 * smoothstep(0.36, 0.74, wisp) * (0.6 + 0.8 * sn(p * 3.4, 9.0));
  float way = b + 0.035 * sin(l * 2.3 + 0.8) + 0.085 * (sf(vec2(l * 2.6, b * 3.0), 7.0) - 0.5); // the rift wanders along its middle, and throws branches out of it
  float rift = exp(-pow(way / (0.026 + 0.03 * sn(vec2(l * 4.0, 5.0), 2.0)), 2.0)) * smoothstep(-0.9, 0.1, cos(l - 0.45));
  float lanes = smoothstep(0.54, 0.7, sf(p * vec2(0.8, 1.9) + 21.0, 5.0)) * exp(-b * b / 0.02);
  float light = body * clots * (1.0 - 0.86 * clamp(rift + 0.7 * lanes, 0.0, 1.0)) * (0.5 + 1.1 * heart + 0.18 * cos(l));
  vec3 tint = uGalaxy.rgb * mix(vec3(0.86, 0.96, 1.16), vec3(1.2, 0.98, 0.76), clamp(heart * 1.1, 0.0, 1.0));
  vec3 col = tint * light * 0.2;
  if (uSouth > 0.0) {
    vec3 lmc = vec3(0.1424, -0.8213, -0.5525); // (galactic l 279.8, b -33.5)
    vec3 smc = vec3(0.3869, -0.5936, -0.7056);
    float q = length(g - lmc) / 0.075;
    float r = length(g - smc) / 0.045;
    float knots = 0.5 + 0.9 * sf(g.xy * 26.0, 2.0);
    clouds = uGalaxy.rgb * (exp(-q * q) * 0.13 + exp(-r * r) * 0.1) * knots * uSouth * uGalaxy.a;
  }
  return col * uGalaxy.a * smoothstep(0.62, 0.34, abs(b)) + clouds;
}
vec3 zodiacal(vec3 d) {
  float up = asin(clamp(d.y, 0.0, 1.0));
  float off = turnTo(atan(d.x, d.z), uZodiac.x) * cos(up) + up * 0.42; // it leans
  float wide = 0.32 * exp(-up * 1.25) + 0.03;
  return vec3(0.92, 0.82, 0.68) * exp(-off * off / (wide * wide)) * exp(-up * 1.7) * smoothstep(0.0, 0.12, up) * 0.24 * uZodiac.y;
}
`;
