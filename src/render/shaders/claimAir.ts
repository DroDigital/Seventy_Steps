/**
 * What the night sky does with the thing in it (docs/OUTSIDENESS.md 4): its picture (render/shaders/claimLines.ts) lies behind the clouds and in the same air as the
 * stars, which grow few about it; the clouds before it take its light. Read by shaders/sky.ts.
 */
export const CLAIM_AIR_GLSL = /* glsl */ `
uniform sampler2D tClaim; // light, and what it hides; the same size as the picture
uniform sampler2D tClaimKind; // how much of it is a limb one looks into, and how much of that has come before the clouds
uniform vec4 uClaim; // how much of it there is, how far the sky's own stars have gone, 1 / the picture's size
uniform mat3 uClaimTo; // from the world to its own axes: right, up, toward the point
uniform vec3 uClaimLight[2]; // the light it gives the clouds, before the change and after it
uniform vec3 uClaimSky; // what it leaves of the sky's own colour behind it
uniform vec3 uClaimAir[2]; // the light of the air about the point, before and after...
uniform vec3 uClaimOut[2]; // ...and farther out...
uniform vec3 uClaimLow; // ...and what comes up over the edge of the land with the change, as a day does, and it is none
uniform float uClaimChange; // how far that has crept in, from the rim of the sky toward the point
uniform vec4 uClaimHow; // ...how quickly that fails with the distance from it (per radian), how torn it is, where it is in its drift, and how still the stars stand
uniform vec3 uClaimNight; // what the night is like that one sees inside its limbs...
uniform vec3 uClaimRiver; // ...and the light of all those suns that lie too close together to be told apart
uniform vec4 uClaimTurn; // how far the clouds have gone for it; how far over the sky, from the point on, its stars have turned to him (1: all of them); how many of those are left; how bright they are
uniform float uClaimBare; // 1: it is its lines alone, and nothing else in the sky answers it (most of every later night)
uniform vec3 uClaimAt; // where the point is in this picture (0..1 both ways), and how much of its light comes in shafts

const vec2 claimWoven = vec2(9.0, 2.5); // which piece of the smoke lies about the point: chosen by eye, so that nothing round and dark stands in its light
const vec2 claimFolds = vec2(5.9, 2.7); // ...and how what is seen through its gaps after the change lies in folds
const vec2 claimBlots = vec2(7.9, 2.4); // ...and which blots the change soaks through it in: with these what is left of the gold hangs in rags about the point, and has no straight edge anywhere
const mat2 claimAslant = mat2(1.6113, 1.0068, -1.0068, 1.6113); // (the lattice has its grain upright and level, and a wide blot would show it: they lie aslant to it)
const mat2 claimDrawn = mat2(1.3106, -2.9826, 0.9177, 4.2596); // (those are drawn out aslant, three times as long as they are wide: round ones looked out of it like the eyes of a face)
// Its smoke is woven of the lattice that the mist and the clouds are woven of (render/mistNoise.ts), whose threads lie the same on every machine: what is composed here
// is composed for everybody. (The sky's own \`fbm\` rests on a sine, and no two makers of graphics cards have the same.)
float claimFbm(vec2 p) {
  float sum = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += a * fogNoise(vec3(p, float(i) * 7.0));
    p = p * 2.03 + 17.0;
    a *= 0.5;
  }
  return sum;
}

// how much of the night's own light is left toward d, and how far its clouds have parted
float claimQuiet(vec3 d) {
  if (uClaim.x <= 0.0) return 1.0;
  return 1.0 - max(uClaim.y * (0.6 + 0.4 * smoothstep(-0.4, 0.8, dot(d, vec3(uClaimTo[0].z, uClaimTo[1].z, uClaimTo[2].z)))), uClaimTurn.x * 1.25);
}

// of the stars' light: the same, and inside the limbs all of it and more
float claimHush(vec3 d) {
  if (uClaim.x <= 0.0) return 1.0;
  float hush = 1.0 - uClaim.y * (0.6 + 0.4 * smoothstep(-0.4, 0.8, dot(d, vec3(uClaimTo[0].z, uClaimTo[1].z, uClaimTo[2].z))));
  return mix(hush, 1.6, textureLod(tClaimKind, gl_FragCoord.xy * uClaim.zw, 0.0).r * uClaim.x);
}

// however much light comes together, it stays a colour: it nears three quarters and never gets there; and of what comes after the change not that much
vec3 claimHeld(vec3 light, float turned) {
  float most = max(light.r, max(light.g, light.b)), from = mix(0.4, 0.3, turned), over = mix(0.34, 0.2, turned);
  return light * (most > from ? (from + over * (1.0 - exp((from - most) / over))) / most : 1.0);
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

// How much of a star of the other night there is, and how bright it is for the moment: \`turn\` is how far past its place the turning has come (each waits a little for itself), and as it
// turns to him it flares.
vec2 claimStar(float there, float turn, float own) {
  float since = turn - 0.16 * own;
  return vec2(there * smoothstep(0.0, 0.012, since), 1.0 + 1.5 * (1.0 - smoothstep(0.02, 0.12, since)));
}

// The other night, which is the one inside its limbs: deeper than the one he knows, with a river of light where there is none, and too many stars, which do not
// twinkle. When the thing has gone back into its stars it is the whole sky, and then they go out, one after another, until those are left that he knows.
vec3 claimNight(vec3 d, float left, float turn) {
  const vec3 pole = vec3(0.4210, 0.5614, 0.7124);
  float up = dot(d, pole), across = up + 0.16;
  float river = exp(-across * across * 16.0);
  float clot = claimFbm(d.xz * 5.0 + d.y * 3.0);
  float drifts = smoothstep(0.34, 0.74, clot + 0.2 * river); // they stand in drifts, and between them it is empty
  float dust = smoothstep(0.42, 0.66, claimFbm(d.zx * 7.0 + d.y * 5.0 + 3.1)) * exp(-across * across * 42.0); // dark lies along the middle of it
  // the small ones, hardly there, most of them
  vec3 cell = floor(d * 230.0 + 57.0);
  float own = hash(cell + 7.7);
  float crowd = 0.1 + 3.0 * drifts * drifts * (0.45 + 0.9 * river);
  vec2 is = claimStar(step(1.0 - 0.046 * crowd, hash(cell)) * smoothstep(0.0, 0.06, left * 1.06 - own), turn, own);
  vec3 star = mix(vec3(0.72, 0.8, 1.0), vec3(1.0, 0.84, 0.66), step(0.72, hash(cell + 5.3))) * is.x * is.y * (0.1 + 0.6 * pow(hash(cell + 3.1), 5.0));
  // and the large ones, each with its light about it: the sky lies in fields about its pole, and not every field has one
  const vec3 east = vec3(-0.8609, 0.0, 0.5088), north = vec3(0.2856, -0.8275, 0.4833);
  const float deep = 0.075;
  float th = acos(clamp(up, -1.0, 1.0)), ring = floor(th / deep);
  float fields = max(3.0, floor(6.2831853 * sin((ring + 0.5) * deep) / deep));
  float around = fract(atan(dot(d, north), dot(d, east)) / 6.2831853) * fields;
  vec3 id = vec3(floor(around), ring, 17.3);
  vec2 to = vec2((around - id.x - 0.3 - 0.4 * hash(id + 1.3)) * 6.2831853 * sin(th) / fields, th - (ring + 0.3 + 0.4 * hash(id + 2.9)) * deep); // from it to here, in radians
  float great = hash(id + 4.1), first = hash(id + 7.7);
  great *= great * great;
  vec2 are = claimStar(step(1.0 - 0.5 * (0.3 + 0.9 * drifts), hash(id)) * smoothstep(0.0, 0.06, left * 1.06 - first), turn, first);
  float far = length(to) / 0.0032, core = 0.5 + 0.95 * great;
  star += mix(vec3(0.72, 0.8, 1.0), vec3(1.0, 0.8, 0.58), step(0.66, hash(id + 5.3))) * are.x * are.y * ((0.4 + 1.2 * great) * (1.0 - smoothstep(core, core + 0.7, far)) + 0.34 * great * exp(-far * 0.55));
  vec3 air = uClaimNight * (0.45 + 1.1 * clot) + (uClaimNight * 1.5 + uClaimRiver) * river * (0.25 + 1.9 * clot * clot) * (1.0 - 0.8 * dust);
  return air * smoothstep(0.0, 0.16, turn) + star * (1.0 - 0.7 * dust);
}

/** The night with the thing in it, its clouds (\`clouds\`, and how much they hide) before it: of its limbs what is nearer than they are comes out of them. */
vec3 claimedNight(vec3 col, vec4 clouds, vec3 d, float clear) {
  if (uClaim.x <= 0.0) return col * (1.0 - clouds.a) + clouds.rgb;
  vec2 here = gl_FragCoord.xy * uClaim.zw;
  if (uClaimBare > 0.5) {
    vec4 hairs = textureLod(tClaim, here, 0.0) * uClaim.x * clear;
    return (col * (1.0 - min(hairs.a, 1.0)) + hairs.rgb) * (1.0 - clouds.a) + clouds.rgb;
  }
  vec3 at = uClaimTo * d;
  float a = acos(clamp(at.z, -1.0, 1.0));
  vec2 q = at.xy / (1.15 + at.z) + claimWoven;
  vec2 by = vec2(claimFbm(q * 2.3 + uClaimHow.z), claimFbm(q * 2.3 + vec2(5.2, 1.3) - uClaimHow.z * 0.7));
  float smoke = claimFbm(q * 3.4 + by * 2.2 + vec2(1.7, 9.2) + uClaimHow.z * 0.5);
  float fine = claimFbm(q * 9.0 + by * 3.0 - uClaimHow.z * 0.8);
  float shafts = uClaimAt.z > 0.0 ? mix(1.0, pow(claimShafts(here), 2.2) * 1.7, uClaimAt.z) : 1.0;
  vec4 thing = textureLod(tClaim, here, 0.0) * uClaim.x * clear;
  vec2 kind = textureLod(tClaimKind, here, 0.0).rg * uClaim.x * clear;
  // the change: it comes up over the edge of the land and soaks through the sky in blots, which run together; and where it meets what was there both are dark
  float soaks = 0.75 * (1.0 - smoothstep(-0.02, 0.85, d.y)) + 0.3 * smoothstep(0.1, 1.6, a) + 1.5 * (claimFbm(claimAslant * (q - claimWoven) + by * 0.8 + claimBlots) - 0.48) + 0.7 * (smoke - 0.48) + 1.0 * (fine - 0.48);
  float come = uClaimChange * 3.1 - 1.85 + soaks; // (how long ago it came here)
  float turned = smoothstep(0.0, 0.38, come);
  float meet = 1.0 - 0.8 * exp(-(come - 0.2) * (come - 0.2) / 0.0625) * smoothstep(0.0, 0.12, uClaimChange) * (1.0 - smoothstep(0.85, 1.0, uClaimChange));
  float clots = smoothstep(0.28, 0.76, smoke + 0.22 * (fine - 0.5));
  float gaps = smoothstep(0.38, 0.8, smoke * 0.72 + 0.28 * claimFbm(q * 1.3 - by * 0.5 + 4.4) + 0.2 * (fine - 0.5));
  gaps = mix(gaps, 0.35 + 0.65 * gaps, exp(-a * a * 9.0)) * (1.0 - 0.45 * smoothstep(0.5, 1.5, a)); // (most of it about the point, behind the limbs)
  vec2 fold = claimDrawn * q - by * 3.0 + claimFolds;
  float lies = claimFbm(fold), nearer = claimFbm(fold + claimDrawn * normalize(claimWoven - q + 1e-4) * 0.088);
  float faces = 0.3 + 1.4 * clamp(0.5 + (nearer - lies) * 7.0, 0.0, 1.0); // (what of it faces the point has its light, and what is turned from it is black)
  float folds = (0.18 + 0.72 * smoothstep(0.36, 0.66, mix(fine, lies, 0.75))) * faces; // (a wide gap is no flat disc: what one sees in it lies in folds)
  float relief = mix(1.0, faces * 1.05, 0.65 * (1.0 - smoothstep(1.7, 2.7, uClaimHow.x))); // (the light that comes first is a glow, and as it grows it finds the folds of what it lies on)
  float torn = mix(1.0, mix((0.1 + 1.8 * clots) * relief, 0.04 + 1.5 * gaps * gaps * folds, turned), uClaimHow.y); // (what comes is thicker than what was: one sees it only where it is torn open)
  float fades = exp(-a * uClaimHow.x);
  vec3 air = mix(uClaimAir[0], uClaimAir[1], turned) * fades + mix(uClaimOut[0], uClaimOut[1], turned) * exp(-a * 0.55) * (1.0 - fades) + uClaimLow * turned * exp(-max(d.y, 0.0) * 5.5);
  vec3 lit = col * mix(vec3(1.0), uClaimSky, uClaim.x) + air * meet * uClaim.x * clear * torn * shafts;
  lit += claimNight(d, uClaimTurn.z, uClaimTurn.y * 1.32 - a / 3.1416) * uClaimTurn.w * uClaim.x * clear; // (they turn one after another, as heads do in a crowd)
  vec3 behind = lit * (1.0 - min(thing.a, 1.0)) + (col + claimNight(d, 1.0, 9.0)) * kind.r;
  // the clouds: their own light goes with the sky's; where they are thin the light behind them shines through, their bellies are black
  float cover = clamp(clouds.a, 0.0, 1.0);
  float thin = cover * pow(1.0 - cover, 0.8) * 2.0;
  vec3 cloud = clouds.rgb * mix(vec3(1.0), uClaimSky, uClaim.x) + mix(uClaimLight[0], uClaimLight[1], turned) * meet * uClaim.x * shafts * (thin * exp(-a * 1.5) + cover * 0.12 * exp(-a * 0.8));
  // (where the gold is brightest it is held, and held it would lie flat: so the folds are laid in once more after that, softly; harder, and they look like the grain of wood)
  float shaped = mix(1.0, 0.72 + 0.36 * clamp(0.5 + (nearer - lies) * 7.0, 0.0, 1.0), 0.7 * (1.0 - turned) * (1.0 - smoothstep(1.7, 2.7, uClaimHow.x)) * (1.0 - cover));
  return mix(claimHeld(behind * (1.0 - cover) + cloud, turned) * shaped + thing.rgb * (1.0 - cover), behind + thing.rgb, min(kind.g, 1.0));
}
`;
