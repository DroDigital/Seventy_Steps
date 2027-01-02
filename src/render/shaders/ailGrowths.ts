/**
 * What the afflictions grow on a body (2027-01-02, docs/AFFLICTION_LOOKS.md §4; render/ails/growths.ts says where on it): the crystals and icicles of frost, the boils of poison, the threads that blood and bile hang in, the eyes that
 * open in the skin of one out of their mind. Each instance's `position`, `normal` and bones are those of the vertex it grows from (shaders/ailLayers.ts `ailPlace`), its own corners are in `aShape`; `aLayer` is the body's row, when
 * this one grows (0..1), how much of the affliction there is, metres; `aLag` two numbers of the body's, one more, and its seed.
 * Lit as what lies on the ground is: by the moon and the lantern past what stands between, and by the lamps.
 */

import { LAMPS_GLSL, LANTERN_GLSL } from './common';
import { AIL_NOISE, AIL_PLACE } from './ailLayers';
import { SHADOW_GLSL } from './shadow';

/** What lights each and says where it is seen; `place`: what places it. */
const lightHead = (place: string): string => /* glsl */ `
#define SOFT_STILL
attribute vec3 aShape;
uniform float uFogNear;
uniform float uFogFar;
uniform float uClipY;
uniform vec4 uGone;
uniform vec2 uRes;
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform vec3 uLightDir;
uniform float uCharacterLight;
uniform float uSelfMax;
${LANTERN_GLSL}
${LAMPS_GLSL}
${SHADOW_GLSL}
${place}
varying vec3 vAt; // in the world
varying vec3 vSoft; // the light that comes from everywhere about it
varying vec3 vMoonlight; // and what comes straight from the moon,
varying vec3 vLanternlight; // and from the lantern
varying float vFog;
vec3 dice3(float a) { return fract(sin(vec3(a * 91.7 + 1.3, a * 37.1 + 4.7, a * 63.3 + 9.1)) * 43758.5453); }
void lightAt(vec3 at, vec3 n) {
  vAt = at;
  vec3 own = uLanternColor * lanternAt(uLanternPos - at) * lanternReaches(at, n) * uCharacterLight;
  vLanternlight = own * min(1.0, uSelfMax / max(max(own.r, max(own.g, own.b)), 0.001)); // (he who carries it would else be white with it)
  vMoonlight = uLightColor * mix(1.0, moonLit(at, n, 1.0), uShadow.x) * uCharacterLight;
  vSoft = uAmbient + lampLight(at, n, 0.3) * uCharacterLight;
}
void stands(vec3 at) { // where it is seen, or that it is not
  vec4 vp = viewMatrix * vec4(at, 1.0);
  vFog = clamp((length(vp.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = at.y < uClipY || dot(at, uGone.xyz) > uGone.w ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vp;
}
float pixelAt(vec3 at) { return 2.0 * distance(cameraPosition, at) / max(projectionMatrix[1][1] * uRes.y, 1.0); } // metres to one of the picture's pixels there
const vec4 NOWHERE = vec4(0.0, 0.0, 2.0, 1.0);
`;
const HEAD = /* glsl */ `
attribute vec4 aLayer;
attribute vec4 aLag;
${lightHead(AIL_PLACE)}
/** How far this one has grown, of what there is: none of them under a seventh of it, all of them at the whole. */
float grown(float much) { return smoothstep(0.0, 1.0, clamp((clamp((much - 0.13) / 0.87, 0.0, 1.0) - aLayer.y * 0.72) / 0.28, 0.0, 1.0)); }
`;

const FRAG_HEAD = /* glsl */ `
uniform vec3 uLightDir;
uniform vec3 uLanternPos;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uMarkCharacters;
uniform float uTime;
varying vec3 vAt;
varying vec3 vSoft;
varying vec3 vMoonlight;
varying vec3 vLanternlight;
varying float vFog;
${AIL_NOISE}
vec3 litBy(vec3 n, float round) { // \`round\`: how far the light comes about a side that is turned from it
  float moon = max((dot(n, uLightDir) + round) / (1.0 + round), 0.0), lamp = max((dot(n, normalize(uLanternPos - vAt)) + round) / (1.0 + round), 0.0);
  return vSoft * (0.78 + 0.22 * n.y) + vMoonlight * moon + vLanternlight * lamp;
}
vec3 glintOf(vec3 n, vec3 eye, float power) {
  return vMoonlight * pow(max(dot(n, normalize(uLightDir + eye)), 0.0), power) + vLanternlight * pow(max(dot(n, normalize(normalize(uLanternPos - vAt) + eye)), 0.0), power)
    + vSoft * 0.5 * pow(max(dot(n, normalize(vec3(0.0, 1.0, 0.0) + eye)), 0.0), power);
}
vec4 seen(vec3 col) { return vec4(mix(col / (1.0 + 0.35 * max(col.r, max(col.g, col.b))), uFogColor, vFog * uFogAmount), uMarkCharacters > 0.5 ? 0.75 : 1.0); }
`;

