/**
 * What the dome (shaders/sky.ts) and the stars drawn before it (shaders/starPoints.ts) both ask of a sky (2026-12-31; docs/SKIES.md): its uniforms, its noise, its light, and all the cloud
 * that lies in a direction (`skyCover`), so that a star behind a cloud is hidden by the very cloud that is seen.
 */

import { CLEAR_PANE } from '../../data/skies';
import { CLOUDS_GLSL } from './clouds';
import { SKY_DECKS_GLSL } from './skyDecks';
import { SKY_HEAPS_GLSL } from './skyHeaps';
import { SKY_NOISE_GLSL } from './skyNoise';
import { SKY_TONE_GLSL } from './skyTone';
import { SKY_WORLDS_GLSL } from './skyWorlds';

export const SKY_PARTS_GLSL = /* glsl */ `
uniform float uTime;
uniform vec3 uHorizon; // the sky at the horizon...
uniform vec4 uSkyMid; // ...some way up it, and how high that is...
uniform vec3 uZenith; // ...and overhead
uniform vec4 uSide; // the light low along one side of it, and its bearing
uniform vec2 uSideShape; // how fast that thins upward, and how narrow it is
uniform vec3 uMoonColor;
uniform vec3 uMoonDir;
uniform float uMoon; // the moon's radius, radians (0: none)
uniform float uHaze; // the horizon's moonlit glow
uniform float uFlash; // a lightning stroke's light on the sky (lightning.ts)
uniform float uOver; // 0..1: the cloud ceiling a spell of rain or a thunderstorm closes (overcast.ts)
uniform float uVeil; // 0..1: a bank of cloud across the moon
uniform vec3 uPlace; // where the sky's great form stands, from the eye (metres)
uniform vec4 uHour; // the dusk's afterglow and the false dawn (0..1 each), and their bearings (skyHours.ts)
uniform vec3 uHourGlow; // the afterglow's colour...
uniform vec3 uHourDawn; // ...and the false dawn's
uniform float uMoonSwell; // the moon's growth in a failing mind
uniform float uMoonSour; // and how far its colour has gone toward the stars' wrong violet
float skyPx = 0.003; // radians a pixel spans

float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
${CLOUDS_GLSL}
${SKY_NOISE_GLSL}
${SKY_TONE_GLSL}
${SKY_WORLDS_GLSL}
${SKY_DECKS_GLSL}
${SKY_HEAPS_GLSL}

vec4 behind(vec4 front, vec4 back) { return front + back * (1.0 - front.a); }
// All a realm's own cloud toward d, the nearest first (its light, already times its opacity, and its opacity). tone: the sky's own light there; mc: the moon's; a: how far off the moon.
vec4 skyCover(vec3 d, vec3 m, vec3 tone, vec3 mc, float a) {
  vec4 c = vec4(0.0);
  if (uShips > 0.001) c = behind(c, galleys(d, m) * uShips);
  if (uDeckB.w > 0.001) c = behind(c, heaped(d, tone, mc, m, a) * uDeckB.w);
  if (uDeckB.x > 0.001) c = behind(c, lidded(d, tone, mc, m, a) * uDeckB.x);
  if (uDeckB.z > 0.001) c = behind(c, wheeling(d, tone, mc, m, a) * uDeckB.z);
  if (uDeckB.y > 0.001) c = behind(c, barred(d, tone, mc, a) * uDeckB.y);
  if (uDeckA.y > 0.001) c = behind(c, ringed(d, tone, mc, a) * uDeckA.y);
  if (uDeckA.w > 0.001) c = behind(c, lensed(d, tone, mc, m, a) * uDeckA.w);
  if (uDeckA.z > 0.001) c = behind(c, scaled(d, tone, mc, m, a) * uDeckA.z);
  if (uDeckA.x > 0.001) c = behind(c, mareTails(d, tone, mc, a) * uDeckA.x);
  if (uWorldA.w > 0.001) c *= 1.0 - ${(1 - CLEAR_PANE.thins).toFixed(3)} * paneClear(d); // (the clear window in a broken sky)
  return c * (1.0 - 0.6 * step(0.001, uMoon) * exp(-a * a / 0.014)); // she burns through what is high and thin: only the weather's cloud and the bank hide her, and it is by those that the land has its shadows (render/moonOut.ts)
}
// and the weather's before it
vec4 skyWeather(vec3 d, vec3 m, float a, vec3 hours) {
  float rise = max(d.y, 0.0);
  float ov = clamp(uOver * 1.7 - 0.7 * smoothstep(0.0, 0.9, rise), 0.0, 1.0);
  float bank = uVeil * (1.0 - smoothstep(0.0, 0.62, a));
  if (max(ov, bank) <= 0.001) return vec4(0.0);
  return cloudsAlong(d, m, airDistance(rise, baseHeight), ov, bank, exp(-a * 3.3), hours);
}
// the direction a thing seen toward d truly lies in, where the sky is broken (d itself where it is whole); how near a cut it is, and in which piece (skyWorlds.ts)
vec3 trueWay(vec3 d, out vec2 cut, out float pane) {
  cut = vec2(1.0, 0.0);
  pane = 0.0;
  if (uWorldA.w <= 0.001 || d.y <= 0.0) return d;
  vec3 b = normalize(mix(d, broken(d, uTime, cut, pane), smoothstep(0.02, 0.16, d.y)));
  b.y = max(b.y, 0.012);
  return b;
}
`;
