/** The moon's shadows from its two maps, their edges as wide as what throws them stands far off (data/moonlight.ts MOON_EDGE), plus the carried lantern. */
import { LANTERN_SHADOW as L } from '../../data/fxTuning';
import { MOON_EDGE as M } from '../../data/moonlight';
import { LANTERN_CAST_GLSL } from './lanternCast';
import { MOON_MAPS } from './moonMaps';
import { MOON_DISC_GLSL } from './moonFalls';
import { SOFT_SHADOW_GLSL } from './softShadow';

const f = (n: number): string => n.toFixed(4);

/** How much of the moon a point has, by nine looks at either map: for what is small or moves, and has no need of the soft edges the ground's shadows have (`moonReaches`). */
export const MOON_TAPS_GLSL = /* glsl */ `
// Nine bilinear comparison taps reconstruct a separable tent. Smooth sub-texel motion
// and a heavier centre keep a contact edge attached to its caster on both cascades.
float filteredMoon(highp sampler2DShadow map, vec3 c, vec4 setup, float slope) {
  c.z -= setup.z * slope;
  vec2 x = vec2(1.2 * setup.y, 0.0);
  vec2 y = x.yx;
  float lit = 4.0 * textureLod(map, c, 0.0);
  lit += 2.0 * (textureLod(map, c + vec3(x, 0.0), 0.0) + textureLod(map, c - vec3(x, 0.0), 0.0)
              + textureLod(map, c + vec3(y, 0.0), 0.0) + textureLod(map, c - vec3(y, 0.0), 0.0));
  lit += textureLod(map, c + vec3(x + y, 0.0), 0.0) + textureLod(map, c - vec3(x + y, 0.0), 0.0)
       + textureLod(map, c + vec3(x - y, 0.0), 0.0) + textureLod(map, c - vec3(x - y, 0.0), 0.0);
  return lit / 16.0;
}

// How much of the moon herself is out (0: hidden by cloud, and none of what comes straight from her is there: a glint, a path on the water: render/moonOut.ts). It rides on the far map's switch, for the land's program has room for no more.
${MOON_DISC_GLSL}
float moonLitFar(vec3 wp, vec3 n, float ndl) {
  if (uShadowFar.x <= 0.0) return 1.0;
  float slope = 1.0 + 2.0 * (1.0 - ndl);
  vec3 c = (uShadowFarMat * vec4(wp + n * uShadowFar.w * slope, 1.0)).xyz;
  float weight = cascadeWeight(c, 0.7);
  if (weight <= 0.0) return 1.0;
  return mix(1.0, filteredMoon(uShadowFarMap, c, uShadowFar, slope), weight);
}

float moonReaches(vec3 wp, vec3 n, float ndl) {
  if (uShadow.x <= 0.0) return 1.0;
  float slope = 1.0 + 2.0 * (1.0 - ndl);
  vec3 c = (uShadowMat * vec4(wp + n * uShadow.w * slope, 1.0)).xyz;
  float weight = cascadeWeight(c, 0.5), beyond = weight < 1.0 ? moonLitFar(wp, n, ndl) : 1.0;
  return weight <= 0.0 ? beyond : mix(beyond, filteredMoon(uShadowMap, c, uShadow, slope), weight);
}
`;

