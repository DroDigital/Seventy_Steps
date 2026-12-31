/**
 * Standing water on the ground, the one answer to where it is and how it looks (2026-12-31; docs/RAIN.md; the numbers: data/rainTuning.ts).
 *  - `puddleLevel`: how high it stands up the ground's own form at a place, by the land's basins, the wet, how much the ground holds and how level it lies.
 *    The world shader draws by it, the near field's displaced faces stop at it (shaders/displace.ts), the grass goes under by it, and world/puddles.ts says
 *    the same outside the shaders.
 *  - `puddleCover`: how much of a point that leaves under water: the joints first, then all but the crests, then everything.
 *  - `rainRings`, `puddleFace`: what moves on it, as slopes: a ring has no colour, it turns what the water mirrors. A wave smaller than a pixel is given
 *    back as roughness (`s2`), which draws the lamps' images out toward the eye.
 * It had been the joints between the stones that were drawn as water, waves and all, and rings laid over whatever the ground was.
 */

import { PUDDLE, RINGS } from '../../data/rainTuning';
import { SURFACE_RELIEF } from '../../data/surfaceRelief';
import { LAMP_SLOTS } from './common';
import { GLITTER_GLSL } from './glitter';
import { CELL_GLSL } from './noise';

const f = (x: number): string => x.toFixed(5);
const P = PUDDLE;
const TURF = SURFACE_RELIEF.kinds.grass!.pool!;

/** Needs the uniforms uWet, uSoak and uDamp. */
export const PUDDLE_LEVEL_GLSL = /* glsl */ `
${CELL_GLSL}// The level of the water standing at p, a share of the ground's form; under 0, how far outside a puddle's edge p lies. \`up\`: the upright share of the ground's
// normal; \`hold\`: how much of it the ground holds (data/surfaceRelief.ts pool); \`rut\`: how much of a road's own standing water there is.
float puddleLevel(vec2 p, float up, float hold, float rut) {
  if (hold < 0.01 || up < ${f(P.steep[0])}) return -1.0;
  float steep = 1.0 - smoothstep(${f(P.steep[0])}, ${f(P.steep[1])}, up);
  float wet = max(uWet, uSoak);
  float level = -1.0;
  if (wet > 0.01) {
    float basin = ${P.noise.map(([w, scale, shift]) => `${f(w)} * cellNoise(p * ${f(scale)} + ${f(shift)})`).join(' + ')};
    float from = ${f(P.from)} - ${f(P.wet)} * wet + ${f(P.drinks)} * (1.0 - hold) + ${f(P.tilt)} * steep;
    level = (basin - from) * ${f(P.full / P.rim)} - (1.0 - smoothstep(0.0, ${f(P.dry)}, wet)) * ${f(P.full)};
  }
  if (uDamp > 0.01) { // a drowned hall's floor: its joints full, and broad pools
    float basin = cellNoise(p * ${f(P.hall.scale)} + ${f(P.hall.shift)});
    level = max(level, uDamp * hold * max(${f(P.hall.joints)}, (basin - ${f(P.hall.from)}) * ${f(P.full / P.hall.rim)}) - 2.0 * steep);
  }
  if (rut > 0.0) level = max(level, rut * hold * ${f(P.rut)} - 2.0 * steep);
  return clamp(level, -1.0, ${f(P.full)});
}
`;

/** For what grows low: how far down (metres) a point of it goes where a puddle stands over its foot. Needs the level's uniforms. */
export const PUDDLE_DROWNS_GLSL = /* glsl */ `
${PUDDLE_LEVEL_GLSL}
const float PUDDLE_TURF = ${f(TURF)};
float drowns(vec2 foot, float sway, float phase, float up, float hold) {
  if (max(uWet, uSoak) < 0.01) return 0.0;
  float level = puddleLevel(foot, up, hold, 0.0);
  if (level <= 0.0) return 0.0;
  float tall = abs(sway) * 6.25; // (the height of this point above its foot, near enough: a blade's tip is blown 0.16 of its length)
  float under = smoothstep(0.0, ${f(P.grass.under)}, level) * mix(1.0, ${f(P.grass.stands)}, step(${f(1 - P.grass.few)}, fract(phase * 7.31))); // (a few stand out of it)
  return tall * under;
}
`;

const cs = (a: number): string => `vec2(${f(Math.cos(a))}, ${f(Math.sin(a))})`;

const ringLayer = (k: number): string => {
  const { cell, turn, reach, lasts, wave } = RINGS.layers[k]!;
  return `  { // ${cell} m
    float shown = 1.0 - smoothstep(${f(RINGS.lost[0] * wave)}, ${f(RINGS.lost[1] * wave)}, foot);
    s2 += falling * (1.0 - shown) * ${f(RINGS.rough)};
    if (shown > 0.0) sum += rainRing(p, ${cs(turn)}, ${f(cell)}, ${f(reach)}, ${f(lasts)}, ${f(wave)}, falling) * shown;
  }`;
};

