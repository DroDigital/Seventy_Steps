/**
 * The weapon oils as the card draws them (2027-01-02, docs/AFFLICTION_LOOKS.md "The oils"; data/oilLook.ts has the numbers, render/oils lays them). Five matters on one steel:
 *   leeches' oil, a dark film that creeps back toward the hand in slugs; milk of wolfsbane, in beads that dry to a cracked crust and flake off; phosphorus in wax, which has a cold light of its own; rime, needles and hoar that
 *   all lean one way; and the sap of the moon tree, in which the blade is seen again, late.
 * `BLADE_OIL_*`: what it does to the steel under it, in the figures' own material: a stain, no more. `OIL_FILM_*`: the film that lies on it, the steel's own faces pushed out as far as it is thick. `OIL_GROWTH_*`: what stands on
 * it. `OIL_HANG_*`: what hangs from it. `OIL_FALL_*`: what sinks from it like breath. `OIL_LATE_*`: the blade again. All of it lit by what lights the one who holds it, and cut where the world is (`uClipY`, `uGone`).
 */

import { BLADE_OIL_IDS, type BladeOilId } from '../../data/bladeOils';
import { COAT_FX, OIL_FALL, OIL_LATE, OIL_LOOK } from '../../data/oilLook';
import { LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL, SPACE_GLSL } from './common';

const v3 = (c: readonly number[]): string => `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`;
const n4 = (x: number): string => x.toFixed(4);
const each = (pick: (id: BladeOilId) => readonly number[]): string => `vec3[5](${BLADE_OIL_IDS.map((id) => v3(pick(id))).join(', ')})`;
const KINDS = BLADE_OIL_IDS.map((id, i) => `#define OIL_${id.toUpperCase()} ${i}`).join('\n');
/** The cold light of phosphorus, and the warmer of it where it burns. */
const GLOWS = 'vec3(0.91, 0.98, 0.87)';
const BURNS = 'vec3(1.0, 0.84, 0.46)';

/** The steel itself: how it looks through what lies on it. */
export const BLADE_OIL_HEAD = /* glsl */ `
#ifdef BLADE_OIL
varying vec3 vBlade; // where on the weapon: how far along the steel (0 where it begins, 1 at the point), and in metres along it and across it
uniform vec4 uOil; // which oil it is, how much of it is left, how far along it the cloth has come, how far it has dried
uniform vec4 uOilOn; // how far it is worn from the steel by blows, how far its light runs behind (the moon tree's), how it burns, how dry and pale the steel lies (rime)
#endif
`;

export const BLADE_OIL_FRAG = /* glsl */ `
#ifdef BLADE_OIL
  if (uOil.y > 0.004 && vSplat > 0.5) {
    int oil = int(uOil.x + 0.5);
    float along = vBlade.x;
    float thin = step(0.0, along) * (1.0 - smoothstep(uOil.z - 0.03, uOil.z + 0.01, along)) * min(1.0, uOil.y * 1.3);
    float light = clamp(dot(lit, vec3(0.333)), 0.10, 1.2);
    float steel = dot(col, vec3(0.333));
    float smear = vnoise(vec2(vBlade.y * 16.0, vBlade.z * 120.0));
    thin *= (0.62 + 0.38 * smear) * (1.0 - 0.5 * uOilOn.x);
    // Wet, it mirrors: the sky along its flats, in a band that runs as the blade is turned. The steel stays steel under it.
    vec3 mirrored = reflect(-toEye, fn);
    float sky = smoothstep(-0.15, 0.75, mirrored.y + (smear - 0.5) * 0.35);
    vec3 gloss = (uAmbient * 0.9 + uLightColor * uMoonRound * 0.22) * sky * sky * thin * (1.0 - uOil.w);
    if (oil == 0) col = mix(col, col * vec3(0.56, 0.27, 0.23) + vec3(0.075, 0.008, 0.004) * light, thin) + gloss * vec3(0.50, 0.30, 0.26); // thin, it is a brown red one sees the steel through
    else if (oil == 1) col = mix(col, steel * vec3(0.98, 0.94, 1.02) + vec3(0.085, 0.078, 0.098) * light, thin * (0.55 + 0.25 * uOil.w)) + gloss * 0.5;
    else if (oil == 2) col = mix(col, col * vec3(0.96, 1.02, 0.84) + ${GLOWS} * (0.07 + 0.16 * uOilOn.z), thin * (1.0 - 0.7 * uOil.w)) + gloss * 0.3; // what lies on it lights it
    else if (oil == 3) col = mix(col, vec3(steel) * vec3(0.66, 0.82, 1.0) + vec3(0.070, 0.094, 0.115) * light, thin * (0.5 + 0.5 * smear) * (1.0 - 0.7 * uOil.w)); // gone dull with cold
    else { // it mirrors what it mirrored a moment ago: a band of light that slides along it by itself
      float slid = 0.5 + 0.5 * sin(vBlade.y * 11.0 + uOilOn.y * 6.2832);
      col = mix(col, steel * vec3(1.0, 0.93, 1.07), thin * 0.8) + gloss * 0.7;
      col += ${v3(OIL_LATE.rgb)} * (0.14 + 0.45 * light) * pow(slid, 9.0) * thin * (1.0 - uOil.w);
    }
  }
#endif
`;

