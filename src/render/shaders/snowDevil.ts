/**
 * A snow devil (2026-12-31; render/wonders/snowDevils.ts): a column of turning snow. It is not a surface: each pixel's line of sight is walked through it a step at a time, and asked at each how much
 * snow there is. That is thickest in a few sheets wound about the middle, which go round with it, torn by a noise that climbs; they lie close at the foot and come apart towards the top, where
 * nothing is left of them. Round the foot is the skirt: snow thrown out and sinking back, and threads of it that run in over the ice. The moon lights the side it is on, and shines through what
 * stands before it; from over it the curtains of the sky give a little of their own. Nothing of it is kept from one moment to the next.
 *
 * Snow hides and does not shine: it is laid on by One and One Minus Its Alpha, and the picture's alpha is left alone (render/blend.ts). The mist is laid by depth in the post pass, so it writes
 * one as far before what stands behind it as it is thick there. It asks the drawn world for what stands before it, and not the depth test.
 */

import { SNOW_DEVILS } from '../../data/wondersFar';
import { SOFT_GLSL } from '../softParticles';
import { LAMP_SLOTS } from './common';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './fxMatter';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

const D = SNOW_DEVILS;
const v3 = (c: readonly number[]): string => `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`;
const f = (x: number): string => x.toFixed(4);

/** Where the column is, and how wide, at so much of its height (0..1): the same in both stages. `head`: its top from over its foot, its height; `own`: a chance of its own; `wide`: metres. */
const BODY_GLSL = /* glsl */ `
vec2 axisAt(float h, vec3 head, float own) {
  float t = uTime, s = own * 40.0, up = max(h, 0.0);
  vec2 bow = vec2(sin(h * 4.6 - t * 1.15 + s) + 0.45 * sin(h * 10.0 - t * 2.1 + s * 1.7), cos(h * 4.0 - t * 0.95 + s * 2.1) + 0.45 * cos(h * 8.9 - t * 1.9 + s)); // (bends run up it)
  return head.xy * pow(up, 1.5) + bow * head.z * 0.026 * smoothstep(0.02, 0.5, h);
}
float wideAt(float h, float wide, float own) {
  float up = clamp(h, 0.0, 1.1), stem = 1.0 - smoothstep(0.12, 0.42, up);
  float pinch = sin(h * (24.0 + 30.0 * own) - uTime * (1.3 + own) + own * 50.0) + 0.55 * sin(h * (57.0 - 21.0 * own) - uTime * 2.3 + own * 17.0); // (its stem pinches and swells as it climbs, in each of them otherwise)
  return wide * (0.27 + 0.33 * up + 1.15 * up * up) * (1.0 + 0.16 * sin(h * 15.0 - uTime * 3.0 + own * 30.0)) * (1.0 + 0.27 * pinch * stem);
}
`;

const ATTRIBUTES = /* glsl */ `
attribute vec4 aFoot; // where it stands, and how wide it is, metres
attribute vec4 aHead; // where its head is from over its foot, how high it is, and how far it has gone round
attribute vec4 aHow; // how much there is of it, how far up it has climbed, how far its column has parted, and how far up that is
attribute vec4 aOwn; // how the ground slopes there, a chance of its own, and how much snow it lifts (its sign: the way it goes round)
attribute vec2 aGo; // how it goes over the ground, metres a second
`;

