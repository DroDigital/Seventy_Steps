/**
 * How all the water looks (2026-12-23; docs/WATER.md): the sea (shaders/sea.ts) and every inland water (shaders/waterSheet.ts) light their
 * surface with this one chunk. A surface is its mean slope where the waves can be drawn and a spread of slopes (`s2`) where they are too
 * small for the pixel: the spread widens the moon's image into a path that runs to the horizon and a lamp's into a column toward the eye,
 * and keeps the far water from being a perfect mirror. What it mirrors is the world, drawn once from under the surface (render/reflection.ts)
 * where that is this water's (`uReflectLevel`), else the sky's haze. What a lamp or the lantern lit is told apart, and keeps its own colour
 * through the realm's grade (shaders/lightKeep.ts): it was graded with the moonlight, and the lantern laid an olive disc on the sea.
 * The including shader has uTime, uCamPos and the lights' chunks before it.
 */

import { WATER_LIGHT, WAVE_LAYERS, WAVES_MAP } from '../../data/waterTuning';
import { LAMP_SLOTS } from './common';
import { SHADOW_GLSL } from './shadow';

const f = (n: number): string => n.toFixed(5);
const v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(', ')})`;

const layer = (k: number, p: string, t: string): string => {
  const { size, turn, slide, slope } = WAVE_LAYERS[k]!;
  return `{
    vec2 g = wavesTurned(${p}, vec2(${f(Math.cos(turn))}, ${f(Math.sin(turn))}), ${f(1 / size)}, vec2(${f(slide[0] / size)}, ${f(slide[1] / size)}) * ${t});
    sum += g * ${f(slope)};
    s2 += ${f(slope * slope)} * smoothstep(${f(WATER_LIGHT.gone[0] * size)}, ${f(WATER_LIGHT.gone[1] * size)}, foot);
  }`;
};

export const WATER_GLSL = /* glsl */ `
uniform sampler2D uWaves; // the tile of small waves: the slope both ways, the height, the foam's lace (render/waterWaves.ts)
uniform sampler2D uReflect; // the world mirrored in a water, the height that water lies at, and whether it is drawn (render/reflection.ts)
uniform float uReflectOn;
uniform float uReflectLevel;
uniform vec2 uRes;
${SHADOW_GLSL}

// How much of the moon reaches a point of the water: what stands between them, from the moon's own depth maps (one look at each).
float moonOnWater(vec3 p) {
  if (uShadow.x <= 0.0) return 1.0;
  vec3 c = (uShadowMat * vec4(p, 1.0)).xyz;
  float near = cascadeWeight(c, 0.5);
  float lit = near > 0.0 ? textureLod(uShadowMap, vec3(c.xy, c.z - uShadow.z), 0.0) : 1.0;
  if (near < 1.0) {
    vec3 far = (uShadowFarMat * vec4(p, 1.0)).xyz;
    float w = cascadeWeight(far, 0.7) * uShadowFar.x;
    lit = mix(w > 0.0 ? mix(1.0, textureLod(uShadowFarMap, vec3(far.xy, far.z - uShadowFar.z), 0.0), w) : 1.0, lit, near);
  }
  return mix(1.0, lit, uShadow.x);
}

vec2 wavesTurned(vec2 p, vec2 cs, float scale, vec2 slide) {
  vec2 q = vec2(cs.x * p.x + cs.y * p.y, cs.x * p.y - cs.y * p.x) * scale - slide;
  vec2 g = (texture(uWaves, q).xy * 255.0 - 128.0) * ${f(WAVES_MAP.span / 127)};
  return vec2(cs.x * g.x - cs.y * g.y, cs.y * g.x + cs.x * g.y);
}

// The slope of the small waves at p, for a pixel that covers foot metres of water; s2 is the spread of the slopes it cannot show.
vec2 smallWaves(vec2 p, float t, float foot, out float s2) {
  vec2 sum = vec2(0.0);
  s2 = 0.0;
  ${WAVE_LAYERS.map((_, k) => layer(k, 'p', 't')).join('\n  ')}
  return sum;
}

