/**
 * What a blow leaves lying on the ground (2026-12-28; render/spatPools.ts): venom, ichor, slime, a mire, muck. It was a flat round with a stone's or a
 * cloth's pattern on it that shone by itself, and on a dark floor it lay there like a sheet of paper. It is a thin wet sheet now, darker than the
 * floor, that ran out in tongues: the stones about it are soaked, drops lie flung beyond it, at its rounded lip the floor still shows, and in it the
 * stuff lies thicker here and thinner there and slowly moves, with bubbles that swell and burst. The moon, the lamps and the lantern light it, and
 * its uneven skin breaks each of them into small gleams. It gives a little light of its own, the most of it along its edge, for a pool that hurts has
 * to be seen in the dark, and where it ends. Dust has none of the wet. Render only; how it gleams is the water's (shaders/water.ts: `lampGlints`,
 * `glitter`), its colour is laid on by how much of it is there (premultiplied), and what gleams or shines gleams as bright where it is thin.
 */

import { SPAT } from '../../data/fxTuning';
import { LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './common';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';
import { WATER_GLSL } from './water';

const f = (n: number): string => n.toFixed(4);

export const SPAT_VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
attribute float aEdge; // metres in from its edge; less than none beyond it, where the drops are
varying vec3 vWorld;
varying vec3 vPool; // where in the pool, from its middle, and metres in from its edge
varying float vFog;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vPool = vec3(position.xz, aEdge);
  wp.xyz = displace(wp.xyz);
  vec4 vp = viewMatrix * wp;
  gl_Position = projectionMatrix * vp; // (unsnapped, as the floor it lies on is)
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

export const SPAT_FRAG = /* glsl */ `
#define NO_MIRROR
uniform vec3 uCamPos;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform vec3 uAmbient;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uTime;
uniform vec3 uInk; // the stuff's own colour
uniform vec3 uShine; // the light it gives of itself
uniform vec4 uPool; // metres of its edge that are not there (it runs out from its middle, and draws in as it dries); how much of it is left to see; 1 dust, 0 a liquid; 1 under the sky, 0 under a roof
uniform vec3 uTorn; // metres its edge is torn in and out; metres beyond it to which drops were flung; how many there may be about it
uniform float uSeed;
varying vec3 vWorld;
varying vec3 vPool;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
${NOISE_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${WATER_GLSL}

// The bubbles of one size, a cell each: the way a skin slopes (xy), whether one is there (z), and the ring of one that has just burst (w).
vec4 bubbles(vec2 p, float t) {
  vec2 cell = floor(p);
  float h = hash12(cell + 3.7);
  float clock = t / (1.9 + 3.0 * h) + h * 11.0;
  float turn = floor(clock);
  float age = fract(clock);
  float on = step(0.55, hash12(cell * 1.31 + turn));
  vec2 d = p - cell - 0.32 - 0.36 * vec2(hash12(cell + turn * 3.1), hash12(cell * 2.3 + turn * 5.3));
  float far = length(d);
  float swells = (0.08 + 0.16 * h) * smoothstep(0.0, 0.6, age);
  float skin = on * step(age, 0.8) * step(far, swells);
  float burst = clamp((age - 0.8) * 5.0, 0.0, 1.0);
  float ring = on * step(0.8, age) * (1.0 - burst) * (1.0 - smoothstep(0.0, 0.05, abs(far - swells - burst * 0.07)));
  return vec4(d / max(swells, 0.01) * skin, skin, ring);
}

// The way a value rises over the ground, for each metre.
vec2 risesOver(float value, vec2 at) {
  vec2 dx = dFdx(at), dy = dFdy(at);
  float det = dx.x * dy.y - dx.y * dy.x;
  return abs(det) < 1e-9 ? vec2(0.0) : vec2(dFdx(value) * dy.y - dFdy(value) * dx.y, dFdy(value) * dx.x - dFdx(value) * dy.x) / det;
}

// How thick the stuff lies (0..1): it swims.
float thickAt(vec2 p, vec2 swim) {
  return vnoise(p * 1.5 + swim * 2.4 + 11.0) * 0.6 + vnoise(p * 4.3 - swim * 1.6) * 0.4;
}

void main() {
  float dust = uPool.z;
  vec2 p = vPool.xy + uSeed * 37.0;
  float t = uTime + uSeed * 19.0;
  float foot = footOf(vWorld.xz); // metres of ground to a pixel
  vec3 face = normalize(cross(dFdx(vWorld), dFdy(vWorld))); // the ground's slope under it, for the shadows on it
  if (face.y < 0.0) face = -face;
  float torn = vnoise(p * 1.7) * 0.5 + vnoise(p * 4.1 + 7.0) * 0.32 + vnoise(p * 9.7 + 3.0) * 0.18;
  float edge = vPool.z - uPool.x + uTorn.x * 2.0 * (0.5 - torn);
  vec2 out_ = -risesOver(edge, vPool.xy);
  bool isDrop = false;
  if (edge <= 0.0) { // beyond it: a drop, flung from its middle and so longer that way than it is broad, or stone it has soaked
    float flung = 1.0 + edge / uTorn.y; // 1 at its edge, none where the last drop fell
    vec2 at = vec2((atan(vPool.y, vPool.x) / 6.28318 + 0.5) * uTorn.z, (uPool.x - vPool.z) * ${f(1 / (SPAT.drops * 1.7))} + uSeed * 7.0);
    vec2 cell = floor(at);
    vec2 drop = at - cell - 0.5 - 0.5 * (vec2(hash12(cell + 9.1), hash12(cell * 2.3 + 5.7)) - 0.5);
    float wide = (0.1 + 0.24 * hash12(cell * 1.9 + 2.3)) * (0.45 + 0.55 * flung);
    isDrop = flung > 0.0 && hash12(cell * 1.7 + 3.1) <= 0.7 * flung && length(drop) < wide;
    if (!isDrop) {
      float soaked = clamp(1.0 + edge / ${f(SPAT.soaks)}, 0.0, 1.0) * (1.0 - dust);
      if (soaked <= 0.0) discard;
      gl_FragColor = vec4(uFogColor * vFog * uFogAmount, 1.0) * ${f(SPAT.soaked)} * soaked * soaked * uPool.y;
      return;
    }
    edge = (wide - length(drop)) * ${f(SPAT.drops)};
    out_ = normalize(vPool.xy) * drop.y + vec2(-vPool.y, vPool.x) / max(length(vPool.xy), 0.001) * drop.x;
  }
  if (dust > 0.5 && edge < 0.3 * vnoise(p * 13.0)) discard; // (its edge is strewn)
  vec2 way = out_ / max(length(out_), 0.001);

  vec3 view = uCamPos - vWorld;
  vec3 v = view / max(length(view), 0.001);
  float far = smoothstep(0.02, 0.2, foot); // (what is smaller than a pixel is not drawn, but widens a gleam)
  vec2 swim = vec2(vnoise(p * 0.8 + vec2(0.0, t * 0.09)), vnoise(p * 0.8 + vec2(5.2, -t * 0.07))) - 0.5;
  float here = thickAt(p, swim);
  vec2 slope = (vec2(thickAt(p + vec2(0.07, 0.0), swim), thickAt(p + vec2(0.0, 0.07), swim)) - here) * ${f(-SPAT.uneven / 0.07)};
  vec4 bub = vec4(0.0);
  if (dust < 0.5 && foot < 0.1 && !isDrop) {
    vec4 small = bubbles(p * 5.6 + 9.1, t);
    bub = bubbles(p * 2.9, t);
    bub = (bub.z > 0.0 ? bub : vec4(small.xy, small.z, max(small.w, bub.w))) * (1.0 - smoothstep(0.03, 0.1, foot)) * smoothstep(0.05, 0.2, edge);
  }
  vec2 lean = way * exp(-edge / ${f(SPAT.lip * 0.45)}) * mix(0.9, 0.2, dust) + bub.xy * 0.9 + slope * (1.0 - 0.8 * far); // its lip, its bubbles, its unevenness
  vec3 n = normalize(vec3(lean.x, 1.0, lean.y));
  float spread = mix(${f(SPAT.gleams[0])}, ${f(SPAT.gleams[1])}, far) + 0.4 * dust;

  // What it is of itself, by what falls on it, and what it mirrors: the haze, dully, and the lights.
  float open = uPool.w > 0.0 ? mix(1.0, moonLit(vWorld, face, max(dot(face, uLightDir), 0.0)), uShadow.x) : 0.0; // (as the ground beside it asks: a shadow runs on over the pool)
  float lantern = lanternReaches(vWorld, face);
  float moonward = max(dot(n, normalize(uLightDir)), 0.0);
  vec3 stuff = uInk * (0.45 + 1.1 * here);
  float fres = (0.03 + ${f(SPAT.mirror)} * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0)) * (1.0 - dust);
  vec3 haze = mix(uFogColor * 1.5 + uAmbient * 0.6, uFogColor * 0.25 + uAmbient * 0.5, pow(clamp(reflect(-v, n).y, 0.0, 1.0), 0.45));
  vec3 body = mix(stuff * (uAmbient * 1.4 + uLightColor * (0.12 * uMoonRound + 0.88 * moonward) * (uPool.w > 0.0 ? open : 0.2) + 0.02), haze, fres);
  vec3 lamps = lampLight(vWorld, face, 0.0) + uLanternColor * lanternFalloff(length(uLanternPos - vWorld)) * lantern;
  float moon = open > 0.0 ? glitter(v, n, normalize(uLightDir), spread + 0.0003) * open * moonDisc() * ${f(SPAT.gleam)} : 0.0;
  vec3 cold = heldGlitter(mix(uLightColor, vec3(dot(uLightColor, vec3(0.2126, 0.7152, 0.0722))), 0.85) * moon, ${f(SPAT.most * 0.7)});
  vec3 warm = heldGlitter(lampGlints(vWorld, v, n, face, lantern, spread, 0.003) * ${f(SPAT.gleam)}, ${f(SPAT.most)});

  // The light it gives: along its edge, never thinner than a pixel, for it is seen across a court; in the strands of it; in the skin of a bubble.
  float strands = 1.0 - smoothstep(0.0, 0.09, abs(here - 0.5));
  float own = ${f(SPAT.rim)} * (0.55 + 0.9 * here) * exp(-edge / max(${f(SPAT.lip * 0.5)}, 1.3 * foot));
  own += ${f(SPAT.within)} * (0.35 + 1.3 * strands) * (0.4 + 0.6 * exp(-edge / 0.8)) + 0.12 * bub.z + 0.4 * bub.w;
  own *= (isDrop ? 0.6 : 1.0) * mix(1.0, 0.4, dust);

  float cover = mix(${f(SPAT.thin)}, 0.97, smoothstep(0.0, ${f(SPAT.thins)}, edge * (0.6 + 0.8 * here))); // how much of the floor it hides
  vec3 c = keepWhole(body * cover + cold, lamps * stuff * 0.9 * (1.0 - fres) * cover + warm + uShine * own, 0.0);
  gl_FragColor = vec4(mix(c, uFogColor * cover, vFog * uFogAmount), cover) * uPool.y;
}
`;

/** Its depth alone, where it hides most of the floor (render/spatPools.ts). */
export const SPAT_DEPTH_FRAG = /* glsl */ `
uniform vec4 uPool;
varying vec3 vPool;
void main() {
  if (vPool.z - uPool.x < ${f(SPAT.lip)} || uPool.y < 0.5) discard;
  gl_FragColor = vec4(1.0);
}
`;
