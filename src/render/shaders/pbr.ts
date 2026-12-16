// Moving meshes use their undeformed positions. Directional materials can
// rotate the projection per connected piece, even in a single merged draw.
export const GRAIN_VARYINGS = /* glsl */ `
#if defined(REST_GRAIN) || defined(ORIENT_GRAIN)
varying vec3 vGrainPos;
varying vec3 vGrainNormal;
#endif
`;

export const GRAIN_VERT = /* glsl */ `
#ifdef REST_CLOTH
attribute vec3 aClothRest;
#endif
#ifdef ORIENT_GRAIN
attribute vec3 aGrainAxis;
#endif
`;

export const GRAIN_PLACE = /* glsl */ `
#if defined(REST_GRAIN) || defined(ORIENT_GRAIN)
#ifdef REST_GRAIN
  vGrainPos = position;
  vGrainNormal = normal;
#ifdef REST_CLOTH
  if (aClothRest.z > 0.0) {
    vGrainPos = vec3(aClothRest.xy, 0.0);
    vGrainNormal = vec3(0, 0, 1);
  }
#endif
#else
  vGrainPos = wp.xyz;
  vGrainNormal = wn;
#endif
#ifdef ORIENT_GRAIN
  vec3 axis = aGrainAxis;
#ifndef REST_GRAIN
  axis = mat3(modelMatrix) * axis;
#endif
  if (dot(axis, axis) > 1e-8) {
    axis = normalize(axis);
    vec3 guide = abs(axis.z) < 0.95 ? vec3(0, 0, 1) : vec3(1, 0, 0);
#ifdef GRAIN_WOOD
    vec3 across = normalize(cross(axis, guide));
    mat3 frame = mat3(across, axis, cross(across, axis));
#else
    vec3 across = normalize(cross(guide, axis));
    mat3 frame = mat3(axis, across, cross(axis, across));
#endif
    vGrainPos = vGrainPos * frame;
    vGrainNormal = vGrainNormal * frame;
  }
#endif
#endif
`;

/**
 * Texture-free surface grain. Each plane returns two slopes (height change per
 * metre) and perceptual roughness. The base colour stays intact. Analytic slopes
 * keep thin grooves continuous across pixel quads and require no tangent UVs.
 * Only one recipe is compiled per program. Distances are in world metres.
 */