float footOf(vec2 p) {
  return max(length(dFdx(p)), length(dFdy(p)));
}

// The foam's lace at p, drawn out along dir by stretch.
float foamLace(vec2 p, float size, vec2 dir, float stretch) {
  return texture(uWaves, vec2(dot(p, dir) / stretch, dot(p, vec2(-dir.y, dir.x))) / size).a;
}

// Rain on the water: rings that open in cells, each in its own time, here and there, and fade. The slope, and the ring.
vec3 rainRings(vec2 p, float t) {
  vec3 acc = vec3(0.0);
  for (int layer = 0; layer < 2; layer++) {
    vec2 q = p * (layer == 0 ? 1.35 : 2.2) + float(layer) * 17.3;
    vec2 cell = floor(q);
    float h = hash12(cell);
    float period = 0.8 + h * 1.2;
    float turn = floor(t / period + h * 7.1);
    float age = fract(t / period + h * 7.1);
    float on = step(0.4, hash12(cell * 1.7 + turn));
    vec2 centre = cell + 0.2 + 0.6 * vec2(hash12(cell + turn * 3.1), hash12(cell * 2.3 + turn * 5.3));
    vec2 d = q - centre;
    float dist = length(d);
    float off = (dist - age * 0.85) * 8.0;
    float ring = exp(-off * off) * (1.0 - age) * on;
    acc += vec3(d / max(dist, 0.001) * ring * 0.9, ring);
  }
  return acc;
}

// How brightly a surface of mean normal n, its slopes spread by s2, throws a light at direction l to the eye at direction v:
// the share of its facets turned to do it, by how much of a mirror each is there.
float glitter(vec3 v, vec3 n, vec3 l, float s2) {
  vec3 h = v + l;
  if (h.y <= 0.001) return 0.0;
  vec2 z = h.xz / h.y - n.xz / n.y;
  float d = exp(-dot(z, z) / (2.0 * s2)) / (6.28318 * s2);
  float graze = 1.0 - clamp(dot(normalize(h), v), 0.0, 1.0);
  return d * (0.02 + 0.98 * pow(graze, 5.0)) / (4.0 * max(dot(n, v), 0.12));
}
vec3 heldGlitter(vec3 c, float most) {
  return c / (1.0 + max(max(c.r, c.g), c.b) / most);
}

// The lamps and the lantern as such a surface throws them back, but for those something hides from it. face: the plane it lies in; lantern: the share of the lantern's light that comes to it; wide: how
// wide their flames are seen from a metre off.
vec3 lampGlints(vec3 p, vec3 v, vec3 n, vec3 face, float lantern, float spread, float wide) {
  vec3 glint = vec3(0.0);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    if (l.w <= 0.0) continue;
    vec3 to = l.xyz - p;
    float d = length(to);
    float reached = uLampWindows[i].w == 0.0 || uLampWindows[i].w < -1.5 ? paneLight(i, p) : 1.0; // (a great light's beam glints where it falls and nowhere else; a window is seen in the water as it is)
    float gleam = reached * glitter(v, n, to / max(d, 0.001), spread + wide / (1.0 + d * d)) / (1.0 + 0.012 * d * d);
    if (gleam > 0.002 && uLampSlot[i] > -0.5) gleam *= lampShadowOf(int(uLampSlot[i] + 0.5), p, face); // (looked up only where there is a gleam to lose)
    glint += uLampColors[i] * gleam * windowLight(i, p);
  }
  vec3 toLantern = uLanternPos - p;
  float dl = length(toLantern);
  return glint + uLanternColor * lantern * glitter(v, n, toLantern / max(dl, 0.001), spread + wide / (1.0 + dl * dl)) / (1.0 + 0.02 * dl * dl);
}

