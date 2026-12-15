/**
 * What the picture's light is finished with (round 39), chunks of the post pass: bloom (what shines bleeds into what is about it:
 * flames, windows, the lantern, the moon; 2026-12-12: read from render/bloom.ts's gathering) and a vignette. They run at the low-res size, so they are as chunky as the rest.
 */

import { FOG } from '../../data/tuning';

const S = FOG.scatter;
const n = (x: number): string => x.toFixed(4);

export const LIGHTING_GLSL = /* glsl */ `
uniform vec4 uBloom; // strength (the rest are the gathering's: the brightness it begins at, how soft the start is, the share a wider scale keeps)
uniform sampler2D tBloom; // what shines, gathered and spread (render/bloom.ts)
uniform sampler2D tBloomWide; // its wider scales alone (render/bloom.ts wide): what the mist scatters a far light into (2026-12-15)
uniform float uVig;

// The light that spills from what shines (2026-12-12: gathered over five scales from the scene's true brightness, render/bloom.ts; it was two rings of taps here).
vec3 bloomAt(vec2 uv) {
  if (uBloom.x <= 0.0) return vec3(0.0);
  vec3 glow = texture(tBloom, uv).rgb * uBloom.x;
  return glow / (1.0 + 0.6 * max(max(glow.r, glow.g), glow.b)); // (eased toward a ceiling, its hue kept: a furnace of lights does not wash the picture white)
}

// 2026-12-15: a far light seen through the mist. \`veil\`, the share of what lies behind that the mist hides along this pixel (1 - its
// transmittance); \`dist\`, metres to what the pixel shows. The mist scatters what it takes from a light about it: a ring of the
// gathered brightness, wider and stronger the more mist lies between, its far reaches dimmer; added over what the mist lets through.
vec3 bloomThrough(vec2 uv, float veil, float dist) {
  if (uBloom.x <= 0.0 || veil < 0.02) return vec3(0.0);
  // nearer the light, the bloom as it is; the more mist between, the wider and smoother the glow it spreads into
  vec4 b = mix(texture(tBloom, uv), texture(tBloomWide, uv) * ${n(S.wide)}, smoothstep(0.1, 0.8, veil));
  // only the share of that glow whose light stands far off (the bloom's alpha, render/bloom.ts): the veil is this pixel's, and a near
  // torch's halo over far mist has little mist before the torch itself
  float far = clamp(b.a / max((b.r + b.g + b.b) / 3.0, 1e-5), 0.0, 1.0);
  vec3 g = b.rgb * far * uBloom.x;
  g *= ${n(S.gain)} * pow(veil, 0.7) * (1.0 - ${n(S.deep)} * veil) * mix(1.0, ${n(S.farthest)}, smoothstep(${n(S.fade[0])}, ${n(S.fade[1])}, dist));
  return g / (1.0 + 0.6 * max(max(g.r, g.g), g.b));
}

float vignette(vec2 uv) {
  return 1.0 - uVig * smoothstep(0.3, 1.0, length((uv - 0.5) * vec2(1.0, 0.82)) * 1.5);
}
`;
