/** Soft two-cascade moon shadows, plus the carried lantern. */
import { MOON_MAPS } from './moonMaps';

export const SHADOW_GLSL = /* glsl */ `
${MOON_MAPS}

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

float moonLitFar(vec3 wp, vec3 n, float ndl) {
  if (uShadowFar.x <= 0.0) return 1.0;
  float slope = 1.0 + 2.0 * (1.0 - ndl);
  vec3 c = (uShadowFarMat * vec4(wp + n * uShadowFar.w * slope, 1.0)).xyz;
  float weight = cascadeWeight(c, 0.7);
  if (weight <= 0.0) return 1.0;
  return mix(1.0, filteredMoon(uShadowFarMap, c, uShadowFar, slope), weight);
}

float moonLit(vec3 wp, vec3 n, float ndl) {
#ifdef FILM
  return filmLit.a; // (found before anything was lit, and soft: shaders/filmLit.ts)
#else
  if (uShadow.x <= 0.0) return 1.0;
  float slope = 1.0 + 2.0 * (1.0 - ndl);
  vec3 c = (uShadowMat * vec4(wp + n * uShadow.w * slope, 1.0)).xyz;
  float weight = cascadeWeight(c, 0.5);
  if (weight <= 0.0) return moonLitFar(wp, n, ndl);
  float nearLit = filteredMoon(uShadowMap, c, uShadow, slope);
  if (weight >= 1.0) return nearLit;
  return mix(moonLitFar(wp, n, ndl), nearLit, weight);
#endif
}

uniform sampler2D uLShadowMap;
uniform mat4 uLShadowView; // world to the lantern's view
uniform mat4 uLShadowProj; // and its view to the map's clip
uniform vec2 uLShadowNF; // near and far
uniform vec4 uLShadow; // strength (0: no shadows), a texel, the bias in metres, the offset along the normal (metres)

// The lantern's depth map holds the window depth of what stands nearest in each direction; the metres it is, along the map's axis.
float lanternDepth(vec2 uv) {
  float d = textureLod(uLShadowMap, uv, 0.0).r; // (its one level, said outright: a read that leaves it to the GPU keeps some from running a branch alone, shaders/displace.ts nearLeft)
  return uLShadowNF.x * uLShadowNF.y / (uLShadowNF.y - d * (uLShadowNF.y - uLShadowNF.x));
}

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

// 1 where the lantern reaches wp (surface normal n), 0 where something solid stands between: four taps, turned, over a map drawn from the far faces of what is solid.
float lanternLit(vec3 wp, vec3 n) {
  if (uLShadow.x <= 0.0) return 1.0;
  vec4 lp = uLShadowView * vec4(wp + n * uLShadow.w, 1.0);
  float z = -lp.z;
  if (z <= uLShadowNF.x || z >= uLShadowNF.y) return 1.0;
  vec4 cl = uLShadowProj * lp;
  vec2 uv = cl.xy / cl.w * 0.5 + 0.5;
  float e = max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 2.0;
  if (e >= 1.0) return 1.0;
  float b = z - (uLShadow.z + 0.01 * z);
  vec2 t = vec2(uLShadow.y) * 1.25;
  // Eight taps in two turns (round 35: four, nearest, made an edge a staircase that crawled as the light moved): the same eight every pixel, so nothing shimmers.
  float lit = step(b, lanternDepth(uv + t * vec2(-0.9, -0.3))) + step(b, lanternDepth(uv + t * vec2(-0.3, -0.9)))
            + step(b, lanternDepth(uv + t * vec2(0.3, -0.9))) + step(b, lanternDepth(uv + t * vec2(0.9, -0.3)))
            + step(b, lanternDepth(uv + t * vec2(0.9, 0.3))) + step(b, lanternDepth(uv + t * vec2(0.3, 0.9)))
            + step(b, lanternDepth(uv + t * vec2(-0.3, 0.9))) + step(b, lanternDepth(uv + t * vec2(-0.9, 0.3)));
  return mix(1.0, 0.125 * lit, 1.0 - smoothstep(0.72, 0.98, e));
}
`;
