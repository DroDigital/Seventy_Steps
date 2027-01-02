/**
 * The sea's shaders (round 30; made over in round 55). Lifted by the waves of `world/seaSurface.ts` and lit by what is above it: the sky at the glancing
 * angle (a mirror, by Schlick's fresnel), the moon in a path of glitter that sparkles, the lamps and the lantern on the swell near them, the world
 * itself mirrored through the ripples. New in round 55: it knows its own depth (the seabed's window, `world/seabedWindow.ts`), and so is a pale
 * turquoise where the light reaches the bottom and goes through the greens to the black of the deep, thins to nothing where it meets the shore
 * (the bed shows through), washes up the shore in foam that advances and slips back, with a lace left behind it in the shallows; and the rain
 * pocks it with rings, a body that meets it throws rings (render/seaRipples.ts), and the shallows are calmer than the open sea. 2026-12-23
 * (docs/WATER.md): its small waves, its glitter, its mirror and its lamplight are all the water's (shaders/water.ts); its foam is torn along
 * the wind, and rollers break in lines where the bed comes up. 2026-12-31: where a realm's sea has a cold fire in it (`uSeaFire`; render/wonders/seaGlow.ts), it is lit where the water is
 * stirred, and nowhere else: along the lip of a roller as it breaks, in the threads of its lace, at the edge that runs up the sand, round a body in it, under the rain. Colours are display
 * sRGB, as everything; the sea is dark, as ever. Render only.
 */