/** What every one of the coat's materials is told (render/oils/coatView.ts). */
const OIL_GIVEN = /* glsl */ `
${KINDS}
uniform vec4 uOilNow; // which oil; how much of it is left, 1 fresh; how much of it is there at all (one that comes or is wiped off); how far it has dried, 0..1
uniform vec4 uOilBand; // from where to where along the steel it lies, 0 the hand's end, 1 the point; how far blows have worn it off the edge; the seconds since it was laid
uniform vec4 uOilMove; // metres it has crept along the steel; how it burns, 0..1; how far the point hangs down (-1 up, 1 down); how far its edge does
uniform float uClipY;
uniform vec4 uGone;
int oilKind() { return int(uOilNow.x + 0.5); }
/** How far the cloth is past \`u\`, in seconds: what grows there has had as long. */
float oilSince(float u) { return step(uOilBand.x, u + 0.02) * (uOilBand.w + (uOilBand.y - u) * ${n4(COAT_FX.behind)}); }
/** What a blow takes: the edge first, and the part of the blade that strikes. */
float oilStruck(float u, float edge) { return uOilBand.z * smoothstep(0.35, 0.95, edge) * smoothstep(0.05, 0.45, u); }
`;

/** How thick it lies at a place (\`on\`: along, edge, metres along, which side; \`z\`: metres across): over 0 where there is any, about 1 where it stands thickest. */
const OIL_FIELD = /* glsl */ `
float oilDepth(vec4 on, float z) {
  int oil = oilKind();
  float u = on.x, edge = on.y, left = uOilNow.y * uOilNow.z;
  float side = sign(on.w), across = abs(on.w) - 1.0; // (its one side 0, the other, which cuts, 1)
  vec2 at = vec2(on.z - uOilMove.x, z + side * 0.37);
  float laid = smoothstep(uOilBand.x - 0.02, uOilBand.x + 0.01, u) * (1.0 - smoothstep(uOilBand.y - 0.015, uOilBand.y + 0.01, u));
  float before = uOilBand.y < 0.999 ? exp(-abs(u - uOilBand.y + 0.03) * 26.0) * laid : 0.0; // the cloth drives a ridge of it before it
  float gathers = uOilMove.w * (across * 2.0 - 1.0) * 0.5 + uOilMove.z * (u - 0.5) * 0.6; // toward what is lowest: the edge or the back, the point or the hand
  float fine = vnoise(at * vec2(47.0, 130.0) + 11.0);
  float d;
  if (oil == OIL_LEECH) { // in strings, drawn out the way it goes; and that is back to the hand as it lessens: the point is bare first
    float strings = vnoise(at * vec2(11.0, 88.0) + 3.0) * 0.66 + fine * 0.34 - 0.5;
    d = 0.60 * left - 0.9 * u * (1.0 - left) + 0.55 * (1.0 - smoothstep(0.0, 0.14, u)) * left + 1.7 * strings + 0.34 * gathers - 0.50;
  } else if (oil == OIL_ACONITE) { // where milk has run and drawn together
    float runs = vnoise(at * vec2(17.0, 70.0) + 3.0) * 0.6 + fine * 0.4 - 0.5;
    d = 0.72 * left + 1.7 * runs + 0.34 * gathers - 0.52 + 0.16 * uOilNow.w;
  } else if (oil == OIL_PHOSPHORUS) { // in dabs, as wax goes on
    float dabs = vnoise(at * vec2(24.0, 46.0) + 3.0) - 0.5;
    d = 0.60 * left + 2.0 * dabs + 0.3 * (fine - 0.5) + 0.3 * edge * edge + 0.2 * gathers - 0.58;
  } else if (oil == OIL_RIME) { // thickest at the edges and the hand, where it began
    float crust = vnoise(at * vec2(30.0, 60.0) + 3.0) * 0.55 + fine * 0.45 - 0.5;
    d = 0.60 * left + 0.5 * pow(max(edge, 1.0 - across), 3.0) + 0.3 * (1.0 - smoothstep(0.0, 0.2, u)) + 1.5 * crust - 0.74 - 0.2 * uOilNow.w;
  } else d = -1.0; // (the sap lies as thin as breath: the steel's own faces show it)
  d -= 1.1 * oilStruck(u, edge) * (0.75 + 0.5 * fine);
  return (d + before * 0.5) * laid * smoothstep(0.0, 0.1, left) - 0.02;
}
/** Metres it stands out where it is thickest. */
float oilStands() {
  int oil = oilKind();
  return oil == OIL_LEECH ? 0.0030 : oil == OIL_ACONITE ? 0.0016 : oil == OIL_PHOSPHORUS ? 0.0046 : 0.0036;
}
`;

