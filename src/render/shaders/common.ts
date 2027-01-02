import { SURFACE_RELIEF } from '../../data/surfaceRelief';
import { LAMP_SHADOW_GLSL } from './lampShadow';
import { WINDOW_LIGHT_GLSL as WINDOW_SPILL_GLSL } from './windowLight';

/**
 * The pieces of GLSL the world, sprite, sea and sign shaders share (split from world.ts, round 34): the
 * player's lantern, the world's lamps, cheap value noise, and where a world point is drawn (the
 * sanity-driven displacement and the PS1's vertex snapping).
 */

/**
 * What a thing that shines of itself adds to its pixel's mark in the picture's alpha, at the most: a surface's goes to 1.06, and what is marked as a body (a gate's window) to 0.69. What seats things on
 * their ground (shaders/grounding.ts) takes no light from it, for none of it falls on it (2026-12-28: the wall of mist before a horror, taken for stone, stood dull and brown in its doorway).
 */
export const OWN_MARK = 0.06;

/**
 * The player's lantern (world and sprite shaders): inverse-square decay, windowed smoothly to nothing
 * at its range, so the pool of light fades naturally instead of ending at an edge.
 */
export const LANTERN_GLSL = /* glsl */ `
uniform vec3 uLanternPos;
uniform vec3 uLanternColor;
uniform float uLanternRange;
uniform float uLanternDecay;

float lanternFalloff(float d) {
  float x = clamp(d / max(uLanternRange, 0.001), 0.0, 1.0);
  float x2 = x * x;
  float win = 1.0 - x2 * x2;
  return win * win / (1.0 + uLanternDecay * d * d);
}

float lanternAt(vec3 toLamp) {
  return lanternFalloff(length(toLamp));
}
`;

/**
 * The world's lamps (playtest round 5, render/worldLights.ts): the nearest street lamps, fires,
 * torches and lit windows as point lights, each windowed to nothing at its range like the lantern.
 * `facing` weighs N·L (0 for characters and sprites, which take the light whole).
 */