/** A cluster of crystals: needles that stand off the skin and lean to where the cold came from, icicles where the skin hangs over. `aLag.xy`: which way the cold came from; `aShape`: across, along (0 at the skin, 1 at the point), across. */
export const CRYSTAL_VERT = /* glsl */ `
${HEAD}
varying vec2 vIce; // how far along it, its own shade
void main() {
  vec3 wp, n;
  vec4 foot;
  float there = ailPlace(int(aLayer.x + 0.5), wp, n, foot);
  vec3 r = dice3(aLayer.y + aLag.w);
  float hangs = smoothstep(0.05, -0.45, n.y);
  float faces = dot(normalize(n.xz + 1e-4), aLag.xy) * length(n.xz);
  float g = grown(aLayer.z) * there * mix(smoothstep(-1.0, 0.35, faces + 0.9 * max(n.y, 0.0)), 1.0, hangs);
  if (g < 0.02) { gl_Position = NOWHERE; return; }
  vec3 up = normalize(mix(normalize(n + vec3(aLag.x, 0.25, aLag.y) * 0.75), vec3(0.0, -1.0, 0.0), hangs * 0.96));
  vec3 side = normalize(cross(up, abs(up.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
  float turn = r.x * 6.2832;
  side = side * cos(turn) + cross(up, side) * sin(turn);
  float size = aLayer.w * (0.55 + 1.1 * r.y * r.y) * g;
  vec3 s = aShape * vec3(mix(1.0, 0.55, hangs), mix(1.0, 1.75, hangs * r.z), mix(1.0, 0.55, hangs)) * size;
  vec3 at = wp + side * s.x + up * (s.y - 0.06 * size) + cross(up, side) * s.z;
  lightAt(wp + n * 0.05, n);
  vAt = at;
  vIce = vec2(aShape.y, r.z);
  stands(at);
}
`;
export const CRYSTAL_FRAG = /* glsl */ `
${FRAG_HEAD}
varying vec2 vIce;
void main() {
  vec3 n = normalize(cross(dFdx(vAt), dFdy(vAt)));
  vec3 eye = normalize(cameraPosition - vAt);
  if (dot(n, eye) < 0.0) n = -n;
  float h = clamp(vIce.x, 0.0, 1.0);
  vec3 deep = mix(vec3(0.42, 0.56, 0.67), vec3(0.58, 0.71, 0.80), vIce.y), pale = vec3(0.88, 0.93, 0.96);
  vec3 ice = mix(deep, pale, clamp(0.20 + 0.75 * h * h + 0.35 * (vIce.y - 0.5), 0.0, 1.0));
  vec3 by = litBy(n, 0.25) + litBy(-n, 0.6) * 0.45 + 0.03; // one face light and the next dark: it is cut, not rounded; and light goes through it
  vec3 col = ice * mix(vec3(dot(by, vec3(0.333))), by, 0.5); // (by a lantern it would be straw)
  col += glintOf(n, eye, 30.0) * vec3(0.9, 0.97, 1.0) * 1.3;
  gl_FragColor = seen(col);
}
`;

/**
 * Ice that has shot up out of the ground (render/ails/groundIce.ts): it stands a while and sinks as it melts. `aAt`: where, and metres; `aWhen`: when it came, how long it stands, which way it leans, its seed.
 */
