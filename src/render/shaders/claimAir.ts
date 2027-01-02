/**
 * What the night sky does with the thing in it (docs/OUTSIDENESS.md 4): its picture (render/shaders/claimLines.ts) lies behind the clouds and in the same air as the
 * stars, which grow few about it; the clouds before it take its light. Read by shaders/sky.ts.
 */
export const CLAIM_AIR_GLSL = /* glsl */ `
uniform sampler2D tClaim; // light, and what it hides; the same size as the picture
uniform vec4 uClaim; // how much of it there is, how far the sky's own stars have gone, 1 / the picture's size
uniform mat3 uClaimTo; // from the world to its own axes: right, up, toward the point
uniform vec3 uClaimLight; // the light it gives the clouds
uniform vec3 uClaimSky; // what it leaves of the sky's own colour behind it
uniform vec3 uClaimAir; // the light of the air about the point...
uniform vec3 uClaimOut; // ...and farther out...
uniform vec3 uClaimHow; // ...how quickly that fails with the distance from it (per radian), how torn it is, and where it is in its drift

// how much of a star's light is left toward d
float claimHush(vec3 d) { return 1.0 - uClaim.y * (0.6 + 0.4 * smoothstep(-0.4, 0.8, dot(d, vec3(uClaimTo[0].z, uClaimTo[1].z, uClaimTo[2].z)))); }

vec3 claimBehind(vec3 col, vec3 d, float clear) {
  if (uClaim.x <= 0.0) return col;
  vec3 at = uClaimTo * d;
  float a = acos(clamp(at.z, -1.0, 1.0));
  vec2 q = at.xy / (1.15 + at.z);
  vec2 by = vec2(fbm(q * 2.3 + uClaimHow.z), fbm(q * 2.3 + vec2(5.2, 1.3) - uClaimHow.z * 0.7));
  float smoke = fbm(q * 3.4 + by * 2.2 + vec2(1.7, 9.2) + uClaimHow.z * 0.5);
  float torn = mix(1.0, smoothstep(0.22, 0.8, smoke) * 1.9, uClaimHow.y);
  col *= mix(vec3(1.0), uClaimSky, uClaim.x);
  col += (uClaimAir * exp(-a * uClaimHow.x) + uClaimOut * exp(-a * 0.55) * (1.0 - exp(-a * uClaimHow.x))) * uClaim.x * clear * torn;
  vec4 thing = textureLod(tClaim, gl_FragCoord.xy * uClaim.zw, 0.0) * uClaim.x * clear;
  return col * (1.0 - min(thing.a, 1.0)) + thing.rgb;
}

vec3 claimOnCloud(vec4 clouds, vec3 d) {
  if (uClaim.x <= 0.0) return clouds.rgb;
  float a = acos(clamp(dot(d, vec3(uClaimTo[0].z, uClaimTo[1].z, uClaimTo[2].z)), -1.0, 1.0));
  float thin = clouds.a * pow(1.0 - clouds.a, 0.8) * 2.0; // the thin edge of a cloud shines through, its belly does not
  return clouds.rgb * mix(vec3(1.0), uClaimSky, uClaim.x) + uClaimLight * uClaim.x * (thin * exp(-a * 1.5) + clouds.a * 0.12 * exp(-a * 0.8));
}
`;