const PLACED = /* glsl */ `
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;
varying float vFog;
vec4 oilPlaced(vec3 wp) {
  vWorld = wp;
  vec4 vp = viewMatrix * vec4(displace(wp), 1.0);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  return snap(projectionMatrix * vp);
}
/** How many metres one of the picture's pixels is, at \`wp\`. */
float oilPixel(vec3 wp) { return -2.0 * (viewMatrix * vec4(wp, 1.0)).z / (projectionMatrix[1][1] * uRes.y); }
`;

/** What falls on it: the moon and the sky, the lantern, the lamps; and what of them it gives back at the eye. */
const OIL_LIT = /* glsl */ `
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform vec3 uLightDir;
uniform float uMoonRound;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uMarkCharacters;
uniform float uCharacterLight;
uniform float uTime;
varying vec3 vWorld;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
${NOISE_GLSL}
float oilSieve(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}
vec3 oilLight(vec3 n, vec3 toEye, float power, out vec3 shine) {
  vec3 to = uLanternPos - vWorld;
  float away = length(to);
  float lantern = lanternFalloff(away);
  to /= max(away, 0.001);
  vec3 light = uAmbient * (1.0 + 0.35 * n.y) + uLightColor * (0.28 * uMoonRound + 0.72 * max(dot(n, uLightDir), 0.0));
  light += (uLanternColor * lantern * (0.35 + 0.65 * max(dot(n, to), 0.0)) + lampLight(vWorld, n, 0.7)) * uCharacterLight;
  light /= 1.0 + 0.3 * max(light.r, max(light.g, light.b));
  shine = uLightColor * pow(max(dot(n, normalize(uLightDir + toEye)), 0.0), power) + uLanternColor * min(lantern, 1.0) * pow(max(dot(n, normalize(to + toEye)), 0.0), power);
  shine += uAmbient * (0.9 * pow(1.0 - max(dot(n, toEye), 0.0), 3.0) + 0.5 * smoothstep(0.35, 0.95, reflect(-toEye, n).y)); // (and the sky: at a low glance, and where it is mirrored)
  return light;
}
void oilCut() { if (vWorld.y < uClipY || dot(vWorld, uGone.xyz) > uGone.w) discard; }
/** \`own\`: what of it is light of its own, which no realm's grade is laid on as on a body's (shaders/common.ts OWN_MARK). */
vec4 oilDrawn(vec3 col, float own) { return vec4(mix(col, uFogColor, vFog * uFogAmount), uMarkCharacters > 0.5 ? mix(0.75, 0.69, own) : 1.0); }
`;