/** Where the drops fall, cell by cell (RINGS): the rings and what leaps up where one lands (shaders/rain.ts) ask the same. Needs uTime. */
export const RAIN_CELLS_GLSL = /* glsl */ `
${CELL_GLSL}// Whether a drop has fallen in this cell in its present turn; and where in the cell (0 its middle, in cells), the share of the turn since, and the seconds.
bool dropIn(ivec2 cell, float reach, float lasts, float falling, out vec2 at, out float age, out float secs) {
  float own = cellHash(cell, 1), takes = lasts * (0.8 + 0.4 * own);
  float t = uTime / takes + own * 17.0;
  int turn = int(floor(t)) * 3 + 2;
  age = fract(t);
  secs = age * takes;
  if (cellHash(cell, turn) > falling * ${f(RINGS.share)}) return false;
  at = (0.5 - reach) * (2.0 * vec2(cellHash(cell, turn + 1), cellHash(cell, turn + 2)) - 1.0); // (so far from the cell's middle that the widest ring still ends inside it)
  return true;
}
`;

/** Needs uTime. */
export const RAIN_RINGS_GLSL = /* glsl */ `
${RAIN_CELLS_GLSL}
// One grid of drops, turned by cs: the slope of the ring that is open in p's cell, if one is.
vec2 rainRing(vec2 p, vec2 cs, float size, float reach, float lasts, float wave, float falling) {
  vec2 q = vec2(cs.x * p.x + cs.y * p.y, cs.x * p.y - cs.y * p.x) / size;
  vec2 cell = floor(q), at;
  float age, secs;
  if (!dropIn(ivec2(cell), reach, lasts, falling, at, age, secs)) return vec2(0.0);
  vec2 to = (q - cell - 0.5 - at) * size;
  float d = length(to), front = reach * size * age;
  float x = (d - front) / wave;
  float wide = 0.55 + 0.9 * age; // the ring breaks into more waves as it goes
  float slope = sin(6.28318 * x) * exp(-x * x / (wide * wide)) * (1.0 - age) * (1.0 - age) * smoothstep(0.0, 0.08, age) * smoothstep(reach * size, 0.8 * reach * size, d);
  to *= slope / max(d, 0.0005);
  return vec2(cs.x * to.x - cs.y * to.y, cs.y * to.x + cs.x * to.y);
}

// The rain's rings on a water at p, for a pixel that covers foot metres of it: their slope, and in s2 the spread of the slopes too small to be drawn.
vec2 rainRings(vec2 p, float foot, float falling, inout float s2) {
  vec2 sum = vec2(0.0);
  if (falling < 0.01) return sum;
${RINGS.layers.map((_, k) => ringLayer(k)).join('\n')}
  return sum * ${f(RINGS.slope)};
}
`;

/** Needs PUDDLE_LEVEL_GLSL's uniforms, `fillShare` and `reliefK` (shaders/relief.ts), RAIN_RINGS_GLSL, LAMPS_GLSL with its `lampShades` run, uWind and uWindDir. */
export const PUDDLE_FACE_GLSL = /* glsl */ `
${GLITTER_GLSL}
// How much of a point whose form stands at h (-1: it has none that is read here) lies under water of this level.
float puddleCover(float level, float h) {
  if (level <= 0.0) return 0.0;
  float afar = smoothstep(${f(P.far[0])}, ${f(P.far[1])}, level);
  return h < 0.0 ? afar : mix(afar, fillShare(level, h), reliefK);
}

// The slope of the water's face: the wind's ripples, and the drops' rings.
vec2 puddleFace(vec2 p, float foot, float falling, out float s2) {
  s2 = ${f(P.still)};
  vec2 along = uWindDir, over = vec2(-uWindDir.y, uWindDir.x);
  float a = dot(p, along), b = dot(p, over), warp = 2.2 * vnoise(p * 1.9 + uTime * 0.35);
  float blown = ${f(P.blown)} * (0.4 + 0.6 * uWind) * (1.0 - smoothstep(0.05, 0.22, foot));
  vec2 slope = along * (sin(17.0 * a + warp * 3.0 - uTime * 3.1) + 0.6 * sin(29.0 * a + 7.0 * b + warp * 5.0 - uTime * 4.3)) + over * 0.7 * sin(13.0 * b + 5.0 * a - warp * 4.0 + uTime * 2.3);
  return slope * blown + rainRings(p, foot, falling, s2);
}

// A flame at \`to\`, d metres off, as this water shows it: its image, broken and drawn out by the slopes.
float lampImage(vec3 v, vec3 n, vec3 to, float d, float s2) {
  return glitter(v, n, to / max(d, 0.001), s2 + ${f(P.flame)} / (1.0 + d * d)) / (1.0 + 0.012 * d * d);
}

// What standing water shows of the lamps (2026-12-27): their images, and elsewhere nothing. It took three quarters of all the light that fell on it, from
// wherever that came, and lay in a lit court as a white pane. (2026-12-31: a lamp is seen in it from beyond where its light reaches, as it is seen itself.)
vec3 lampsInWater(vec3 p, vec3 v, vec3 n, float s2) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    if (l.w <= 0.0) continue;
    vec3 to = l.xyz - p;
    float d = length(to);
    float near = 1.0 - smoothstep(l.w, 1.8 * l.w, d);
    if (near <= 0.0) continue;
    float gleam = lampImage(v, n, to, d, s2) * near;
    if (gleam > 0.002) sum += uLampColors[i] * gleam * lampShade[i] * windowLight(i, p) * windowLightAt(p, l.xyz, uLampWindows[i]);
  }
  return sum;
}
`;
