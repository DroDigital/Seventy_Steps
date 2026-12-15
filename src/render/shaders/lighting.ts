/**
 * What the picture's light is finished with (round 39), chunks of the post pass: bloom (what shines bleeds into what is about it:
 * flames, windows, the lantern, the moon; 2026-12-12: read from render/bloom.ts's gathering) and a vignette. They run at the low-res size, so they are as chunky as the rest.
 */

export const LIGHTING_GLSL = /* glsl */ `
uniform vec4 uBloom; // strength (the rest are the gathering's: the brightness it begins at, how soft the start is, the share a wider scale keeps)
uniform sampler2D tBloom; // what shines, gathered and spread (render/bloom.ts)
uniform float uVig;

// The light that spills from what shines (2026-12-12: gathered over five scales from the scene's true brightness, render/bloom.ts; it was two rings of taps here).
vec3 bloomAt(vec2 uv) {
  if (uBloom.x <= 0.0) return vec3(0.0);
  vec3 glow = texture(tBloom, uv).rgb * uBloom.x;
  return glow / (1.0 + 0.6 * max(max(glow.r, glow.g), glow.b)); // (eased toward a ceiling, its hue kept: a furnace of lights does not wash the picture white)
}

float vignette(vec2 uv) {
  return 1.0 - uVig * smoothstep(0.3, 1.0, length((uv - 0.5) * vec2(1.0, 0.82)) * 1.5);
}
`;