/** The bound the sight is walked through: its back is drawn. `SKIRT`: of the skirt and not of the column. */
export const DEVIL_VERT = /* glsl */ `
attribute vec2 aRing; // how far up (0..1), and how far round
${ATTRIBUTES}
${MATTER_VERT_GLSL}
${BODY_GLSL}
varying vec3 vAt;
varying vec3 vEye;
varying vec3 vNearby; // what the lantern and the lamps give there
flat varying vec4 vFoot;
flat varying vec4 vHead;
flat varying vec4 vHow;
flat varying vec4 vOwn;
flat varying vec3 vReach; // how far the bound goes from the middle, metres; and the way the snow it has taken up is left behind it, by how long a drag that is
void main() {
  float a = aRing.y * 6.28318530718, h = aRing.x;
  vec2 way = vec2(cos(a), sin(a));
  vec3 at = aFoot.xyz;
  float metres = max(length(uCamPos - (aFoot.xyz + vec3(0.0, 0.3 * aHead.z, 0.0))), 1.0), pixel = 2.0 * metres / (projectionMatrix[1][1] * max(uRes.y, 1.0));
  float wide = max(aFoot.w, 1.5 * pixel);
#ifdef SKIRT
  float reach = ${f(D.skirt.reach)} * (0.6 + 0.4 * aFoot.w), r = reach * (h <= 0.0 || h >= 1.0 ? 0.0 : 1.07);
  float speed = length(aGo);
  vec2 back = -aGo / max(speed, 0.01), out_ = way * r;
  float drag = ${f(D.skirt.drag)} * smoothstep(0.3, 3.0, speed);
  out_ += back * max(dot(out_, back), 0.0) * drag;
  at.xz += out_;
  at.y += h < 0.5 ? dot(out_, aOwn.xy) - 0.7 : ${f(D.skirt.high)} + dot(out_, aOwn.xy);
  vReach = vec3(reach, back * drag);
#else
  float up = h * 1.02, r = h >= 1.0 || h <= 0.0 ? 0.0 : wideAt(up, wide, aOwn.z) * 1.9;
  at += vec3(0.0, up * aHead.z - 0.6 * step(h, 0.0), 0.0);
  at.xz += axisAt(up, aHead.xyz, aOwn.z) + way * r;
  vReach = vec3(wideAt(clamp(up, 0.06, 1.0), wide, aOwn.z) * 1.9, 0.0, 0.0);
#endif
  vec3 shown = displace(at);
  vec4 mv = viewMatrix * vec4(shown, 1.0);
  vAt = at;
  vEye = mv.xyz;
  vFoot = vec4(aFoot.xyz, wide);
  vHead = aHead;
  vHow = vec4(aHow.x * min(1.0, aFoot.w / wide + 0.25), aHow.yzw);
  vOwn = aOwn;
  vec3 near = uLanternColor * matterFalloff(length(uLanternPos - at), uLanternRange);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) if (uLamps[i].w > 0.0) near += uLampColors[i] * matterFalloff(length(uLamps[i].xyz - at), uLamps[i].w);
  vNearby = near / (1.0 + 0.55 * max(max(near.r, near.g), near.b));
  gl_Position = projectionMatrix * mv;
}
`;

/** What the night gives a grain of snow: shared by the column, the skirt and the grains. */
const LIGHT_GLSL = /* glsl */ `
uniform vec3 uLightDir;
vec3 nightOn(float side, float through, float up, float own) {
  float lap = uTime * ${f(6.28318 / D.aurora.lap)} + own * 20.0;
  vec3 sky = mix(${v3(D.aurora.low)}, ${v3(D.aurora.high)}, 0.5 + 0.5 * sin(lap * 0.7 + 2.0)) * (0.55 + 0.45 * sin(lap)) * ${f(D.aurora.strong)} * (0.3 + 0.7 * up);
  return ${v3(D.snow)} * (uAmbient * (0.9 + 0.5 * side) + uLightColor * ${f(D.moon)} * (0.12 + 0.88 * side + through) + sky);
}
`;