/** What of the cold light a place has now: it breathes, burns up in a blow, and gutters as it dries. */
const OIL_GLOW = /* glsl */ `
vec3 oilGlow(float deep, vec3 p) {
  float breathes = 0.72 + 0.28 * sin(uTime * 2.3 + p.y * 9.0 + p.x * 5.0);
  float dry = uOilNow.w, gutters = mix(1.0, smoothstep(0.35, 0.6, vnoise(vec2(uTime * 7.0, p.y * 6.0))) * (1.0 - 0.75 * dry), smoothstep(0.0, 0.15, dry));
  return mix(${GLOWS}, ${BURNS} * 1.5, uOilMove.y * 0.6) * (0.18 + 0.64 * deep) * breathes * gutters * (1.0 + 1.1 * uOilMove.y);
}
`;

/** One matter's colour where its normal is \`n\`: \`deep\` how thick it stands, \`p\` its place on the blade in metres. */
const OIL_MATTER = /* glsl */ `
const vec3 OIL_RGB[5] = ${each((id) => OIL_LOOK[id].rgb)};
const vec3 OIL_DEEP[5] = ${each((id) => OIL_LOOK[id].deep)};
vec3 oilMatter(vec3 n, float deep, vec2 p, float near, out float own) {
  int oil = oilKind();
  float dry = uOilNow.w, age = 1.0 - uOilNow.y;
  vec3 toEye = normalize(cameraPosition - vWorld), shine;
  vec3 light = oilLight(n, toEye, oil == OIL_LEECH ? 46.0 : oil == OIL_PHOSPHORUS ? 20.0 : 32.0, shine);
  own = 0.0;
  vec2 cell = p * vec2(70.0, 105.0);
  float crack = near * (1.0 - smoothstep(0.03, 0.13, abs(vnoise(cell) - 0.5))); // where it has split as it dried
  if (oil == OIL_LEECH) { // thin it is blood held to the light, thick all but black; and it is wet till it clots
    vec3 body = mix(OIL_RGB[0] * 1.15, OIL_DEEP[0], smoothstep(0.12, 0.8, deep));
    body = mix(body, vec3(0.145, 0.066, 0.040), dry * 0.85) * (1.0 - 0.5 * crack * dry);
    float glance = max(shine.r, max(shine.g, shine.b));
    return body * (light + 0.04) + vec3(1.0, 0.56, 0.42) * glance * smoothstep(0.04, 0.55, glance) * 1.7 * (1.0 - dry); // (what it gives back is warm, and only where it gleams: the night's blue laid on red made the whole blade pink)
  }
  if (oil == OIL_ACONITE) {
    float crust = clamp(age * 0.9 + dry, 0.0, 1.0);
    vec3 body = mix(OIL_RGB[1] * (0.86 + 0.3 * deep), OIL_DEEP[1], crust) * (1.0 - 0.42 * crack * crust);
    return body * light + shine * 0.5 * (1.0 - crust);
  }
  if (oil == OIL_PHOSPHORUS) {
    vec3 wax = mix(OIL_RGB[2], OIL_DEEP[2], dry) * light * (0.58 + 0.25 * deep) + shine * 0.4 * (1.0 - dry);
    vec3 glow = oilGlow(deep, vWorld);
    own = clamp(glow.g * 1.6, 0.0, 1.0);
    return wax + glow;
  }
  if (oil == OIL_RIME) {
    float grain = hash12(floor(p * vec2(330.0, 330.0)));
    vec3 body = mix(OIL_DEEP[3], OIL_RGB[3], clamp(0.35 + 0.75 * deep + 0.25 * (grain - 0.5) * near, 0.0, 1.0));
    return body * (light + 0.05) + vec3(0.9, 0.97, 1.0) * (shine * 0.35 + step(0.978, hash12(floor(p * 210.0) + floor(uTime * 1.6 + grain * 4.0))) * near * 0.5 * light);
  }
  own = 0.5;
  return OIL_RGB[4] * (light * 0.55 + 0.24 * (1.0 - dry)) + shine * 0.8;
}
`;