export const SHADOW_GLSL = /* glsl */ `
${MOON_MAPS}
${SOFT_SHADOW_GLSL}

${MOON_TAPS_GLSL}
// The near map's shadow with the edge the moon gives it (2026-12-31): as wide as what throws it stands far off, so a trunk's shadow is sharp at its
// foot and its crown's soft where it falls across the road. The map only answers whether a point is hidden, not by what; so it is asked again from points farther and
// farther up the way to the moon: what still hides a point eleven metres up stands farther off than that. Every look is held against the
// point's own surface carried on to where the look falls.
float softMoon(highp sampler2DShadow map, mat4 to, vec3 c, vec3 n, vec4 setup, float slope) {
  vec3 across = vec3(to[0][0], to[1][0], to[2][0]);
  float s = length(across); // the map's measure to a metre across the moon's rays, and along them
  float deep = length(vec3(to[0][2], to[1][2], to[2][2]));
  vec3 m = mat3(to) * n;
  vec2 lies = -(m.xy / s) / min(m.z / deep, -0.16) * (deep / s); // how the depth of the point's own surface changes across the map
  c.z -= setup.z * slope;
  vec2 turn = softTurn();
  mat2 spin = mat2(turn.x, turn.y, -turn.y, turn.x);
  float wide = 0.0, was = 0.0, all = 0.0;
  vec4 finds = ${`vec4(${M.finds.map((v) => f(v)).join(', ')})`};
  for (int i = 0; i < 4; i++) {
    float look = finds[i] * ${f(M.breadth)} * s, hides = 0.0;
    for (int k = 0; k < 3; k++) {
      vec2 o = spin * SOFT_SEEDS[k * 6 + 1] * look;
      hides += 1.0 - textureLod(map, vec3(c.xy + o, c.z + dot(lies, o) - finds[i] * deep), 0.0);
    }
    all += hides;
    wide += (finds[i] - was) * hides / 3.0;
    was = finds[i];
  }
  if (all > 11.9) return 0.0; // (hidden wherever it was asked, up to the farthest: no edge comes near)
  wide = clamp(wide * ${f(M.breadth)}, 0.0, ${f(M.most)}) * s + 1.3 * setup.y;
  float lit = 0.0;
  for (int i = 0; i < 12; i++) { // (the inner twelve of sixteen places, from the rim inward)
    vec2 o = spin * SOFT_SEEDS[11 - i] * wide * 1.1547;
    lit += textureLod(map, vec3(c.xy + o, c.z + dot(lies, o)), 0.0);
    if (i == 4 && all < 0.05 && lit > 4.95) return 1.0; // (nothing found that hides it, and nothing close by at five places round about: most of the open land)
  }
  return lit / 12.0;
}

float moonLit(vec3 wp, vec3 n, float ndl) {
  if (uShadow.x <= 0.0) return 1.0;
  float slope = 1.0 + 2.0 * (1.0 - ndl);
  vec3 c = (uShadowMat * vec4(wp + n * uShadow.w * slope, 1.0)).xyz;
  float weight = cascadeWeight(c, 0.5);
  if (weight <= 0.0) return moonLitFar(wp, n, ndl);
  float nearLit = softMoon(uShadowMap, uShadowMat, c, n, uShadow, slope);
  if (weight >= 1.0) return nearLit;
  return mix(moonLitFar(wp, n, ndl), nearLit, weight);
}

uniform highp sampler2D uLShadowMap;
uniform mat4 uLShadowView; // world to the lantern's view
uniform mat4 uLShadowProj; // and its view to the map's clip
uniform vec2 uLShadowNF; // near and far
uniform vec4 uLShadow; // strength (0: no shadows), a texel, the bias in metres, the offset along the normal (metres)

uniform vec4 uLSlab; // the seat back of a rig being ridden, a thin slab in the carriage's frame: half-width (0: no slab), low edge, high edge, the z of its middle plane
uniform mat4 uLSlabInv; // world to that frame

// 1 where the seat back lets the lantern (carried at the driver's hip, in front of it) reach wp, less where the slab stands between: the line from wp to the lantern crosses its plane inside its edges. Only the shade of a plank, not a wall's: a lantern is no point, so the edge blurs as the shade goes behind, the shade is gone a metre or two on, and some light always comes round (round 57: a hard wedge of black across the road behind the chariot was too harsh).
float lanternSlab(vec3 wp) {
  if (uLSlab.x <= 0.0) return 1.0;
  vec3 a = (uLSlabInv * vec4(wp, 1.0)).xyz;
  vec3 b = (uLSlabInv * vec4(uLanternPos, 1.0)).xyz;
  float da = a.z - uLSlab.w, db = b.z - uLSlab.w;
  if (da * db >= 0.0) return 1.0;
  vec3 p = mix(a, b, da / (da - db));
  float beyond = length(vec2(max(abs(p.x) - uLSlab.x, 0.0), max(max(uLSlab.y - p.y, p.y - uLSlab.z), 0.0)));
  float behind = abs(da);
  float cover = 1.0 - smoothstep(0.0, 0.08 + 0.45 * behind, beyond);
  float reach = 1.0 - smoothstep(0.45, 1.5, behind);
  return 1.0 - 0.85 * cover * reach;
}

// 1 where the lantern reaches wp (surface normal n), 0 where something solid stands between, and by and by from the one to the other the farther behind it (shaders/softShadow.ts).
float lanternLit(vec3 wp, vec3 n) {
  if (uLShadow.x <= 0.0) return 1.0;
  vec3 v = (uLShadowView * vec4(wp, 1.0)).xyz, m = mat3(uLShadowView) * n;
  float s = uLShadowProj[0][0];
  v += m * (uLShadow.w - uLShadow.y * v.z / s); // (half a texel more, which grows with the metres)
  float z = -v.z;
  if (z <= uLShadowNF.x || z >= uLShadowNF.y) return 1.0;
  vec2 c = v.xy / z * s;
  float e = max(abs(c.x), abs(c.y));
  if (e >= 1.0) return 1.0;
  float off = dot(m, v); // the lens's distance from the surface the point is on
  vec2 slope = m.xy / (s * (abs(off) < 0.01 ? (off < 0.0 ? -0.01 : 0.01) : off));
  float near1 = 1.0 / z + (uLShadow.z + 0.004 * z) / (z * z) + (abs(slope.x) + abs(slope.y)) * uLShadow.y;
  float lit = softLit(uLShadowMap, vec4(0.5), c, near1, slope, uLShadowNF, ${f(L.broad)} * s, vec2(${f(L.edge[0])} * uLShadow.y * 2.0, ${f(L.edge[1])}), softTurn());
  return mix(1.0, lit, 1.0 - smoothstep(0.72, 0.98, e));
}

${LANTERN_CAST_GLSL}
// The share of the lantern's light that comes to wp (surface normal n) past whatever stands between them: for all that lies on the ground, which must be no lighter there than the ground is.
float lanternReaches(vec3 wp, vec3 n) {
  return mix(1.0, lanternLit(wp, n), uLShadow.x) * lanternSlab(wp) * lanternCast(wp);
}
`;

/** The light on a film laid over the ground (a footprint, a creature's print, a wheel's track): what the ground under it gets at `at`, whose normal is `n`, of the moon and the lantern the `share` it takes. For a vertex shader, after LANTERN_GLSL. */
export const FILM_LIGHT_GLSL = /* glsl */ `
#define SOFT_STILL
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform vec3 uLightDir;
${SHADOW_GLSL}
vec3 filmLight(vec3 at, vec3 n, float share) {
  float moon = mix(1.0, moonLit(at, n, max(dot(n, uLightDir), 0.0)), uShadow.x);
  return uAmbient + (uLightColor * moon + uLanternColor * lanternAt(uLanternPos - at) * lanternReaches(at, n)) * share;
}
`;
