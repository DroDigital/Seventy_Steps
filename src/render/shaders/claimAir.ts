/**
 * What the night sky does with the thing in it (docs/OUTSIDENESS.md 4): its picture (render/shaders/claimLines.ts) lies behind the clouds and in the same air as the
 * stars, which grow few about it; the clouds before it take its light. Read by shaders/sky.ts.
 */
export const CLAIM_AIR_GLSL = /* glsl */ `
uniform sampler2D tClaim; // light, and what it hides; the same size as the picture
uniform vec4 uClaim; // how much of it there is, how far the sky's own stars have gone, 1 / the picture's size
uniform vec3 uClaimTo; // toward the point
uniform vec3 uClaimLight; // the light it gives the clouds
uniform vec3 uClaimSky; // and what it leaves of the sky's own colour behind it

// how much of a star's light is left toward d
float claimHush(vec3 d) { return 1.0 - uClaim.y * (0.55 + 0.45 * smoothstep(-0.4, 0.8, dot(d, uClaimTo))); }

vec3 claimBehind(vec3 col, vec3 d, float clear) {
  if (uClaim.x <= 0.0) return col;
  float a = acos(clamp(dot(d, uClaimTo), -1.0, 1.0));
  col = mix(col, col * uClaimSky, uClaim.x * exp(-a * 0.9));
  vec4 thing = textureLod(tClaim, gl_FragCoord.xy * uClaim.zw, 0.0) * uClaim.x * clear;
  return col * (1.0 - min(thing.a, 1.0)) + thing.rgb;
}

vec3 claimOnCloud(vec4 clouds, vec3 d) {
  float a = acos(clamp(dot(d, uClaimTo), -1.0, 1.0));
  float thin = clouds.a * (1.0 - 0.72 * clouds.a); // the thin edge of a cloud shines through, its belly does not
  return clouds.rgb + uClaimLight * uClaim.x * (thin * 1.5 * exp(-a * 2.6) + clouds.a * 0.18 * exp(-a * 1.1));
}
`;