/** What the cloth and a blow leave bare it does not cover; the rest stands out of the steel, and far off by no less than it takes to be seen. */
export const OIL_FILM_VERT = /* glsl */ `
${SPACE_GLSL}
${NOISE_GLSL}
${OIL_GIVEN}
${OIL_FIELD}
${PLACED}
attribute vec3 aOut;
attribute vec4 aOn;
varying vec4 vOn;
varying vec2 vAt;
varying vec3 vNormal;
varying float vNear;
void main() {
  vOn = aOn;
  vAt = vec2(aOn.z, position.z);
  float deep = clamp(oilDepth(aOn, position.z), 0.0, 1.2);
  vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
  float pixel = oilPixel(wp);
  vNear = 1.0 - smoothstep(0.0035, 0.008, pixel); // (from afar nothing finer than a pixel, which would only flicker)
  float stands = oilStands() * (0.25 + deep) + 0.62 * max(0.0, pixel - 0.004) * smoothstep(0.1, 0.5, deep);
  wp += normalize(mat3(modelMatrix) * aOut) * (deep > 0.0 ? 0.0004 + stands : 0.0);
  vNormal = mat3(modelMatrix) * normal;
  gl_Position = oilPlaced(wp);
}
`;

export const OIL_FILM_FRAG = /* glsl */ `
${OIL_GIVEN}
${OIL_LIT}
${OIL_FIELD}
${OIL_GLOW}
${OIL_MATTER}
varying vec4 vOn;
varying vec2 vAt;
varying vec3 vNormal;
varying float vNear;
void main() {
  float deep = oilDepth(vOn, vAt.y);
  vec3 dpx = dFdx(vWorld), dpy = dFdy(vWorld);
  float h = max(deep, 0.0) * oilStands();
  float hx = dFdx(h), hy = dFdy(h);
  oilCut();
  if (deep <= 0.0) discard;
  vec3 n = normalize(vNormal);
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
  float det = dot(dpx, r1);
  vec3 slope = sign(det) * (hx * r1 + hy * r2) / max(abs(det), 1e-9);
  slope *= min(1.0, 1.4 / max(length(slope), 1e-4));
  float own;
  vec3 col = oilMatter(normalize(n - slope), clamp(deep, 0.0, 1.0), vAt, vNear, own);
  gl_FragColor = oilDrawn(col, own);
}
`;