export const GRAIN_GLSL = /* glsl */ `
#ifdef PBR
uniform float uGrainLayers[5]; // material membership of the five ground maps

// Hash signed cell indices as integers. Multiplying a distant float cell by
// a fractional constant loses the low bits and repeats every ~97 cells.
float grainHash(vec2 cell) {
  uvec2 i = uvec2(ivec2(cell));
  uint h = i.x * 0x9e3779b9u + i.y * 0x85ebca6bu;
  h ^= h >> 16u;
  h *= 0x7feb352du;
  h ^= h >> 15u;
  h *= 0x846ca68bu;
  h ^= h >> 16u;
  return float(h >> 8u) * (1.0 / 16777216.0);
}

// Centred cubic value noise and its two partial derivatives in lattice space.
vec3 grainNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 t = f * f * (3.0 - 2.0 * f);
  float a = grainHash(i), b = grainHash(i + vec2(1, 0));
  float c = grainHash(i + vec2(0, 1)), d = grainHash(i + 1.0);
  vec2 edge = vec2(b - a, c - a);
  float twist = a - b - c + d;
  return vec3(a - 0.5 + dot(edge, t) + twist * t.x * t.y,
              6.0 * f * (1.0 - f) * (edge + twist * t.yx));
}

// Fade each octave before the footprint spans a cell. Periodic features
// disappear at half a cycle per pixel, before they can beat against the grid.
float grainBand(float cells) { return 1.0 - smoothstep(0.35, 0.9, cells); }

vec3 grainOctave(vec2 p, float cells) {
  if (cells >= 0.9) return vec3(0.0);
  return grainNoise(p) * grainBand(cells);
}

vec3 grainPlane(vec2 p, float pixel) {
#ifdef GRAIN_STONE
  // Fractal mineral grain. Rotate the middle octave to break the lattice.
  const mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  vec3 rock = grainOctave(p * 7.0, pixel * 7.0);
  vec3 grit = grainOctave(turn * p * 29.0, pixel * 29.0);
  vec3 sand = grainOctave(p * 93.0, pixel * 93.0);
  vec3 dust = grainOctave(turn * p * 206.0, pixel * 206.0);
  // Cellular pores. The radius fits within the jitter margin, so neighbouring
  // cells meet with zero value and zero slope without a neighbourhood search.
  vec2 cell = turn * p * 63.0;
  float radius = 0.09 + 0.16 * grainHash(floor(cell) - 13.0);
  vec2 centre = radius + (1.0 - 2.0 * radius) * vec2(grainHash(floor(cell)), grainHash(floor(cell) + 71.0));
  vec2 r = (fract(cell) - centre) / radius;
  float bowl = max(0.0, 1.0 - dot(r, r));
  float pits = bowl * smoothstep(-0.15, 0.24, grit.x - sand.x) * grainBand(pixel * 31.5 / radius);
  vec2 slope = 0.09 * rock.yz + 0.18 * sand.yz + (0.17 * grit.yz + 0.19 * dust.yz + 0.9 * r * pits) * turn;
  float mineral = 0.28 * rock.x + 0.30 * grit.x + 0.24 * sand.x + 0.31 * dust.x - 0.33 * bowl * pits;
  return vec3(0.60 * slope, 0.79 - 0.38 * mineral + 0.08 * pits);
#elif defined(GRAIN_WOOD)
  // Growth rings bent around slow knots, with long, much finer fibres.
#ifdef GRAIN_ACROSS
  p = p.yx;
#endif
  vec3 bend = grainNoise(p * vec2(4.0, 2.6) + 16.4);
  vec3 curl = grainNoise(p * vec2(14.0, 4.0) + 8.3);
  float phase = 6.2831853 * (p.x * 17.0 + 2.7 * bend.x + 0.47 * curl.x);
  vec2 rate = vec2(17.0, 0.0) + vec2(10.8, 7.02) * bend.yz + vec2(6.58, 1.88) * curl.yz;
  float band = 1.0 - smoothstep(0.16, 0.48, pixel * length(rate));
  float wave = 0.5 + 0.5 * sin(phase);
  float ring = (wave * wave - 0.375) * band;
  vec3 fibre = grainOctave(p * vec2(162.0, 11.0) + vec2(4.0 * bend.x, 7.0), pixel * 162.0);
  vec2 slope = -0.009 * rate * (wave * cos(phase) * band) + vec2(0.16, 0.011) * fibre.yz;
#ifdef GRAIN_ACROSS
  slope = slope.yx;
#endif
  return vec3(0.64 * slope, 0.59 + 0.14 * ring - 0.22 * fibre.x);
#elif defined(GRAIN_METAL)
  // Brushed metal. Narrow cuts across the lay scatter more than flat ridges.
  vec3 brush = grainOctave(p * vec2(5.0, 142.0), pixel * 142.0);
  vec3 fine = grainOctave(p * vec2(17.0, 291.0) + 11.0, pixel * 291.0);
  vec3 wear = grainOctave(p * vec2(9.0, 27.0) + 23.0, pixel * 27.0);
  float cut = max(0.0, -brush.x - 0.6 * fine.x);
  vec2 slope = vec2(0.003, 0.085) * brush.yz * (1.0 + 2.0 * cut) + vec2(0.01, 0.03) * wear.yz;
  slope += vec2(0.004, 0.07) * fine.yz;
  return vec3(slope, 0.426 + 0.26 * cut - 0.026 * grainBand(pixel * 142.0) + 0.13 * wear.x);
#else
  // Alternating over-under yarns. The crossing and the threads share a phase
  // so the direction of the ridge changes with the thread on top.
  const float yarns = 96.0;
  vec2 phase = p * 3.14159265 * yarns;
  vec2 c = cos(phase), s = sin(phase);
  vec2 thread = 2.0 * c * c - 1.0;
  float over = 0.5 + 0.5 * c.x * c.y;
  float band = 1.0 - smoothstep(0.2, 0.48, pixel * yarns);
  float weave = mix(thread.y, thread.x, over) * band;
  vec2 slope = -4.0 * c * s * vec2(over, 1.0 - over) - 0.5 * s * c.yx * (thread.x - thread.y);
  vec3 nap = grainOctave(p * 19.0, pixel * 19.0);
  return vec3(0.065 * slope * band + 0.035 * nap.yz, 0.87 - 0.07 * weave + 0.1 * nap.x);
#endif
}

struct PbrSurface {
  vec3 normal;
  vec3 albedo;
  float roughness;
};

// Filtering removes relief and roughness variation, never the material's BRDF.
#ifdef GRAIN_METAL
const float meanRoughness = 0.426;
#elif defined(GRAIN_WOOD)
const float meanRoughness = 0.59;
#elif defined(GRAIN_STONE)
const float meanRoughness = 0.79;
#else
const float meanRoughness = 0.87;
#endif

vec4 grainAt(vec3 p, vec3 n, float pixel) {
  float detail = 1.0 - smoothstep(0.05, 0.12, pixel);
  if (detail == 0.0) return vec4(0.0, 0.0, 0.0, meanRoughness);
  vec3 w = n * n;
  // Drop negligible planes continuously. Round-off in transformed normals
  // would otherwise run all three noise evaluations even on a flat wall.
  w = max(w * w - 1e-5, 0.0);
  w /= max(dot(w, vec3(1.0)), 1e-6);
  vec3 x = vec3(0.0), y = vec3(0.0), z = vec3(0.0);
  if (w.x > 0.0) x = grainPlane(p.zy, pixel) * w.x;
  if (w.y > 0.0) y = grainPlane(p.xz, pixel) * w.y;
  if (w.z > 0.0) z = grainPlane(p.xy, pixel) * w.z;
  // Lift the plane derivatives into world space, then take only the slope
  // tangent to this face. A flat pattern leaves even a diagonal normal intact.
  vec3 g = vec3(y.x + z.x, x.y + z.y, x.x + y.y);
  return vec4(detail * (g - n * dot(g, n)), mix(meanRoughness, x.z + y.z + z.z, detail));
}
#endif
`;