export const DEVIL_FRAG = /* glsl */ `
#include <packing>
${MATTER_FRAG_GLSL}
uniform float uTime;
uniform vec2 uProj; // the lens's own two numbers for depth
uniform vec3 uCamPos;
uniform vec3 uAmbient;
uniform vec3 uLightColor;
varying vec3 vAt;
varying vec3 vEye;
varying vec3 vNearby;
flat varying vec4 vFoot;
flat varying vec4 vHead;
flat varying vec4 vHow;
flat varying vec4 vOwn;
flat varying vec3 vReach;
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${BODY_GLSL}
${LIGHT_GLSL}
/** How much snow there is at a place, and (x, y) the way out from the middle there. */
float snowAt(vec3 p, out vec2 out_) {
  float way = sign(vOwn.w);
  vec3 q = p - vFoot.xyz;
#ifdef SKIRT
  float y = q.y - dot(q.xz, vOwn.xy), lift = abs(vOwn.w), drag = length(vReach.yz), behind = 0.0;
  if (drag > 0.01) { // what it has taken up trails behind it along its way
    vec2 back = vReach.yz / drag;
    float along = max(dot(q.xz, back), 0.0);
    q.xz -= back * along * drag / (1.0 + drag);
    behind = smoothstep(0.1, 0.9, along / (vReach.x * (1.0 + drag)));
  }
  float r = length(q.xz), x = r / vReach.x;
  out_ = q.xz / max(r, 0.05);
  if (x > 1.0 || y < -0.3) return 0.0;
  float turn = vHead.w * 0.4 + way * 2.4 * x, c = cos(turn), s = sin(turn);
  vec2 u = mat2(c, -s, s, c) * out_; // (it goes round slower than the column)
  float run = r * 1.1 - uTime * 1.7; // and outward
  float puff = vnoise(u * 1.7 + vec2(run * 0.5, y * 0.8 - uTime * 0.5)) * 0.5 + vnoise(u * 4.1 + vec2(y * 1.9 - uTime * 1.1, run * 1.3)) * 0.32 + vnoise(u * 9.0 + vec2(run * 2.6, y * 4.2 - uTime * 2.0)) * 0.18;
  float tall = ${f(D.skirt.high)} * (0.16 + 0.84 * smoothstep(0.02, 0.28, x) * (1.0 - smoothstep(0.3, 0.95, x))); // (it goes up as it is thrown, and sinks)
  tall *= 0.3 + 1.35 * vnoise(u * 2.6 + vec2(r * 0.7 - uTime * 0.9, vOwn.z * 30.0)); // in heaps and gaps
  float low = max(y, 0.0) / tall;
  float thrown = smoothstep(0.4, 0.74, puff + 0.16 * (1.0 - low)) * exp(-low * low * 2.2) * (1.0 - smoothstep(0.35, 0.95, x + 0.3 * (puff - 0.5)));
  float lap = vHead.w * 0.3 + way * 5.5 * x, c2 = cos(lap), s2 = sin(lap); // threads that run in over the ice
  vec2 w = mat2(c2, -s2, s2, c2) * out_;
  float thread = smoothstep(0.5, 0.78, vnoise(w * 4.5 + vec2(r * 0.5 + uTime * 1.1, 3.0))) * exp(-max(y, 0.0) * 6.0) * smoothstep(1.0, 0.7, x) * 1.3;
  return (thrown * (1.0 - 0.5 * behind) + thread) * lift;
#else
  float h = q.y / vHead.z;
  if (h < -0.01 || h > 1.0) return 0.0;
  vec2 o = q.xz - axisAt(h, vHead.xyz, vOwn.z);
  float wide = wideAt(h, vFoot.w, vOwn.z), r = length(o), x = r / wide;
  out_ = o / max(r, 0.02);
  if (x > 1.9) return 0.0;
  float turn = vHead.w + way * (q.y * 0.62 / (0.5 + vFoot.w * 0.5) + 2.1 * x), c = cos(turn), s = sin(turn); // (wound about the middle, and out from it)
  vec2 u = mat2(c, -s, s, c) * out_;
  float climb = q.y * 0.55 - uTime * 1.9;
  float tear = vnoise(u * 1.5 + vec2(climb * 0.4, climb)) * 0.6 + vnoise(u * 3.4 + vec2(q.y * 1.6 - uTime * 3.1, x * 2.0)) * 0.4;
  float three = u.x * (4.0 * u.x * u.x - 3.0), two = 2.0 * u.x * u.x - 1.0; // (the cosines of three times the angle, and of twice)
  float sheets = smoothstep(0.0, 1.0, 0.5 + 0.5 * mix(two, three, 0.5 + 0.5 * sin(h * 7.0 + vOwn.z * 20.0)) + (tear - 0.5) * 1.5);
  float at = mix(0.32, 0.8, smoothstep(0.0, 0.55, h)); // (a rope at its foot, hollow above)
  float wall = exp(-(x - at) * (x - at) * mix(7.0, 5.5, h)) + 0.3 * exp(-x * x * 3.0);
  float snow = wall * (0.1 + 1.15 * sheets * smoothstep(0.22, 0.62, tear));
  snow *= smoothstep(-0.01, 0.03, h) * (1.0 - smoothstep(0.5, 1.0, h + 0.28 * (tear - 0.5))) / (0.55 + 0.9 * h); // (spread thinner as it widens, and gone before its top)
  snow *= 1.0 - smoothstep(vHow.y - 0.16, vHow.y + 0.02, h + 0.1 * (tear - 0.5)); // as far as it has climbed
  snow *= 1.0 - vHow.z * smoothstep(vHow.w - 0.05, vHow.w + 0.1, h + 0.12 * (tear - 0.5));
  return snow * vHow.x;
#endif
}
void main() {
  if (uSoft <= 0.0) discard; // (a mirror's picture has no depth of the world to ask)
  vec3 to = vAt - uCamPos;
  float back = length(to), slant = back / max(-vEye.z, 0.01), scene = min(sceneMetres(), 990.0);
  vec3 d = to / back, L = normalize(uLightDir);
  float flat_ = max(length(d.xz), 0.3);
  float long_ = min(2.1 * vReach.x * (1.0 + 0.5 * length(vReach.yz)) / flat_, 22.0), from = max(0.6, back - long_), end = min(back, scene * slant);
  if (end <= from) discard;
  const int STEPS = 16;
  float step_ = (back - from) / float(STEPS), t = from + step_ * bayer4(gl_FragCoord.xy);
  float through = ${f(D.glint)} * pow(max(dot(d, L), 0.0), 7.0); // what stands before the moon is lit through
  float clear = 1.0, far = 0.0;
  vec3 sum = vec3(0.0);
#ifdef SKIRT
  float far_ = smoothstep(14.0, 46.0, back), thick = ${f(D.skirt.thick)} * (1.0 + 0.5 * far_); // (from far off it is still a smear at its foot)
#else
  float thick = ${f(D.thick)} * 1.6 / (0.6 + vFoot.w);
#endif
  for (int i = 0; i < STEPS; i++) {
    if (t > end || clear < 0.03) break;
    vec2 way;
    vec3 p = uCamPos + d * t;
    float snow = snowAt(p, way) * smoothstep(0.8, 3.5, t) * clamp((end - t) * 2.5 + 0.2, 0.0, 1.0);
    if (snow > 0.004) {
      float a = 1.0 - exp(-snow * thick * step_);
      float side = smoothstep(-0.75, 0.85, dot(way, L.xz) / max(length(L.xz), 0.1));
      float up = clamp((p.y - vFoot.y) / 14.0, 0.0, 1.0);
      sum += clear * a * nightOn(side * (0.75 + 0.25 * clear), through, up, vOwn.z);
      far += clear * a * t;
      clear *= 1.0 - a;
    }
    t += step_;
  }
  float a = 1.0 - clear;
  if (a < 0.012) discard;
  far /= a;
  vec3 c = keepWhole(sum / a, ${v3(D.snow)} * vNearby * 0.75, 0.0);
  a = min(a, 0.94);
  a = mix(a, floor(a * 6.0 + bayer4(gl_FragCoord.xy + 2.0)) / 6.0, 0.35); // (some of it by the picture's own dither: snow is grains)
  gl_FragColor = vec4(c * a, a);
  float own = far / slant, behind = 0.5 * (uProj.y - uProj.x * scene) / scene + 0.5, mine = 0.5 * (uProj.y - uProj.x * own) / own + 0.5;
  gl_FragDepth = min(mix(behind, mine, min(1.0, a * 2.0)), 0.999999);
}
`;