/** What stands on the steel: a rod of six sides, of which each oil makes its own thing: \`position\` is round it (x, y) and along it (z, 0 the foot). */
export const OIL_GROWTH_VERT = /* glsl */ `
${SPACE_GLSL}
${NOISE_GLSL}
${OIL_GIVEN}
${PLACED}
attribute vec4 aRoot; // where it stands, and how far along the steel
attribute vec4 aWay; // the way out of the steel there, and how near an edge
attribute vec4 aSize; // how long, how wide, two numbers of its own
varying vec3 vNormal;
varying float vTip; // 0 its foot, 1 its tip
varying vec2 vAt;
varying float vNear;
void main() {
  int oil = oilKind();
  float u = aRoot.w, edge = aWay.w, own = aSize.z, other = aSize.w, left = uOilNow.y, dry = uOilNow.w;
  float since = oilSince(u) - own * 0.3;
  float comes = clamp(since / (oil == OIL_RIME ? 0.09 : 0.35), 0.0, 1.0);
  if (oil == OIL_RIME) comes *= 1.0 + 0.35 * exp(-max(since, 0.0) * 9.0) * step(0.0, since); // (it starts out of the steel, and settles)
  float keeps = 1.0 - smoothstep(other - 0.10, other + 0.02, oilStruck(u, edge)); // what the blows have broken off
  float size = comes * keeps * uOilNow.z;
  vec3 out_ = aWay.xyz, along = vec3(0.0, -1.0, 0.0);
  along = normalize(along - out_ * dot(along, out_) + vec3(1e-4, 0.0, 0.0));
  vec3 aside = cross(out_, along);
  vec3 root = (modelMatrix * vec4(aRoot.xyz, 1.0)).xyz;
  float pixel = oilPixel(root);
  float t = position.z, longer = aSize.x, wide = aSize.y, r = 0.0;
  vec2 round_ = position.xy;
  vec3 at, n;
  if (oil == OIL_RIME) { // a needle, leaning to the point as all of them do
    size *= smoothstep(other * 0.9 - 0.10, other * 0.9 + 0.12, left * 1.05) * (1.0 - 0.8 * dry * (0.6 + 0.4 * own));
    vec3 axis = normalize(out_ * (0.42 + 0.35 * own) + along * 0.95 + aside * 0.30);
    vec3 a = normalize(cross(axis, aside)), b = cross(axis, a);
    wide = max(wide * min(1.0, size * 1.3), 0.62 * pixel * step(0.02, size)) * (1.0 + 0.5 * dry);
    r = wide * (1.0 - t * t) * (t < 0.01 ? 0.7 : 1.0);
    longer = max(longer, (1.2 + 2.0 * own * edge) * pixel);
    at = axis * (t * longer * size) + (a * round_.x + b * round_.y) * r;
    n = a * round_.x + b * round_.y + axis * 0.2;
  } else if (oil == OIL_ACONITE) {
    float crust = smoothstep(own * 0.5, own * 0.5 + 0.35, (1.0 - left) * 1.1 + dry);
    if (other < 0.62) { // a bead of it, that dries away
      size *= 1.0 - crust;
      wide = max(wide * size, 0.72 * pixel * step(0.05, size));
      r = wide * sqrt(max(0.0, 1.0 - t * t));
      at = (along * round_.x * 1.25 + aside * round_.y) * r + out_ * (t * max(longer, wide * 0.7) * size);
      n = normalize((along * round_.x + aside * round_.y) * sqrt(max(0.0, 1.0 - t * t)) + out_ * (t + 0.15));
    } else { // a flake of the crust, that lifts at one end and in the last of it falls
      size *= crust * (1.0 - smoothstep(own * 0.75 + 0.2, own * 0.75 + 0.32, dry));
      wide = max(wide * 1.5 * size, 0.6 * pixel * step(0.05, size));
      r = wide * (t < 0.3 ? t / 0.3 : 1.0) * (0.8 + 0.3 * sin(atan(round_.y, round_.x) * 3.0 + own * 20.0));
      vec2 flat_ = round_ * r;
      float lifts = (0.35 + 1.1 * own) * (0.3 + 0.7 * max(dry, 1.0 - left));
      at = along * flat_.x * 1.3 + aside * flat_.y + out_ * ((flat_.x + wide) * lifts + 0.0008);
      n = normalize(out_ - along * lifts);
    }
  } else if (oil == OIL_PHOSPHORUS) { // a run of wax, along the steel and down from it
    vec3 down = (vec4(0.0, -1.0, 0.0, 0.0) * modelMatrix).xyz;
    vec3 axis = normalize(along * 0.9 + down * (0.2 + 0.9 * edge * other) + out_ * 0.05);
    vec3 a = normalize(cross(axis, aside) + 1e-4), b = cross(axis, a);
    size *= smoothstep(own * 0.8 - 0.1, own * 0.8 + 0.15, left * 1.05) * (1.0 - 0.45 * dry);
    wide = max(wide * size, 0.5 * pixel * step(0.05, size));
    r = wide * sqrt(max(0.0, 1.0 - pow(abs(t * 2.0 - 1.0), 3.0))) * (0.7 + 0.5 * t);
    at = axis * ((t - 0.25) * longer * size) + (a * round_.x + b * round_.y) * r + out_ * wide * 0.3;
    n = a * round_.x + b * round_.y;
  } else if (oil == OIL_LEECH) { // a slug of it on its way to the hand: it draws itself together and out again, as what was steeped in it did
    float beat = fract(uTime * 0.55 + own), drawn = 0.5 + 0.5 * cos(beat * 6.2832);
    longer *= mix(0.72, 1.15, drawn);
    wide *= mix(1.3, 0.86, drawn);
    size *= 1.0 - 0.5 * dry;
    wide = max(wide * size, 0.6 * pixel * step(0.05, size));
    float q = t * 2.0 - 1.0;
    r = wide * pow(max(0.0, 1.0 - q * q), 0.42) * (0.82 + 0.28 * q); // (its tail thicker than its head, which goes before)
    at = along * (q * 0.5 * longer * size) + (aside * round_.x + out_ * round_.y * 0.85) * r + out_ * wide * (0.25 + 0.7 * (1.0 - drawn) * (1.0 - q * q));
    n = aside * round_.x + out_ * round_.y;
  } else { // a bead of sap
    size *= smoothstep(own * 0.8 - 0.1, own * 0.8 + 0.15, left * 1.05) * (1.0 - dry);
    wide = max(wide * size, 0.5 * pixel * step(0.05, size));
    r = wide * sqrt(max(0.0, 1.0 - t * t));
    at = (along * round_.x + aside * round_.y) * r + out_ * (t * max(longer * size, wide * 0.8));
    n = normalize((along * round_.x + aside * round_.y) * sqrt(max(0.0, 1.0 - t * t)) + out_ * (t + 0.15));
  }
  vTip = t;
  vAt = vec2(aRoot.y, aRoot.z) + at.yz;
  vNear = 1.0 - smoothstep(0.0035, 0.008, pixel);
  vNormal = mat3(modelMatrix) * n;
  vec3 wp = root + mat3(modelMatrix) * at;
  gl_Position = size < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : oilPlaced(wp);
}
`;