export const GROUND_ICE_VERT = /* glsl */ `
attribute vec4 aAt;
attribute vec4 aWhen;
${lightHead('uniform float uTime;')}
varying vec2 vIce;
void main() {
  float age = uTime - aWhen.x, r = fract(aWhen.w * 7.31);
  float g = (1.0 - exp(-max(age, 0.0) * (22.0 + 16.0 * r))) * (1.0 - smoothstep(0.45 + 0.2 * r, 1.0, age / max(aWhen.y, 0.01)));
  if (age < 0.0 || g < 0.02) { gl_Position = NOWHERE; return; }
  vec3 up = normalize(vec3(sin(aWhen.z) * (0.30 + 0.45 * r), 1.0, cos(aWhen.z) * (0.30 + 0.45 * r)));
  vec3 side = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
  vec3 s = aShape * vec3(1.15 - 0.15 * g, g, 1.15 - 0.15 * g) * aAt.w; // (it melts down, not away)
  vec3 at = aAt.xyz + side * s.x + up * (s.y - 0.05 * aAt.w) + cross(up, side) * s.z;
  lightAt(aAt.xyz + vec3(0.0, 0.1, 0.0), vec3(0.0, 1.0, 0.0));
  vAt = at;
  vIce = vec2(aShape.y, r);
  stands(at);
}
`;

/** A boil: it swells, its skin thins to a yellow head with a dent in it, and it breaks and falls in. `aLag.z`: how full they all are since the last hurt. */
export const BOIL_VERT = /* glsl */ `
${HEAD}
varying vec3 vBall; // where on the half ball
varying vec3 vOut;
varying vec3 vBoil; // how ripe it is, how far broken, its own shade
void main() {
  vec3 wp, n;
  vec4 foot;
  float there = ailPlace(int(aLayer.x + 0.5), wp, n, foot);
  vec3 r = dice3(aLayer.y * 1.7 + aLag.w);
  float g = grown(aLayer.z) * there;
  if (g < 0.02) { gl_Position = NOWHERE; return; }
  float life = fract(uTime * (0.11 + 0.10 * r.x) + r.y);
  float ripe = smoothstep(0.0, 0.72, life), broken = smoothstep(0.93, 0.965, life);
  float size = aLayer.w * (0.45 + 1.0 * r.z * r.z) * g * (0.35 + 0.65 * ripe) * (1.0 + 0.16 * aLag.z * (0.5 + r.x)) * (1.0 + 0.05 * sin(uTime * 6.0 + r.x * 40.0));
  vec3 side = normalize(cross(n, abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), ahead = cross(n, side);
  vec3 s = aShape;
  float high = mix(0.92, 0.18, broken);
  vec3 at = wp + (side * s.x + ahead * s.z + n * (s.y * high - 0.10)) * size;
  lightAt(wp + n * 0.05, n);
  vAt = at;
  vBall = s;
  vOut = normalize(side * s.x + ahead * s.z + n * s.y * (1.2 - 0.6 * broken));
  vBoil = vec3(ripe, broken, r.x);
  stands(at);
}
`;
export const BOIL_FRAG = /* glsl */ `
${FRAG_HEAD}
varying vec3 vBall;
varying vec3 vOut;
varying vec3 vBoil;
void main() {
  vec3 n = normalize(vOut), eye = normalize(cameraPosition - vAt);
  float up = vBall.y;
  vec3 skin = vec3(0.40, 0.19, 0.10), pus = mix(vec3(0.82, 0.66, 0.20), vec3(0.96, 0.84, 0.36), vBoil.z); // from an angry rim to a yellow head
  vec3 col = mix(skin, pus, smoothstep(0.18, 0.62, up) * (0.25 + 0.75 * vBoil.x));
  col = mix(col, vec3(0.42, 0.33, 0.14), smoothstep(0.93, 0.985, up) * (1.0 - vBoil.y));
  col = mix(col, vec3(0.20, 0.13, 0.06) + 0.10 * (1.0 - up), vBoil.y * smoothstep(0.35, 0.75, up));
  vec3 on = litBy(n, 0.5);
  col *= mix(on, vec3(dot(on, vec3(0.333))), 0.45) * 1.15 + 0.035; // (light goes into it and comes out yellow, whatever it was)
  col += glintOf(n, eye, 42.0) * vec3(1.0, 0.98, 0.85) * 1.1;
  gl_FragColor = seen(col);
}
`;

/**
 * A thread: it gathers where the body hangs over, draws out with a drop at its end, thins, and the drop falls; it swings after a body that moves. `aLag.xy`: which way it is left behind; `aLag.z`: the beat of the heart. `aShape`: across (-1..1), along
 * (0 at the skin, 1 at the drop). Never thinner than a pixel: a broken line is no thread.
 */