/** The grains that are seen one by one: round and up with the column, or thrown out from the foot and back to the ice. */
export const DEVIL_GRAIN_VERT = /* glsl */ `
attribute vec4 aGrain; // which corner of it (-1..1), and two chances of its own
${ATTRIBUTES}
${MATTER_VERT_GLSL}
${BODY_GLSL}
varying vec2 vQ;
varying vec3 vLit;
varying float vThick;
varying float vMetres;
${LIGHT_GLSL}
float chance(float n) { return fract(sin(n * 127.1 + aOwn.z * 311.7) * 43758.5453); }
void main() {
  float way = sign(aOwn.w), c1 = aGrain.z, c2 = aGrain.w, c3 = chance(c1 * 91.0 + c2 * 37.0), flung = step(0.58, c1);
  float t = uTime / mix(3.6 + 4.0 * c2, 1.2 + 0.9 * c2, flung) + c3 * 7.0, life = fract(t), c4 = chance(c3 * 50.0 + floor(t));
  float h = life * (0.3 + 0.7 * c4), a = c4 * 40.0 + aHead.w * mix(1.0 - 0.3 * c2, 0.4, flung) + way * h * 5.0, thick;
  vec3 at;
  if (flung > 0.5) {
    float r = 0.3 + (1.4 + 3.2 * c2) * life * (0.6 + 0.4 * aFoot.w);
    at = vec3(cos(a) * r, 0.05 + (1.2 + 2.6 * c4) * life * (1.0 - life) * 2.4, sin(a) * r);
    at.y += dot(at.xz, aOwn.xy);
    thick = abs(aOwn.w) * (1.0 - life * life);
  } else {
    at.xz = axisAt(h, aHead.xyz, aOwn.z) + vec2(cos(a), sin(a)) * wideAt(h, aFoot.w, aOwn.z) * (0.7 + 0.9 * c2);
    at.y = h * aHead.z;
    thick = aHow.x * smoothstep(0.0, 0.08, life) * (1.0 - smoothstep(0.6, 1.0, life)) * (1.0 - smoothstep(aHow.y - 0.1, aHow.y, h)) * (1.0 - aHow.z * smoothstep(aHow.w - 0.02, aHow.w + 0.06, h));
  }
  vec3 wp = aFoot.xyz + at, L = normalize(uLightDir);
  vec4 mv = viewMatrix * vec4(displace(wp), 1.0);
  float metres = max(-mv.z, 0.01), pixel = 2.0 * metres / (projectionMatrix[1][1] * max(uRes.y, 1.0));
  float own = 0.018 + 0.03 * c2 * c2, big = max(own, 0.6 * pixel); // (never smaller than the picture can show, and fainter for it)
  mv.xy += aGrain.xy * big;
  vThick = thick * min(1.0, own * own / (big * big) + 0.1) * (0.45 + 1.4 * step(0.8, fract(c3 * 7.0 + uTime * (1.3 + c1)))) * smoothstep(1.0, 3.0, metres); // (now and then one turns its face to the light)
  vQ = aGrain.xy;
  vMetres = metres;
  vec3 near = uLanternColor * matterFalloff(length(uLanternPos - wp), uLanternRange);
  float side = smoothstep(-0.75, 0.85, dot(vec2(cos(a), sin(a)), L.xz) / max(length(L.xz), 0.1));
  vLit = nightOn(side, 0.4, clamp(at.y / 14.0, 0.0, 1.0), aOwn.z) * 1.5 + near * 0.5;
  gl_Position = projectionMatrix * mv;
}
`;

export const DEVIL_GRAIN_FRAG = /* glsl */ `
#include <packing>
varying vec2 vQ;
varying vec3 vLit;
varying float vThick;
varying float vMetres;
${SOFT_GLSL}
void main() {
  float d = dot(vQ, vQ);
  if (d > 1.0) discard;
  float a = min(0.95, (1.0 - d) * 1.8 * vThick * softShare(vMetres));
  if (a < 0.02) discard;
  gl_FragColor = vec4(vLit * a, a);
}
`;