export const LAMP_SLOTS = 12;
/** A window emits only in front of its glass, so a lit pane cannot light the street through its house. */
export const WINDOW_LIGHT_GLSL = /* glsl */ `
uniform vec4 uLampPlane[${LAMP_SLOTS}]; // outward normal (x, z) and plane offset (w); all zero for other lights, but y: the share of the lantern's falloff a light is spared (a stage's great light: render/keyLights.ts)
float windowLight(int i, vec3 p) {
  return step(0.0, dot(uLampPlane[i].xz, p.xz) + uLampPlane[i].w);
}
`;
/** The same where the lamps' windows are known too: the moon through a house's lies on what it falls on in the shape of its panes (shaders/windowLight.ts moonPane). */
const PANE_LIGHT_GLSL = /* glsl */ `
float paneLight(int i, vec3 p) {
  float f = dot(uLampPlane[i].xz, p.xz) + uLampPlane[i].w;
  if (f < 0.0) return 0.0;
  return uLampWindows[i].w < -1.5 ? moonPane(p, uLamps[i].xyz, uLampPlane[i].xz, uLampWindows[i]) : windowLightAt(p, uLamps[i].xyz, uLampWindows[i]);
}
`;
export const LAMPS_GLSL = /* glsl */ `
#ifdef FILM
uniform vec3 uFilmBeams; // 1: that one of its three lamps with shadows lights nothing beside its map
// The share of it that comes here: found before anything was lit, and soft (shaders/filmLit.ts); what is only seen in something smooth has no beam on it.
float lampShadowOf(int k, vec3 wp, vec3 n) {
  return uDepthOnly < -0.5 && uFilmBeams[k] > 0.5 ? 0.0 : filmLit[k];
}
#else
${LAMP_SHADOW_GLSL}
#endif
${WINDOW_LIGHT_GLSL}
uniform vec4 uLampBounds;
bool outsideLamps(vec3 p) {
  return any(lessThan(p.xz, uLampBounds.xy)) || any(greaterThan(p.xz, uLampBounds.zw));
}
uniform float uLampSlot[${LAMP_SLOTS}]; // which lamp shadow map a lamp has (-1: none; round 35)
uniform vec4 uLamps[${LAMP_SLOTS}]; // position, range (0: dark)
uniform vec3 uLampColors[${LAMP_SLOTS}]; // colour × strength
uniform vec4 uLampWindows[${LAMP_SLOTS}]; // outward normal (xz), source offset from glass, pane height over ground (0: not a window; under 0: the moon over a scene, worldLights.ts moonlit; -2 and under: the moon through a house's window, moonPane)
${WINDOW_SPILL_GLSL}
${PANE_LIGHT_GLSL}/** How fast lamp i's light falls off with the square of the distance: as the lantern's, but for what it is spared of it. */
float lampDecay(int i) {
  return uLanternDecay * (1.0 - uLampPlane[i].y);
}
vec3 lampLight(vec3 p, vec3 n, float facing) {
  if (outsideLamps(p)) return vec3(0.0);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    if (l.w <= 0.0) continue;
    vec3 to = l.xyz - p;
    float d = length(to);
    if (d >= l.w) continue; // falloff is exactly zero here, including the highlight
    float x = clamp(d / l.w, 0.0, 1.0);
    float x2 = x * x;
    float win = 1.0 - x2 * x2;
    float face = mix(1.0, max(dot(n, to / max(d, 0.001)), 0.0), facing);
    float sh = 1.0;
    float slot = uLampSlot[i];
    if (slot > -0.5) sh = lampShadowOf(int(slot + 0.5), p, n); // what stands between a point and a lamp takes its light (round 35)
    sum += uLampColors[i] * win * win / (1.0 + lampDecay(i) * d * d) * face * sh * paneLight(i, p); // the lantern's own falloff, shaped by a window's opening
  }
  // Many lights at once (a corridor of torches, a hall's braziers) would add up past white and wash the walls to cream (round 31): the sum is eased toward a ceiling.
  float peak = max(max(sum.r, sum.g), sum.b);
  return sum / (1.0 + 0.55 * peak);
}
`;

/**
 * lampLight, and with it the streak each lamp makes across a glossy surface (round 39): `eye` is the direction to the eye,
 * `power` how tight the streak is; the streaks share the diffuse ceiling so overlapping torches never burn the floor white.
 */