export const THREAD_VERT = /* glsl */ `
${HEAD}
uniform vec4 uThread; // how long and how thick (of its metres), how many a second it draws out, how far the drop falls (metres)
varying vec3 vRun; // across, along, how bright the beat is
void main() {
  vec3 wp, n;
  vec4 foot;
  float there = ailPlace(int(aLayer.x + 0.5), wp, n, foot);
  vec3 r = dice3(aLayer.y * 2.3 + aLag.w);
  float g = grown(aLayer.z) * there * smoothstep(0.45, -0.15, n.y);
  if (g < 0.05) { gl_Position = NOWHERE; return; }
  float life = fract(uTime * uThread.z * (0.7 + 0.6 * r.x) + r.y);
  float drawn = smoothstep(0.0, 0.70, life), gone = smoothstep(0.80, 1.0, life);
  float wide = aLayer.w * uThread.y * (0.7 + 0.6 * r.z), most = aLayer.w * uThread.x * (0.35 + 0.9 * r.x * r.x) * g;
  float y = aShape.y;
  float first = gone > 0.0 ? 0.88 : 0.0; // (once it breaks the thread goes back up, and the drop falls)
  float down = y < 0.80 ? y * most * drawn * (1.0 - gone) : most * drawn + (y - 0.9) * wide * 5.0 + gone * gone * uThread.w;
  float thin = y < 0.80 ? mix(1.0, 0.42, y) * (1.0 - 0.8 * gone) : (y > 0.85 && y < 0.97 ? 1.5 : 0.25) * (0.3 + 0.7 * drawn) * (1.0 - smoothstep(0.85, 1.0, gone));
  vec3 at = wp - n * 0.004 + vec3(0.0, -down, 0.0);
  float sway = down * (0.35 + down);
  at.xz += aLag.xy * sway * 1.4 + vec2(sin(uTime * 2.1 + r.x * 30.0), cos(uTime * 1.7 + r.y * 30.0)) * 0.05 * sway;
  at.y = max(at.y, foot.y + 0.01);
  vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
  float px = pixelAt(at);
  at += right * aShape.x * max(wide * thin, px * 0.52 * step(0.02, thin));
  lightAt(wp + n * 0.05, n);
  vAt = at;
  vRun = vec3(aShape.x, y, aLag.z);
  stands(at);
}
`;
export const THREAD_FRAG = /* glsl */ `
${FRAG_HEAD}
uniform vec3 uThreadColour;
varying vec3 vRun;
void main() {
  vec3 eye = normalize(cameraPosition - vAt);
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), eye));
  vec3 n = normalize(eye * (1.0 - 0.7 * vRun.x * vRun.x) + right * vRun.x * 0.8);
  vec3 col = uThreadColour * (litBy(n, 0.6) * (1.25 + 0.5 * vRun.z) + 0.02);
  col += glintOf(n, eye, 20.0) * 0.55;
  gl_FragColor = seen(col);
}
`;

/** An eye in the skin: it opens, looks at whoever looks, and shuts. */
export const EYE_VERT = /* glsl */ `
${HEAD}
varying vec2 vLid; // where on it, -1..1 both ways
varying vec3 vOpen; // how far open; which way it looks
varying vec3 vFace;
void main() {
  vec3 wp, n;
  vec4 foot;
  float there = ailPlace(int(aLayer.x + 0.5), wp, n, foot);
  vec3 r = dice3(aLayer.y * 3.1 + aLag.w);
  float g = smoothstep(0.0, 1.0, clamp((aLayer.z - 0.32 - 0.5 * aLayer.y) / 0.16, 0.0, 1.0)) * there;
  if (g < 0.02) { gl_Position = NOWHERE; return; }
  float t = uTime * (0.16 + 0.12 * r.x) + r.y * 7.0;
  float shut = smoothstep(0.90, 0.94, fract(t)) * (1.0 - smoothstep(0.96, 1.0, fract(t))); // it blinks, now and then
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), n) + 1e-4), up = cross(n, side);
  float lean = (r.z - 0.5) * 1.3;
  vec3 a = side * cos(lean) + up * sin(lean), b = cross(n, a);
  float size = aLayer.w * (0.75 + 0.55 * r.x);
  vec3 at = wp + (a * aShape.x + b * aShape.y * 0.72 + n * (0.14 + 0.30 * aShape.z)) * size;
  lightAt(wp + n * 0.05, n);
  vAt = at;
  vec3 eye = normalize(cameraPosition - wp);
  vLid = aShape.xy;
  vOpen = vec3(g * (1.0 - shut), dot(eye, a), dot(eye, b));
  vFace = normalize(n + (a * aShape.x + b * aShape.y) * 0.5);
  stands(at);
}
`;
export const EYE_FRAG = /* glsl */ `
${FRAG_HEAD}
varying vec2 vLid;
varying vec3 vOpen;
varying vec3 vFace;
void main() {
  float lids = (1.0 - vLid.x * vLid.x) * vOpen.x; // an almond
  float d = abs(vLid.y) - lids * 0.72;
  if (d > 0.20 || abs(vLid.x) > 0.98) discard;
  vec3 n = normalize(vFace), eye = normalize(cameraPosition - vAt);
  vec3 col;
  if (d > 0.0) col = vec3(0.10, 0.065, 0.055); // the rim of it, dark and wet
  else {
    vec2 to = vLid - vOpen.yz * vec2(0.42, 0.34);
    float r = length(to * vec2(1.0, 0.95));
    col = mix(vec3(0.80, 0.74, 0.60), vec3(0.55, 0.30, 0.22), smoothstep(0.55, 1.0, abs(vLid.x)) * 0.7); // old ivory, red in its corners
    col = mix(col, vec3(0.34, 0.24, 0.10), 1.0 - smoothstep(0.42, 0.50, r));
    col = mix(col, vec3(0.008), 1.0 - smoothstep(0.25, 0.31, r));
    col *= 0.55 + 0.45 * smoothstep(-0.02, -0.32, d); // (shaded by its lids)
  }
  col *= litBy(n, 0.8) * 1.25 + 0.16;
  col += glintOf(n, eye, 60.0) * step(d, 0.0) * 1.2;
  gl_FragColor = seen(col);
}
`;

