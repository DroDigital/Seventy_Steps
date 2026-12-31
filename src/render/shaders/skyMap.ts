/**
 * How much of the sky a place sees, and how much of the moon comes to it through the clouds (2026-12-31; render/skyMap.ts makes the map both are read
 * from, data/moonlight.ts holds the numbers). One picture for the two, side by side, for a program may read no more than sixteen. The ground's own light
 * (shaders/grounding.ts) and the mist's (shaders/fogShaft.ts) read it alike, so an alley is dark and so is the mist in it. Pure GLSL.
 */

import { CLOUD_SHADE, SKY_REACH } from '../../data/moonlight';

const f = (n: number): string => n.toFixed(5);
const [low, high] = SKY_REACH.high;

export const SKY_MAP_GLSL = /* glsl */ `
#ifndef SKY_MAP
#define SKY_MAP
uniform highp sampler2D uSkyMap; // its left half: how much of the sky is seen at the ground, and at ${low.toFixed(0)} m over it, how tall what stands there is, and the ground's height; its right: the share of the moon the clouds let through
uniform vec4 uSkyAt; // where the left half begins (x, z), 1 / its span, and how far any of it is laid (0: there is no map)
uniform vec4 uCloudAt; // the same of the right one
uniform vec4 uCloudWay; // how far the clouds' shadow slides along x and along z with every metre up, and the heights the two halves are told from

// The share of the sky that a point sees past the houses, walls and trees about it (1: all of it).
float skySeen(vec3 p) {
  if (uSkyAt.w <= 0.0) return 1.0;
  vec2 at = (p.xz - uSkyAt.xy) * uSkyAt.z;
  float e = max(abs(at.x - 0.5), abs(at.y - 0.5));
  if (e >= 0.495) return 1.0;
  vec4 s = textureLod(uSkyMap, vec2(at.x * 0.5, at.y), 0.0);
  float up = p.y - uCloudWay.w - s.a;
  float open = mix(s.r, s.g, clamp(up / ${f(low)}, 0.0, 1.0));
  open = mix(open, 1.0, smoothstep(${f(low)}, ${f(high)}, up));
  open = mix(open, 1.0, smoothstep(-1.1, -0.3, up - s.b) * smoothstep(1.2, 2.2, s.b)); // (the top of what stands there: a roof has the sky over it)
  return mix(open, 1.0, max(smoothstep(0.4, 0.49, e), 1.0 - uSkyAt.w));
}

// The share of the moon's light that the clouds let through to a point (1: a clear sky).
float moonThrough(vec3 p) {
  if (uCloudAt.w <= 0.0) return 1.0;
  vec2 at = (p.xz - uCloudWay.xy * (p.y - uCloudWay.z) - uCloudAt.xy) * uCloudAt.z;
  float e = max(abs(at.x - 0.5), abs(at.y - 0.5));
  if (e >= 0.495) return 1.0;
  float through = textureLod(uSkyMap, vec2(0.5 + at.x * 0.5, at.y), 0.0).r;
  return mix(through, 1.0, max(smoothstep(0.4, 0.49, e), 1.0 - uCloudAt.w));
}
#endif
`;

/** What the light from all round keeps where so much of the sky is seen, and the mist's own; and the moon's light, and what it lends the sky and the mist, where the clouds let so much of it through. */
export const SKY_KEEPS_GLSL = /* glsl */ `
float skyKeeps(float seen, float least) {
  return mix(least, 1.0, pow(clamp(seen, 0.0, 1.0), ${f(SKY_REACH.power)}));
}
vec2 cloudKeeps(float through) {
  return mix(vec2(${f(CLOUD_SHADE.least[0])}, ${f(CLOUD_SHADE.least[1])}), vec2(1.0), through);
}
`;