import { FX, WORLD } from '../../data/tuning';
import { SEA_AIR } from '../../data/waterTuning';
import { AMP_SUM, WAVES_GLSL } from '../seaWaves';
import { RIPPLES_GLSL } from '../seaRipples';
import { FAR_PLACE_GLSL } from './farPlace';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { SEA_BELOW_GLSL } from './seaBelow';
import { FAR_AIR_GLSL, FAR_AIR_UNIFORMS } from './skylineFar';
import { TONE_GLSL } from './tone';
import { WATER_GLSL } from './water';
import { LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './world';

export const SEA_VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uChop;
uniform float uSeaLevel;
${WAVES_GLSL}
varying vec3 vWorld;
varying vec3 vN;
varying float vHigh; // 0..1: how near a crest
#ifdef FAR_SEA
${FAR_PLACE_GLSL}
#endif
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 w = seaWave(wp.xz);
  float mean = 0.5 * ${(AMP_SUM * 0.35).toFixed(5)};
  float chop = uChop;
#ifdef FAR_SEA
  float keep = 1.0 - smoothstep(120.0, 420.0, length(wp.xz - cameraPosition.xz)); // far out its swell is finer than what is drawn of it: it goes into the roughness of the water (below)
  chop *= keep;
#endif
  wp.y = uSeaLevel + (w.x - mean) * chop;
  vN = normalize(vec3(-w.y * chop, 1.0, -w.z * chop));
  vHigh = clamp(w.x / ${AMP_SUM.toFixed(5)} * 1.7, 0.0, 1.0);
  vWorld = wp.xyz;
#ifdef FAR_SEA
  vHigh = mix(0.35, vHigh, keep);
  gl_Position = farClip(wp);
  return;
#endif
  wp.xyz = displace(wp.xyz);
  vec4 vp = viewMatrix * wp;
  gl_Position = snap(projectionMatrix * vp);
}
`;

export const SEA_FRAG = /* glsl */ `
uniform vec3 uCamPos;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform vec3 uAmbient;
uniform vec3 uFogColor;
uniform float uTime;
uniform float uChop;
uniform float uRain; // how hard the rain falls on it
uniform sampler2D uSeaMask;
uniform vec4 uSeaMaskBounds; // world XZ origin and size of the dungeon room mask
uniform sampler2D uSeabed; // the seabed's heights about the investigator (render/seabed.ts; round 55)
uniform vec4 uSeabedWin; // its window: the world cell it begins at (x, z), its size in cells, a cell's size in metres
uniform float uSeabedOn;
uniform vec3 uSeaFire; // the light it gives where it is stirred (none: nothing)
varying vec3 vWorld;
varying vec3 vN;
varying float vHigh;
uniform float uFogNear;
uniform float uFarSea; // whether the water goes on past the far plane (render/sea.ts): where it does not, the fog closes over its end
${FAR_AIR_UNIFORMS}
uniform vec3 uMoonRef;
${LANTERN_GLSL}
${LAMPS_GLSL}
${NOISE_GLSL}
${RIPPLES_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${WATER_GLSL}
${SEA_BELOW_GLSL}
${FAR_AIR_GLSL}
// the air over the water, d metres off: thin enough that it is seen running out to its horizon, and as thick as the land's where the fog of a failing mind closes in
float seaAir(float d) {
  float closing = clamp(uFogAmount * (${FX.fogFar[0].toFixed(1)} / max(uFogFar, 1.0) - 1.0) * 2.0, 0.0, 1.0);
  float most = uFogAmount * mix(${SEA_AIR.edge.toFixed(3)} + ${SEA_AIR.weather.toFixed(3)} * uAir.w, 1.0, max(closing, 1.0 - uFarSea));
  float k = most * clamp((d - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  return 1.0 - (1.0 - k) * exp(-max(d - uFogFar, 0.0) * uAir.x * ${SEA_AIR.beyond.toFixed(3)});
}

// The seabed's height at a point: bilinear over the window's cells, the sea floor outside it.
float bedTexel(vec2 i) {
  vec2 inside = step(uSeabedWin.xy, i) * step(i, uSeabedWin.xy + uSeabedWin.z - 1.0);
  float h = texelFetch(uSeabed, ivec2(mod(i, vec2(uSeabedWin.z))), 0).r;
  return mix(${WORLD.seaFloor.toFixed(1)}, h, inside.x * inside.y);
}
float bedAt(vec2 p) {
  vec2 u = p / uSeabedWin.w - 0.5;
  vec2 i = floor(u);
  vec2 f = u - i;
  return mix(mix(bedTexel(i), bedTexel(i + vec2(1.0, 0.0)), f.x), mix(bedTexel(i + vec2(0.0, 1.0)), bedTexel(i + vec2(1.0, 1.0)), f.x), f.y);
}

// The rollers coming in: where the bed rises under them the water stands up and breaks along lines that run to the shore, each stretch
// of it in its own time, white at the front and a torn lace drawn out behind.
float rollers(vec2 p, float depth, float t, float lace) {
  float phase = depth * 0.62 + t * 0.14 + vnoise(p * 0.13) * 1.6;
  float k = fract(phase);
  float front = smoothstep(0.0, 0.03, k) * (1.0 - smoothstep(0.05, 0.2, k)) * smoothstep(0.25, 0.55, lace + 0.25);
  float trail = (1.0 - smoothstep(0.1, 0.75, k)) * smoothstep(0.42, 0.72, lace) * 0.6;
  return max(front, trail) * smoothstep(2.5, 1.3, depth) * smoothstep(0.3, 0.55, vnoise(p * 0.21 + floor(phase) * 5.7));
}

// The sea's own fire in a place that is stirred: how much of it there is, of 1. Threads along the lip of a roller and the edge of the water, what goes out slowly in the lace behind them, a ring
// about a body, a spark where a drop falls.
float seaFire(vec2 p, float depth, float t, float lace, float fine, float edge, float ring, float breaks, float drops) {
  float thread = smoothstep(0.34, 0.6, lace) * (0.45 + 0.9 * smoothstep(0.35, 0.7, fine));
  float f = 0.0;
  if (depth < 3.0) {
    float phase = depth * 0.62 + t * 0.14 + vnoise(p * 0.13) * 1.6, k = fract(phase); // (rollers, above: the same)
    float here = smoothstep(3.0, 1.6, depth) * smoothstep(0.24, 0.5, vnoise(p * 0.21 + floor(phase) * 5.7));
    float lip = smoothstep(0.0, 0.012, k) * (1.0 - smoothstep(0.02, 0.075, k));
    f = here * (lip * (0.3 + 1.1 * thread) + exp(-k * 5.0) * smoothstep(0.0, 0.03, k) * thread * 0.42);
    float rim = 1.0 - smoothstep(0.0, 0.07, abs(depth - edge));
    f = max(f, rim * (0.22 + 0.9 * thread));
    f = max(f, (1.0 - smoothstep(edge, edge + 0.5, depth)) * thread * 0.16);
  }
  f = max(f, smoothstep(0.8, 1.1, breaks) * thread * 0.3);
  return f + ring * (0.35 + 0.9 * thread) + drops;
}

void main() {
  vec2 roomUv = (vWorld.xz - uSeaMaskBounds.xy) / uSeaMaskBounds.zw;
  if (all(greaterThanEqual(roomUv, vec2(0.0))) && all(lessThan(roomUv, vec2(1.0))) && texture(uSeaMask, roomUv).r > 0.5) discard;
  vec3 view = uCamPos - vWorld;
  float dist = length(view);
  vec3 v = view / max(dist, 0.001);
#ifdef FAR_SEA
  if (uSeabedOn > 0.5 && bedAt(vWorld.xz) > ${(WORLD.seaLevel - 0.4).toFixed(1)}) { // land lies here, that is not drawn so far off: the haze that hides it stands for it
    gl_FragColor = vec4(airAt(-v) * 0.92, 1.0);
    return;
  }
  float depth = 8.0;
#else
  float depth = uSeabedOn > 0.5 ? max(vWorld.y - bedAt(vWorld.xz), 0.0) : 8.0; // metres of water here: the window of the seabed's heights
  // Dry land inside the seabed window. Preserve the depth write and both blend
  // equations (zero source alpha), without lighting an invisible water surface.
  if (depth <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
#endif
  float near = 1.0 - smoothstep(16.0, 44.0, dist); // the rain's rings are a near thing: far off they would only shimmer
  float calm = mix(0.55, 1.0, smoothstep(0.0, 1.6, depth)); // the shallows are quieter than the open sea
  float breeze = (0.55 + 0.45 * uChop) * calm;
  float s2;
  vec2 r = smallWaves(vWorld.xz, uTime, footOf(vWorld.xz), s2) * breeze;
  s2 *= breeze * breeze;
#ifdef FAR_SEA
  s2 += ${SEA_AIR.swell.toFixed(4)} * uChop * uChop * smoothstep(120.0, 420.0, dist); // (and the swell that is no longer drawn)
#endif
  vec3 rings = rippleRings(vWorld.xz, uTime); // where a body has met the water (round 55)
  vec2 rain = uRain > 0.01 && near > 0.0 ? rainRings(vWorld.xz, footOf(vWorld.xz), uRain, s2) * near : vec2(0.0); // and where the rain has
  s2 += 0.012 * min(uRain, 1.0) * (1.0 - near); // (far off the rain only roughens it)
  vec3 n = normalize(vN / vN.y - vec3(r.x + rings.x + rain.x, 0.0, r.y + rings.y + rain.y));

  // The body of the water, by its depth: where the light reaches the bottom it is pale and green, deeper it takes the red, then the green, and is black.
  float slope = 0.5 + 0.5 * dot(n, normalize(uLightDir)); // the swell's faces turned to the moon are lit, those turned away dark
  vec3 deep = vec3(0.028, 0.066, 0.078) + uAmbient * vec3(0.2, 0.38, 0.4) + uLightColor * uMoonRound * vec3(0.02, 0.06, 0.07);
  vec3 shallow = vec3(0.05, 0.15, 0.14) + uAmbient * vec3(0.3, 0.5, 0.46) + uLightColor * uMoonRound * vec3(0.04, 0.12, 0.1) * slope;
  vec3 water = mix(shallow, deep, 1.0 - exp(-depth * 0.36));
  float lean = max(dot(normalize(vWorld.xz - uCamPos.xz + 1e-4), normalize(uLightDir.xz + 1e-4)), 0.0); // looking toward the moon, a crest lets its light through
  vec3 body = water * (0.1 + 1.9 * slope * slope) * (0.5 + 1.1 * vHigh) + uLightColor * uMoonRound * vec3(0.04, 0.12, 0.1) * vHigh * vHigh * (0.35 + 0.9 * lean);

  float foam = 0.0;
  float fire = 0.0; // (the near water's: the far sea has none)
#ifndef FAR_SEA
  // Foam: white where a crest breaks, its lace drawn out down the back of the wave as it passes under it...
  vec2 wind = vec2(0.94, 0.34);
  float lace = foamLace(vWorld.xz + wind * uTime * 0.5, 7.0, wind, 1.7) * 0.6 + foamLace(vWorld.xz + wind * uTime * 0.3, 2.9, wind, 1.3) * 0.4;
  float patches = vnoise(vWorld.xz * 0.055 + vec2(uTime * 0.05, 0.0)); // a sea does not break everywhere at once
  float breaks = vHigh * (0.62 + 0.3 * uChop) + 0.42 * (patches - 0.5);
  foam = smoothstep(0.66, 0.98, breaks) * smoothstep(0.24, 0.62, lace + 0.45 * smoothstep(0.85, 1.15, breaks));
  foam = max(foam, smoothstep(0.38, 0.8, breaks) * smoothstep(0.52, 0.8, lace) * 0.34); // (and what is left of the last one)
  // ...and where the water meets the shore: the rollers come in, the edge runs up and slips back, and a lace of it is left in the shallows behind.
  if (uSeabedOn > 0.5 && depth < 2.5) {
    float surge = 0.18 + 0.14 * sin(uTime * 0.7 + vWorld.x * 0.11 + vWorld.z * 0.07) + 0.05 * sin(uTime * 1.7 + vWorld.z * 0.3);
    float shoreLace = foamLace(vWorld.xz + vec2(uTime * 0.2, 0.0), 3.4, wind, 1.0) * 0.6 + foamLace(vWorld.xz - uTime * 0.12, 1.5, wind, 1.0) * 0.4;
    foam = max(foam, (1.0 - smoothstep(surge, surge + 0.34, depth)) * smoothstep(0.12, 0.42, shoreLace));
    foam = max(foam, (1.0 - smoothstep(surge + 0.5, surge + 1.5, depth)) * smoothstep(0.42, 0.7, shoreLace) * 0.5);
    foam = max(foam, rollers(vWorld.xz, depth, uTime, shoreLace) * (0.5 + 0.35 * uChop));
  }
  foam = clamp(max(foam, rings.z * 0.9), 0.0, 0.78); // the splash's rings
  if (uSeaFire.b > 0.0) {
    float edge = 0.1 + 0.12 * sin(uTime * 0.7 + vWorld.x * 0.11 + vWorld.z * 0.07) + 0.05 * sin(uTime * 1.7 + vWorld.z * 0.3); // (the surge, above)
    float fine = foamLace(vWorld.xz - uTime * 0.12, 1.5, wind, 1.0);
    float drops = smoothstep(0.1, 0.5, length(rain)) * 0.35;
    fire = seaFire(vWorld.xz, uSeabedOn > 0.5 ? depth : 8.0, uTime, lace, fine, max(edge, 0.03), rings.z, breaks, drops);
  }
#endif

  vec3 cold, warm;
  float fres;
  shadeWater(vWorld, v, n, vN, s2, 1.0, body, vec3(0.05, 0.075, 0.07) + shallow * 0.35 * exp(-depth * 0.6), foam, vec3(0.7, 0.76, 0.74), cold, warm, fres);
  vec4 under = seaBelow(vWorld, v, n, depth);
  cold *= 1.0 - 0.55 * under.a * (1.0 - fres);
  warm += under.rgb * (0.3 + 0.7 * (1.0 - fres)) * (1.0 - foam);

#ifndef FAR_SEA
  warm += uSeaFire * fire * (1.0 + 0.5 * fire) + (1.0 - uSeaFire) * step(0.001, uSeaFire.b) * 0.3 * fire * fire * fire; // (whiter where it is brightest)
#endif

  // Thinner in the shallows, where the bed shows through, and nothing at the waterline itself.
  float edge = smoothstep(0.0, 0.16, depth);
  float see = mix(0.34, 1.0, smoothstep(0.1, 1.7, depth));
  float alpha = uSeabedOn > 0.5 ? clamp(max(max(see, fres), max(foam * 0.9, fire)) * edge, 0.0, 1.0) : 1.0;
  float away = length(vWorld.xz - uCamPos.xz);
#ifdef FAR_SEA
  alpha = 1.0;
  vec3 air = airAt(-v);
#else
  vec3 air = uFogColor;
#endif
  gl_FragColor = vec4(mix(keepWhole(cold, warm, 0.0), air, seaAir(away)), alpha);
}
`;