/**
 * The body again, out of its place: a second and a third of it, as a plate exposed twice has them, one drawn in the red of the picture and one in its blue, each a moment late. Behind the true body always, so that what is fought stands clear. `aLag.z`: how far
 * apart they fly as it takes hold; `aLayer.y`: which of them.
 */
export const GHOST_VERT = /* glsl */ `
${HEAD}
varying vec2 vPage;
varying vec3 vTint;
varying float vSeen;
void main() {
  vec3 wp, n;
  vec4 foot;
  float there = ailPlace(int(aLayer.x + 0.5), wp, n, foot);
  float way = aLayer.y < 0.5 ? -1.0 : 1.0, much = aLayer.z * there;
  if (much < 0.02) { gl_Position = NOWHERE; return; }
  float t = uTime * 1.1 + aLag.w * 20.0 + way * 2.0;
  vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
  float high = clamp((wp.y - foot.y) / foot.w, 0.0, 1.3);
  float out1 = aLayer.w * (0.22 + 0.78 * much) * (1.0 + 1.6 * aLag.z) * (0.35 + 0.75 * high); // (its feet hardly leave the ground it stands on)
  vec3 at = wp + right * way * out1 * (0.80 + 0.35 * sin(t)) + vec3(0.0, out1 * 0.22 * sin(t * 1.7 + 1.0) * high, 0.0);
  at.xz += aLag.xy * aLayer.w * (way > 0.0 ? 1.1 : 2.2) + right.xz * 0.16 * aLayer.w * sin(wp.y * 6.0 + uTime * 2.3) * high;
  lightAt(wp, n);
  float turned = 0.5 + 0.5 * dot(n, normalize(uLightDir + vec3(0.0, 0.4, 0.0)));
  vTint = mix(vSoft + vMoonlight * turned + vLanternlight * 0.7, vec3(0.46), 0.55) * (way < 0.0 ? vec3(1.50, 0.80, 0.46) : vec3(0.46, 0.94, 1.34)); // (a second exposure of the plate: it has a light of its own, or nobody would see it by night)
  vPage = uv;
  vec3 view = at - cameraPosition;
  vSeen = smoothstep(0.02, 0.5, much) * smoothstep(0.05, 0.5, abs(dot(n, normalize(view)))); // (its edge is soft)
  stands(cameraPosition + view * (1.0 + aLayer.w * 2.2 / max(length(view), 0.5)));
}
`;
export const GHOST_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uGhost;
varying vec2 vPage;
varying vec3 vTint;
varying float vSeen;
varying float vFog;
void main() {
  vec3 own = texture2D(uMap, vPage).rgb;
  float luma = dot(own, vec3(0.3, 0.59, 0.11));
  gl_FragColor = vec4((mix(own, vec3(luma), 0.7) * 1.5 + 0.17) * vTint * 1.5, vSeen * uGhost * (1.0 - vFog));
}
`;