export const OIL_GROWTH_FRAG = /* glsl */ `
${OIL_GIVEN}
${OIL_LIT}
${OIL_GLOW}
${OIL_MATTER}
varying vec3 vNormal;
varying float vTip;
varying vec2 vAt;
varying float vNear;
void main() {
  vec3 facet = cross(dFdx(vWorld), dFdy(vWorld));
  oilCut();
  int oil = oilKind();
  vec3 n = normalize(vNormal);
  if (oil == OIL_RIME && dot(facet, facet) > 1e-16) n = normalize(mix(n, normalize(facet), 0.6 * vNear)); // (ice has faces)
  float own;
  vec3 col = oilMatter(n, oil == OIL_RIME ? 0.35 + 0.6 * vTip : 0.8, vAt, oil == OIL_ACONITE ? vNear * 0.5 : vNear, own);
  gl_FragColor = oilDrawn(col, own);
}
`;

/** What hangs from it, in the world: a thread with its drop, from \`aFrom\` to \`aTo\`, never thinner than can be seen. \`position\`: round it (x, y), and along it (z). */
export const OIL_HANG_VERT = /* glsl */ `
${SPACE_GLSL}
${OIL_GIVEN}
${PLACED}
attribute vec4 aFrom; // its root, and how thick its neck
attribute vec4 aTo; // its end, and how thick the drop there
varying vec3 vNormal;
void main() {
  vec3 way = aTo.xyz - aFrom.xyz;
  float far = max(length(way), 1e-4);
  way /= far;
  vec3 a = normalize(cross(way, vec3(0.31, 0.11, 0.94))), b = cross(way, a);
  float t = position.z;
  float pixel = oilPixel(aFrom.xyz);
  float drop = aTo.w, neck = aFrom.w;
  float in_ = clamp(1.0 - (1.0 - t) * far / max(drop * 3.2, 1e-4), 0.0, 1.0); // (the drop takes up the last of the thread, and runs to a point above)
  float r = max(neck * mix(2.2, 0.8, smoothstep(0.0, 0.3, t)), drop * sin(3.1416 * pow(in_, 1.7)));
  r = t > 0.995 ? 0.0 : max(r, pixel * mix(0.36, 0.62, step(0.2, in_)));
  vec3 wp = mix(aFrom.xyz, aTo.xyz, t) + (a * position.x + b * position.y) * r;
  vNormal = a * position.x + b * position.y + way * (in_ > 0.6 ? (in_ - 0.6) * 2.0 : 0.0);
  gl_Position = drop <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : oilPlaced(wp);
}
`;

export const OIL_HANG_FRAG = /* glsl */ `
${OIL_GIVEN}
${OIL_LIT}
${OIL_GLOW}
${OIL_MATTER}
varying vec3 vNormal;
void main() {
  oilCut();
  float own;
  vec3 col = oilMatter(normalize(vNormal), 0.45, vWorld.xy, 0.0, own);
  if (oilKind() == OIL_RIME) col = mix(col, vec3(0.62, 0.72, 0.80) * dot(col, vec3(0.5)), 0.5); // (melt-water)
  gl_FragColor = oilDrawn(col, own);
}
`;

/** Smoke or cold air that sinks from it (render/oils/smokeFall.ts): in threads the way it falls, sieved, that fray and part as it goes. */
export const OIL_FALL_VERT = /* glsl */ `
${SPACE_GLSL}
${OIL_GIVEN}
${PLACED}
attribute vec4 aSmoke; // metres along the steel; when it came off; its age, 0..1; how much of it there is
varying vec4 vSmoke;
void main() {
  vSmoke = aSmoke;
  gl_Position = oilPlaced(position);
}
`;

