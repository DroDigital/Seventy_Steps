/**
 * The air between the eye and the far land (round 117; made over 2026-12-31 for solid bodies: docs/HORIZON.md). It is laid over them as the
 * sky's own light toward them (shaders/skyTone.ts), thicker at their feet, with distance and in rain, so a far shape is never lighter than the sky
 * on one side and darker on the other: it melts into the very light behind it. The far bodies (shaders/farBody.ts), the banks of cloud among
 * them (shaders/farVeil.ts) and the sea that runs out under them (shaders/sea.ts) all read this one air.
 */

import { FAR } from '../../data/farLooks';
import { FX, RENDER } from '../../data/tuning';
import { SKY_TONE_GLSL } from './skyTone';

const F = (n: number, d = 3): string => n.toFixed(d);

/** Metres of far air every far shape lies behind besides its own distance: the realm's near haze over the world's reach (RENDER.far), in the far air's units. */
const EDGE = (FAR.edge * RENDER.far) / FAR.air;

/** How much thicker the far air is as the world's fog closes in (a failing mind: FX.fogFar): 1 while it is where a lucid mind's is, or off. */
export const closingOf = (fogFar: number, fogAmount: number): number => 1 + fogAmount * Math.max(FX.fogFar[0] / Math.max(fogFar, 1) - 1, 0);

/**
 * The share of a far shape the air between takes (2026-11-25; the shader's `airShare`, for the tests): `dist` metres off and `h` over its foot,
 * in a realm of `haze` a metre (data/fogs.ts), the world's fog closing at `fogFar` (`fogAmount`: on) under `overcast` of a closed sky. A far shape lies beyond all the land the world draws, so it is never clearer than
 * the near haze leaves that land at its edge, and as the fog closes on a failing mind it closes on the far land too: it was as clear at
 * 1 km as the land at 100 m, crisper than the fogged land before it, and read as near.
 */
export function farAirShare(dist: number, h: number, haze: number, fogFar: number, fogAmount = 1, overcast = 0): number {
  const tau = (dist + EDGE) * haze * FAR.air * closingOf(fogFar, fogAmount) * (1 + FAR.weather * overcast) * (1 + FAR.ground * Math.exp(-Math.max(h, 0) / FAR.groundRise));
  return Math.min(1 - Math.exp(-tau), FAR.most);
}

/** The sky's own uniforms (sky.ts), and the air's: what every far thing's shader declares. */
export const FAR_AIR_UNIFORMS = /* glsl */ `
uniform vec3 uHorizon; uniform vec3 uZenith; uniform vec4 uSkyMid; uniform vec4 uSide; uniform vec2 uSideShape; uniform vec3 uMoonColor; uniform vec3 uMoonDir; uniform float uHaze; uniform vec3 uSkyFog;
uniform vec4 uHour; uniform vec3 uHourGlow; uniform vec3 uHourDawn; uniform float uFlash; uniform float uOver;
uniform vec4 uAir; // the far air per metre, how much thicker at its foot, metres that thins over, the closed sky's share now
uniform float uFogFar; uniform float uFogAmount; // the world's fog (worldMaterial.ts): where it closes, and whether it is on
`;

/** `FAR_AIR_UNIFORMS` before it. */
export const FAR_AIR_GLSL = /* glsl */ `
${SKY_TONE_GLSL}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
// the light the far air lays over what lies behind it toward d: the sky's own, a closed sky's underside, the lightning in it; under the horizon, the haze the land melts into
vec3 airAt(vec3 d) {
  float rise = max(d.y, 0.0);
  vec3 hours = skyHours(d);
  vec3 sky = skyTone(d) + hours;
  float ov = clamp(uOver * 1.7 - 0.7 * smoothstep(0.0, 0.9, rise), 0.0, 1.0);
  sky = mix(sky, mix(uHorizon, uZenith, 0.4) * 0.57 + hours * 0.7, ov * 0.65);
  sky += vec3(0.8, 0.85, 1.0) * uFlash * ((0.5 + 0.5 * exp(-rise * 3.0)) * (1.0 - 0.6 * ov) + 0.6 * ov);
  return mix(uSkyFog, sky, smoothstep(-0.035, 0.015, d.y));
}
// how much of a far thing dist metres off and h over its foot the air between takes: its own distance's and the near haze over the world's reach, which it lies beyond, thickened as the world's fog closes in (farAirShare)
float airShare(float dist, float h) {
  float closing = 1.0 + uFogAmount * max(${F(FX.fogFar[0], 1)} / max(uFogFar, 1.0) - 1.0, 0.0);
  float tau = (dist + ${F(EDGE, 1)}) * uAir.x * closing * (1.0 + ${F(FAR.weather, 2)} * uAir.w) * (1.0 + uAir.y * exp(-max(h, 0.0) / uAir.z));
  return min(1.0 - exp(-tau), ${F(FAR.most, 2)});
}
`;

/** Noise for far faces: `hash` before it. */
export const FAR_NOISE_GLSL = /* glsl */ `
float vn2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 a = vec4(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)));
  vec4 b = vec4(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)));
  vec4 c = mix(a, b, f.z);
  return mix(mix(c.x, c.y, f.x), mix(c.z, c.w, f.x), f.y);
}
// octaves of noise about -0.5..0.5, those finer than about two pixels let go (px: a pixel in p's units), so a far face never shimmers
float fbmAA(vec3 p, float px) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    float keep = 1.0 - smoothstep(0.3, 0.6, px);
    if (keep <= 0.0) break;
    s += a * (vn3(p) - 0.5) * keep;
    p = p * 2.03 + 17.3;
    px *= 2.03;
    a *= 0.5;
  }
  return s;
}
`;