export const LAMPS_GLOSS_GLSL = /* glsl */ `
uniform vec4 uLampSteps[${Math.ceil(LAMP_SLOTS / 4)}]; // four lamps to a vector (2026-12-30: a number to each took twelve of the 224 that a device need give, and a person's program holds nearly all of them). 2026-12-29: in how many steps a lamp's light falls off, each broken into the next by the picture's own sieve (0: smoothly, as nearly all do; what the foes have left: render/foeLootViews.ts)
float bayerAt(vec2 pixel); // (shaders/displace.ts BAYER_GLSL)
float steppedLamp(int i, float share) {
  float n = uLampSteps[i / 4][i % 4];
  return n > 0.0 ? floor(share * n + bayerAt(gl_FragCoord.xy)) / n : share;
}
// 2026-12-21 (surface relief, the review: shaders/relief.ts): the share of a light at \`dir\` a facet of the relief takes against the flat face
// \`n\`. \`nt\` is the face's normal less the slope, unnormalised: its length is the facet's area over the face's, so the facet takes the light of
// its patch of the face and a tile takes in all what the flat face would (but what Lambert's law clips). Each side is lifted by the light that
// wraps about (data/surfaceRelief.ts \`wrap\`) and one is taken over the other; above 1 the share eases toward \`most\` (a face turned full to
// the light over the flat face) and never passes it, so no facet outshines a face that looks into the light. Exactly 1 where nt is n (a face
// with no relief keeps its light to the bit).
float turnedShare(vec3 n, vec3 nt, vec3 dir, float most) {
  if (nt == n) return 1.0;
  float r =(max(dot(nt, dir), 0.0) + ${SURFACE_RELIEF.wrap.toFixed(3)}) / (max(dot(n, dir), 0.0) + ${SURFACE_RELIEF.wrap.toFixed(3)});
  if (r > 1.0) {
    float room = max(most - 1.0, 1e-4);
    r = 1.0 + room * (1.0 - exp((1.0 - r) / room));
  }
  return r;
}

// 2026-12-21 (the review's second look): what of each lamp the solid between lets reach a point (its shadow map's share; 1 for a lamp with
// none), looked up once a pixel by lampShades, so the relief's key light weighs the lamps by it before the lighting (shaders/relief.ts
// reliefKeyLight) and lampLightGloss lights by the same, with no second look through the lamps' maps. Call it first, with the point and the
// face's normal lampLightGloss takes: it is set for every lamp that reaches the point.
float lampShade[${LAMP_SLOTS}];
void lampShades(vec3 p, vec3 n) {
  bool away = outsideLamps(p);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    lampShade[i] = 1.0;
    vec4 l = uLamps[i];
    float slot = uLampSlot[i];
    float d = length(l.xyz - p);
#ifdef FILM
    lampShade[i] = !away && slot > -0.5 && l.w > 0.0 && d < l.w ? lampShadowOf(int(slot + 0.5), p, n) : mix(1.0, filmOpen, 0.7); // (a lamp with no map: a corner is dark to it all the same)
#else
    if (away || slot < -0.5 || l.w <= 0.0 || d >= l.w) continue; // (as lampLightGloss reaches a lamp: in its range)
    float x2 = d * d / (l.w * l.w);
    float win = 1.0 - x2 * x2;
    float most = max(max(uLampColors[i].r, uLampColors[i].g), uLampColors[i].b) * win * win / (1.0 + lampDecay(i) * d * d);
    if (uLampWindows[i].w < -1.5) most *= paneLight(i, p);
    if (most > 0.006) lampShade[i] = lampShadowOf(int(slot + 0.5), p, n); // (2026-12-31: a light too faint to show leaves no shadow that shows, and its map is not asked)
#endif
  }
}

#ifdef IN_GLASS
vec3 glassEdge = vec3(0.0);
#endif
vec3 lampMoon = vec3(0.0); // of what lampLightGloss last gave, the moon's part: the realm's grade takes it as it takes the moon's own (shaders/world.ts), where a lamp's colour is kept
vec3 lampLightGloss(vec3 p, vec3 n, vec3 nl, vec3 nh, float facing, vec3 eye, float power, out vec3 streak) { // (nl, nh: the relief's facet, unnormalised for its light and normalised for its streak: shaders/relief.ts; n: the face's own, for the shadow; lampShades(p, n) first)
  vec3 sum = vec3(0.0);
  streak = vec3(0.0);
  if (outsideLamps(p)) return sum;
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    if (l.w <= 0.0) continue;
    vec3 to = l.xyz - p;
    float d = length(to);
    if (d >= l.w) continue; // falloff is exactly zero here, including the highlight
    float x = clamp(d / l.w, 0.0, 1.0);
    float x2 = x * x;
    float win = 1.0 - x2 * x2;
    vec3 dir = to / max(d, 0.001);
    float face = mix(1.0, max(dot(n, dir), 0.0), facing);
#ifdef FIGURE_LIT
    face = figureShare(nl, dir, vec2(PLAYER_LAMPS)); // (2026-12-23: the investigator, by the way he faces it: shaders/playerShade.ts)
#ifdef IN_GLASS
    vec3 even = normalize(mix(n, nl / max(length(nl), 0.001), 0.12)); // (2027-01-02: whoever is in the glass alone is black, and has the edge of him lit and no more: render/film/filmPane.ts; by the way his sleeve goes and hardly by its threads, each of which was a spark)
    float turned = 1.0 - clamp(dot(even, eye), 0.0, 1.0);
    face = smoothstep(0.0, 0.5, dot(even, dir)) * (0.05 + 1.15 * turned * turned * turned);
    glassEdge += uLampColors[i] * win * win / (1.0 + lampDecay(i) * d * d) * lampShade[i] * smoothstep(-0.15, 0.45, dot(even, dir)) * pow(turned, 3.3) * 0.115; // (of wool it is the nap that shines so, however dark the cloth)
#endif
#else
    face *= turnedShare(n, nl, dir, 1.0 / max(face, 0.001)); // (2026-12-21, the review: the relief's facet, bounded; the turned normal in the facing alone let a joint's wall take more than a wall facing the lamp)
#endif
    float sh = lampShade[i]; // (what stands between a point and a lamp takes its light, round 35: lampShades)
    vec3 c = uLampColors[i] * steppedLamp(i, win * win / (1.0 + lampDecay(i) * d * d) * sh) * paneLight(i, p);
    sum += c * face;
    if (uLampWindows[i].w < 0.0) lampMoon += c * face;
#ifdef FILM
    streak += c * pow(max(dot(nh, normalize(dir + eye)), 0.0), power) * smoothstep(0.0, 0.35, dot(n, dir)); // (what is lit from behind has no highlight along its edge: it was a row of white dots there)
#ifdef THIN
    sum += uLampColors[i] * win * win / (1.0 + lampDecay(i) * d * d) * max(-dot(n, dir), 0.0) * mix(1.0, filmOpen, 0.7) * vec3(0.3, 0.22, 0.13); // (2027-01-02: a sheet of paper with the lamp behind it lets some of it through: it went black)
#endif
#else
    streak += c * pow(max(dot(nh, normalize(dir + eye)), 0.0), power);
#endif
  }
  float peak = max(max(sum.r, sum.g), sum.b);
  lampMoon /= 1.0 + 0.55 * peak;
  streak /= 1.0 + 0.55 * peak;
  return sum / (1.0 + 0.55 * peak);
}
`;