/**
 * Direct response for the moon, lantern, lamps and windows. The world shader
 * works in display colours and its unit light already includes Lambert's 1/pi.
 * Evaluate reflectance in linear space (gamma 2 approximation), then return
 * the response in those same units. Indirect light stays with the scene.
 */
export const PBR_LIGHT_GLSL = /* glsl */ `
#ifdef PBR
vec3 pbrLight(PbrSurface surface, vec3 l, vec3 v) {
  vec3 n = surface.normal;
  float nl = max(dot(n, l), 0.0);
  if (nl <= 0.0) return vec3(0.0);
  float nv = max(dot(n, v), 0.001);
  vec3 h = (l + v) * inversesqrt(max(dot(l + v, l + v), 1e-6));
  float nh = clamp(dot(n, h), 0.0, 1.0);
  float vh = clamp(dot(v, h), 0.0, 1.0);
  float alpha = surface.roughness * surface.roughness;
  float a2 = alpha * alpha;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  float ggx = a2 / (d * d); // pi * GGX distribution
  float smith = 0.5 / max(nl * sqrt(nv * nv * (1.0 - a2) + a2)
                        + nv * sqrt(nl * nl * (1.0 - a2) + a2), 1e-5);
#ifdef GRAIN_METAL
  const float metallic = 1.0;
#else
  const float metallic = 0.0;
#endif
  vec3 base = surface.albedo * surface.albedo;
  vec3 f0 = mix(vec3(0.04), base, metallic);
  vec3 fresnel = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0);
  vec3 diffuse = (1.0 - metallic) * (1.0 - fresnel) * base;
  return nl * sqrt(diffuse + fresnel * ggx * smith);
}
#endif
`;