// What the water shows of itself and gives back. n: its normal with the waves drawn; flat0: without the small ones; s2: the slopes too small to
// draw; open: the share of the moon that is there to be thrown back; body: the water's own colour as the moon and the sky light it; scatter: the share of a lamp's light it gives back from within; foam: 0..1.
// cold and warm: the picture by the night's light and by the lamps'; fres: how much of a mirror it is there.
void shadeWater(vec3 p, vec3 v, vec3 n, vec3 flat0, float s2, float open, vec3 body, vec3 scatter, float foam, vec3 foamTint, out vec3 cold, out vec3 warm, out float fres) {
  float cosv = clamp(dot(n, v), 0.0, 1.0);
  float s = sqrt(s2);
  fres = 0.02 + 0.98 * pow(1.0 - cosv, 5.0 * exp(-2.69 * s)) / (1.0 + 22.7 * pow(s, 1.5)); // (a rough sea seen along itself shows its faces, not its glancing edges)
  vec3 rd = reflect(-v, n);
  rd.y = abs(rd.y);
  vec3 horizon = uFogColor * 1.5 + uAmbient * 0.6;
  vec3 zenith = uFogColor * 0.25 + uAmbient * 0.5;
  vec3 mirror = mix(horizon, zenith, pow(clamp(rd.y, 0.0, 1.0), 0.45)) * 1.25;
#ifndef NO_MIRROR
  if (uReflectOn > 0.5 && abs(uReflectLevel - p.y) < 1.2) { // the world itself, turned over, through the ripples; a light in it drawn out toward the eye by the waves too small to see
    vec2 suv = gl_FragCoord.xy / uRes;
    vec2 ruv = vec2(suv.x, 1.0 - suv.y) + (n.xz - flat0.xz) * vec2(0.5, 0.9) + flat0.xz * vec2(0.03, 0.05);
    float smear = min(s * ${f(WATER_LIGHT.smear)}, 0.09);
    vec3 world = vec3(0.0);
    for (int k = 0; k < 4; k++) world += texture(uReflect, clamp(ruv + vec2(0.0, (float(k) - 1.1) * smear), vec2(0.002), vec2(0.998))).rgb;
    mirror = mix(mirror, world * 0.25 * ${v3(WATER_LIGHT.sheen)}, 0.94);
  }
#endif
  float spread = s2 + ${f(WATER_LIGHT.still)};
  float glit = open > 0.0 ? glitter(v, n, normalize(uLightDir), spread) : 0.0;
  vec3 moonlight = mix(uLightColor, vec3(dot(uLightColor, vec3(0.2126, 0.7152, 0.0722))), ${f(WATER_LIGHT.pale)});
  vec3 moon = heldGlitter(moonlight / max(1.0, 1.6 * max(uLightColor.g, uLightColor.b)) * glit * open * ${f(WATER_LIGHT.moon)}, ${f(WATER_LIGHT.most[0])}); // (a flash is the whole sky's, not a second moon)
  if (glit > 0.01) moon *= moonOnWater(p);

  float lantern = lanternReaches(p, flat0);
  vec3 lamp = lampLight(p, flat0, 0.0) + uLanternColor * lanternFalloff(length(uLanternPos - p)) * lantern;
  vec3 glint = lampGlints(p, v, n, flat0, lantern, spread, 0.02);

  cold = mix(body, mirror, fres) * (1.0 - min(1.0, 1.7 * max(max(moon.r, moon.g), moon.b) / ${f(WATER_LIGHT.most[0])})) + moon; // (what throws the moon back shows the moon, and not the sky as well)
  warm = lamp * scatter * (1.0 - fres) + heldGlitter(glint * ${f(WATER_LIGHT.lamp)}, ${f(WATER_LIGHT.most[1])});
  cold = mix(cold, (uAmbient * 1.6 + uLightColor * uMoonRound * 0.45) * foamTint, foam);
  warm = mix(warm, lamp * 0.55 * foamTint, foam);
  cold /= 1.0 + ${f(WATER_LIGHT.flash[1])} * max(0.0, uAmbient.g - ${f(WATER_LIGHT.flash[0])});
}
`;
