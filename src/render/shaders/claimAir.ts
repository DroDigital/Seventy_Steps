/**
 * What the night sky does with the thing in it (docs/OUTSIDENESS.md 4): its picture (render/shaders/claimLines.ts) lies behind the clouds and in the same air as the
 * stars, which grow few about it; the clouds before it take its light. Read by shaders/sky.ts.
 */
export const CLAIM_AIR_GLSL = /* glsl */ `
uniform sampler2D tClaim; // light, and what it hides; the same size as the picture
uniform sampler2D tClaimKind; // how much of it is a limb one looks into, and how much of that has come before the clouds
uniform vec4 uClaim; // how much of it there is, how far the sky's own stars have gone, 1 / the picture's size
uniform mat3 uClaimTo; // from the world to its own axes: right, up, toward the point
uniform vec3 uClaimLight; // the light it gives the clouds
uniform vec3 uClaimSky; // what it leaves of the sky's own colour behind it
uniform vec3 uClaimAir; // the light of the air about the point...
uniform vec3 uClaimOut; // ...and farther out...
uniform vec4 uClaimHow; // ...how quickly that fails with the distance from it (per radian), how torn it is, where it is in its drift, and how still the stars stand
uniform vec3 uClaimNight; // what the night is like that one sees inside its limbs, x the sky's own
uniform vec3 uClaimAt; // where the point is in this picture (0..1 both ways), and how much of its light comes in shafts

// how much of the night's own light is left toward d, and how far its clouds have parted
float claimQuiet(vec3 d) {
  if (uClaim.x <= 0.0) return 1.0;
  return 1.0 - uClaim.y * (0.6 + 0.4 * smoothstep(-0.4, 0.8, dot(d, vec3(uClaimTo[0].z, uClaimTo[1].z, uClaimTo[2].z))));
}

// of the stars' light: the same, and inside the limbs all of it and more
float claimHush(vec3 d) {
  if (uClaim.x <= 0.0) return 1.0;
  return mix(claimQuiet(d), 1.6, textureLod(tClaimKind, gl_FragCoord.xy * uClaim.zw, 0.0).r * uClaim.x);
}

// the light that finds its way between the limbs: how open it is from here to the point
float claimShafts(vec2 at) {
  vec2 to = (uClaimAt.xy - at) * 0.94 / 16.0;
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 p = at + to * jitter;
  float open = 0.0, sum = 0.0, w = 1.0;
  for (int i = 0; i < 16; i++) {
    open += (1.0 - min(textureLod(tClaim, p, 0.0).a, 1.0)) * w;
    sum += w;
    w *= 0.95;
    p += to;
  }
  return open / sum;
}

// the night inside its limbs: deeper than the one he knows, and with more stars in it
vec3 claimNight(vec3 d) {
  vec3 cell = floor(d * 230.0 + 57.0);
  return uClaimNight + vec3(0.8, 0.84, 1.0) * step(0.982, hash(cell)) * (0.18 + 0.8 * pow(hash(cell + 3.1), 3.0));
}

/** The night with the thing in it, its clouds (\`clouds\`, and how much they hide) before it: of its limbs what is nearer than they are comes out of them. */
vec3 claimedNight(vec3 col, vec4 clouds, vec3 d, float clear) {
  if (uClaim.x <= 0.0) return col * (1.0 - clouds.a) + clouds.rgb;
  vec2 here = gl_FragCoord.xy * uClaim.zw;
  vec3 at = uClaimTo * d;
  float a = acos(clamp(at.z, -1.0, 1.0));
  vec2 q = at.xy / (1.15 + at.z);
  vec2 by = vec2(fbm(q * 2.3 + uClaimHow.z), fbm(q * 2.3 + vec2(5.2, 1.3) - uClaimHow.z * 0.7));
  float smoke = fbm(q * 3.4 + by * 2.2 + vec2(1.7, 9.2) + uClaimHow.z * 0.5);
  float torn = mix(1.0, smoothstep(0.22, 0.8, smoke) * 1.9, uClaimHow.y);
  float shafts = uClaimAt.z > 0.0 ? mix(1.0, pow(claimShafts(here), 2.2) * 1.7, uClaimAt.z) : 1.0;
  vec4 thing = textureLod(tClaim, here, 0.0) * uClaim.x * clear;
  vec2 kind = textureLod(tClaimKind, here, 0.0).rg * uClaim.x * clear;
  vec3 lit = col * mix(vec3(1.0), uClaimSky, uClaim.x) + (uClaimAir * exp(-a * uClaimHow.x) + uClaimOut * exp(-a * 0.55) * (1.0 - exp(-a * uClaimHow.x))) * uClaim.x * clear * torn * shafts;
  col = lit * (1.0 - min(thing.a, 1.0)) + (col + claimNight(d)) * kind.r + thing.rgb;
  // the clouds: their own light goes with the sky's; where they are thin the light behind them shines through, their bellies are black
  float cover = clamp(clouds.a, 0.0, 1.0);
  float thin = cover * pow(1.0 - cover, 0.8) * 2.0;
  vec3 cloud = clouds.rgb * mix(vec3(1.0), uClaimSky, uClaim.x) + uClaimLight * uClaim.x * shafts * (thin * exp(-a * 1.5) + cover * 0.12 * exp(-a * 0.8));
  return mix(col * (1.0 - cover) + cloud, col, min(kind.g, 1.0));
}
`;