export const OIL_FALL_FRAG = /* glsl */ `
${OIL_GIVEN}
${OIL_LIT}
varying vec4 vSmoke;
void main() {
  oilCut();
  float age = vSmoke.z;
  float side = vWorld.x * 0.8 + vWorld.z * 0.6, low = vWorld.y + 0.25 * uTime; // (by where it is, not by what row of it: a sheet that the blade has folded shows no folds)
  side += 0.03 * sin(low * 9.0 + side * 5.0);
  float threads = vnoise(vec2(side * 24.0, low * 3.4)) * 0.6 + vnoise(vec2(side * 57.0 + 5.0, low * 8.0)) * 0.4;
  float needs = 0.24 + 0.34 * age + 0.42 * (1.0 - min(vSmoke.w, 1.0)); // (where it is thin there are fewer threads of it, not a veil of dots)
  float ends = smoothstep(0.0, 0.06, vSmoke.x);
  float a = smoothstep(needs, needs + 0.2, threads) * smoothstep(0.0, 0.10, age) * ends * (1.0 - age * age) * ${n4(OIL_FALL.alpha)};
  vec3 toEye = normalize(cameraPosition - vWorld), shine;
  vec3 light = oilLight(vec3(0.0, 1.0, 0.0), toEye, 8.0, shine);
  vec3 col = (oilKind() == OIL_RIME ? ${v3(OIL_FALL.cold)} : ${v3(OIL_FALL.smoke)}) * (0.34 + 0.66 * light);
  if (oilKind() == OIL_PHOSPHORUS) col += mix(${GLOWS}, ${BURNS}, uOilMove.y * 0.6) * (0.16 + 0.5 * uOilMove.y) * pow(1.0 - age, 2.0) * (1.0 - uOilNow.w); // (lit from where it came)
  if (a < oilSieve(gl_FragCoord.xy)) discard;
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), 1.0);
}
`;

/** The blade again, as it was a moment ago: soft, for one sees through it, and most of it at its outline. */
export const OIL_LATE_VERT = /* glsl */ `
${SPACE_GLSL}
${OIL_GIVEN}
${PLACED}
attribute vec3 aOut;
attribute vec4 aOn;
uniform mat4 uLate[2]; // where the weapon was, in the world
uniform vec2 uLateOn; // how much of each there is
varying vec3 vNormal;
varying float vThere;
varying float vAlong;
varying float vEdge;
void main() {
  mat4 was = uLate[gl_InstanceID];
  vec3 wp = (was * vec4(position, 1.0)).xyz;
  float pixel = oilPixel(wp);
  wp += normalize(mat3(was) * aOut) * (0.0006 + 0.6 * max(0.0, pixel - 0.004));
  vNormal = mat3(was) * normal;
  vAlong = aOn.x;
  vEdge = aOn.y;
  vThere = (gl_InstanceID == 0 ? uLateOn.x : uLateOn.y) * uOilNow.z * (1.0 - smoothstep(uOilBand.y - 0.05, uOilBand.y + 0.01, aOn.x)) * smoothstep(uOilBand.x - 0.02, uOilBand.x + 0.01, aOn.x) * (1.0 + 0.6 * smoothstep(0.0035, 0.012, pixel));
  gl_Position = vThere < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : oilPlaced(wp);
}
`;

export const OIL_LATE_FRAG = /* glsl */ `
${OIL_GIVEN}
${OIL_LIT}
varying vec3 vNormal;
varying float vThere;
varying float vAlong;
varying float vEdge;
void main() {
  oilCut();
  vec3 toEye = normalize(cameraPosition - vWorld), shine;
  vec3 n = normalize(vNormal);
  vec3 light = oilLight(n, toEye, 22.0, shine);
  float rim = max(smoothstep(0.55, 1.0, vEdge), 1.0 - abs(dot(n, toEye)));
  float runs = 0.5 + 0.5 * sin(vAlong * 9.0 - uTime * 1.7); // (a light that goes along it)
  vec3 col = mix(${v3(OIL_LATE.rgb)}, ${v3(OIL_LOOK.moontree.deep)}, rim) * (0.42 + 0.62 * light) + shine * 0.5;
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), min(0.92, vThere * (0.24 + 0.72 * rim + 0.2 * runs * runs)) * (0.3 + 0.7 * smoothstep(0.0, 0.3, vAlong)));
}
`;