/** Cheap value noise over the world, for texture variation. */
export { NOISE_GLSL } from './noise';

/**
 * Where a world point is drawn (world materials and the Elder Signs' glow): the sanity-driven
 * non-Euclidean displacement, and PS1 vertex snapping of clip positions to the low-res pixel grid.
 */
export const SPACE_GLSL = /* glsl */ `
uniform float uTime;
uniform vec2 uRes;
uniform float uSnap;
uniform float uDisplace;
uniform vec3 uCamPos;
uniform float uDispAmp;
uniform float uDispFreq;
uniform float uDispSafe;
uniform float uDispFull;
uniform float uTwist;
uniform float uLean;

// Non-Euclidean distortion. Nothing moves near the camera, so combat stays readable.
vec3 displace(vec3 wp) {
  vec3 rel = wp - uCamPos;
  float d = length(rel.xz);
  float w = smoothstep(uDispSafe, uDispFull, d) * uDisplace;
  if (w <= 0.0) return wp;
  float f = uDispFreq;
  wp += w * uDispAmp * vec3(
    sin(wp.y * f * 1.7 + wp.z * f + uTime * 1.3),
    0.5 * sin(wp.x * f + wp.z * f * 0.8 + uTime * 0.9),
    sin(wp.x * f * 1.3 + wp.y * f * 1.9 + uTime * 1.1));
  float h = max(0.0, wp.y - (uCamPos.y - 1.6)); // round 26: what stands tall leans in toward whoever is losing their mind, its top the most
  wp.xz -= normalize(rel.xz + vec2(1e-4)) * w * uLean * h * h;
  float a = w * uTwist * sin(uTime * 0.21 + d * 0.05);
  rel = wp - uCamPos;
  wp.xz = uCamPos.xz + mat2(cos(a), sin(a), -sin(a), cos(a)) * rel.xz;
  return wp;
}

vec4 snap(vec4 clip) {
  if (uSnap > 0.0 && clip.w > 0.0) {
    vec2 grid = uRes * 0.5 / uSnap;
    clip.xy = floor(clip.xy / clip.w * grid + 0.5) / grid * clip.w;
  }
  return clip;
}
`;
