/**
 * Water that falls upward (2027-01-01; render/wonders/upWater.ts; data/wondersDeep.ts UP_WATER), all of it placed by the graphics card from the time alone: nothing is counted from frame to frame.
 *  - A drop: it swells on the stone, draws out, trembles and lets go; then it goes up, slowly at first, wobbling, with a small one or two behind it out of its broken neck. Some stop in the air,
 *    hang there and go on. Off water it leaves a ring; where it leaves the ground, that is wet, and a ring runs over it.
 *  - A thread: one continuous stream where it leaves the stone; the faster it goes the thinner it is drawn, until it comes apart in beads that go farther and farther from one another.
 *  - The sheet: what runs up a wall, in rivulets that part and meet.
 * A drop is a lens: it shows the world upside down, so its foot is light with the sky and its head dark, with the moon in it as a point. That, and its shadow side, is what makes it water and no
 * spark (the optics of a drop: shaders/rain.ts). Drops and threads are laid over the mist as the rain is (render/overMist.ts); the sheet is on the stone, and the mist on it.
 */

import { UP_WATER } from '../../data/wondersDeep';
import { WAVES_GLSL } from '../seaWaves';
import { AMP_SUM } from '../../world/seaSurface';
import { SOFT_GLSL } from '../softParticles';
import { LAMP_SLOTS } from './common';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { NOISE_GLSL } from './noise';
import { BEHIND_GLSL, CLEAR_TO_GLSL } from './overMist';
import { TONE_GLSL } from './tone';

const f = (x: number): string => x.toFixed(5);
const U = UP_WATER;
const L = U.light;
const range = (r: readonly [number, number], by: string): string => `mix(${f(r[0])}, ${f(r[1])}, ${by})`;

/** What all of it shares in the vertex stage: the light a drop is filled with, and how far a thing has fallen up. */
const SHARED = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec3 uCamPos;
uniform vec2 uRes;
uniform vec3 uAmbient;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uMoonRound;
uniform vec3 uFogColor;
uniform vec3 uLanternPos;
uniform vec3 uLanternColor;
uniform float uLanternRange;
uniform float uLanternDecay;
uniform vec4 uLamps[${LAMP_SLOTS}];
uniform vec3 uLampColors[${LAMP_SLOTS}];
uniform float uLeft; // the share of it there is (less of it in a fight)
uniform vec2 uNear; // metres from the eye it is gone at, and over how many it thins
varying vec3 vCold; // the sky's light and the moon's in it
varying vec3 vWarm; // and the lantern's and the lamps'
varying vec4 vAt; // across it and along (-1..1); how much of it there is; metres from the lens
varying vec4 vMore;
varying float vRing;
${NOISE_GLSL}
${CLEAR_TO_GLSL}
// What a drop gives on to the eye of a light it is reached by along \`from\`, seen along \`eye\`: most where the light is behind it.
float through(vec3 from, vec3 eye) { return ${f(L.all)} + ${f(L.through)} * pow(max(-dot(from, eye), 0.0), ${f(L.tight)}); }
float held(vec3 c) { float m = max(c.r, max(c.g, c.b)); return ${f(L.most)} * (1.0 - exp(-m / ${f(L.most)})) / max(m, 1e-4); }
void fill(vec3 p) {
  vec3 to = uCamPos - p;
  vec3 eye = to / max(length(to), 0.01);
  vCold = uAmbient * ${f(L.sky)} + uFogColor * ${f(L.haze)} + uLightColor * uMoonRound * ${f(L.moon)} * through(uLightDir, eye);
  vCold *= held(vCold) * vec3(${U.tint.map(f).join(', ')});
  to = uLanternPos - p;
  float d = length(to), x = clamp(d / max(uLanternRange, 0.01), 0.0, 1.0), win = 1.0 - x * x * x * x;
  vWarm = uLanternColor * win * win / (1.0 + uLanternDecay * d * d) * ${f(L.lantern)} * through(to / max(d, 0.01), eye);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    if (l.w <= 0.0) continue;
    to = l.xyz - p;
    d = length(to);
    if (d >= l.w) continue;
    x = d / l.w;
    win = 1.0 - x * x * x * x;
    vWarm += uLampColors[i] * win * win / (1.0 + uLanternDecay * d * d) * ${f(L.lamp)} * through(to / max(d, 0.01), eye);
  }
  vWarm *= held(vWarm);
}
float here(vec3 p) {
  float d = length(p - uCamPos);
  return smoothstep(0.5, 1.5, d) * (1.0 - smoothstep(uNear.x - uNear.y, uNear.x, d)) * clearTo(p, d);
}
`;

/** ...and in the fragment stage. */
const PAINT = /* glsl */ `
precision highp float;
varying vec3 vCold;
varying vec3 vWarm;
varying vec4 vAt;
varying vec4 vMore;
varying float vRing;
`;
const LAY = /* glsl */ `
${PAINT}
${BEHIND_GLSL}
// \`lit\`: how bright it is there, of the light it is filled with; \`hides\`: how much of what is behind it it takes away.
void paint(float lit, float hides) {
  if (max(lit, hides) < 0.008 || hidden()) discard;
  gl_FragColor = vec4((vCold + vWarm) * lit, clamp(hides, 0.0, 1.0));
}
// The wet ground a thing of it leaves: q, -1..1 over it; t, seconds since the last left (under 0: none has); s, a number of its own. No round of ink: its edge is as the ground drinks.
void wetted(vec2 q, float t, float s, vec2 toLight) {
  float d = length(q), a = atan(q.y, q.x);
  float edge = 0.7 + 0.13 * sin(a * 2.0 + s * 40.0) + 0.09 * sin(a * 5.0 - s * 70.0) + 0.06 * sin(a * 9.0 + s * 110.0);
  float dark = 1.0 - smoothstep(edge - 0.42, edge, d);
  float from = d - 0.06 - 0.8 * t / ${f(U.wet.ring)}, fades = step(0.0, t) * max(0.0, 1.0 - t / ${f(U.wet.ring)});
  float band = exp(-from * from * 210.0) * fades * (1.0 - smoothstep(edge - 0.1, edge + 0.1, d));
  float side = dot(q / max(d, 1e-3), toLight);
  paint((0.07 * dark + band * (0.25 + 0.75 * max(side, 0.0))) * vAt.z, (${f(U.wet.dark)} * dark + 0.16 * band) * vAt.z);
}
`;

/** Which corner of a drop's four a vertex is of: its main body, the two small ones after it, and the ring it leaves on water. */
export const UP_PART = { drop: 0, second: 1, third: 2, ring: 3 } as const;

export const UP_DROP_VERT = /* glsl */ `
${SHARED}
attribute vec4 aFrom; // where it leaves the ground, and what from (0 a stone's crest, 0.25 the ground, 1 water, 2 the sea)
attribute vec4 aOwn; // its half width, seconds from one to the next, a number of its own, and its place in the order they come in
attribute vec2 aLean; // which way is up there
uniform float uChop;
float seaNow;
${WAVES_GLSL.replaceAll('uTime', 'seaNow')}
const vec4 AWAY = vec4(0.0, 0.0, 2.0, 1.0);
// Seconds held back \`t\` seconds on by a stop that comes at \`at\` and lasts \`last\`, eased into and out of.
float easedOn(float t, float at) { float x = clamp((t - at) / 0.35, 0.0, 1.0); return 0.35 * (x * x * x - 0.5 * x * x * x * x) + max(t - at - 0.35, 0.0); }
float heldBack(float t, float at, float last) { return easedOn(t, at) - easedOn(t, at + last); }
// How high it is \`t\` seconds after it let go, and how fast it goes.
vec2 flown(float t) {
  const float most = ${f(U.most)}, pull = ${f(U.pull)};
  float e = exp(-2.0 * pull * t / most);
  return vec2(most * t + most * most / pull * log(0.5 + 0.5 * e), most * (1.0 - e) / (1.0 + e));
}
void main() {
  int part = int(position.z + 0.5);
  gl_Position = AWAY;
  vCold = vWarm = vec3(0.0);
  vAt = vMore = vec4(0.0);
  vRing = 0.0;
  if (aOwn.w > uLeft) return;
  float chance = aOwn.z, every = aOwn.y;
  float turns = uTime / every + chance * 17.0;
  float n = floor(turns), s = fract(turns) * every;
  if (part == ${UP_PART.ring} && aFrom.w > 0.1 && aFrom.w < 0.5) { // the ground is wet where they leave it, one after another
    float wide = ${range(U.wet.drop, 'chance')};
    vec4 mv = viewMatrix * vec4(aFrom.xyz + vec3(position.x * wide, 0.02, position.y * wide), 1.0);
    gl_Position = projectionMatrix * mv;
    fill(aFrom.xyz + vec3(0.0, 0.1, 0.0));
    vAt = vec4(position.xy, here(aFrom.xyz), -mv.z);
    vMore = vec4(s - ${f(U.gathers[1])}, chance, normalize((uCamPos - aFrom.xyz).xz + uLightDir.xz * 1.5));
    vRing = 2.0;
    return;
  }
  vec3 own = vec3(hash12(vec2(n * 1.7, chance * 911.0)), hash12(vec2(n * 2.3 + 5.0, chance * 577.0)), hash12(vec2(n * 3.1 + 9.0, chance * 313.0)));
  if (fract(own.x * 7.7 + own.y * 3.1) > 0.9) return; // (now and then none comes)
  bool water = aFrom.w > 0.5;
  float gathers = water ? 0.55 : ${range(U.gathers, 'own.x')};
  float size = aOwn.x * mix(0.75, 1.25, own.y);
  bool great = own.z < ${f(U.great)};
  if (great) size *= ${f(U.greatBy)};
  float high = ${range(U.high, 'fract(own.z * 13.0)')};
  vec3 foot = aFrom.xyz;
  if (aFrom.w > 1.5) {
    seaNow = uTime - max(s - gathers, 0.0);
    foot.y += (seaWave(foot.xz).x - ${f(0.5 * AMP_SUM * 0.35)}) * uChop;
  }
  vec3 up = normalize(vec3(aLean.x, 1.0, aLean.y));
  float t = s - gathers;
  float pixel = 2.0 / (projectionMatrix[1][1] * max(uRes.y, 1.0)); // of a metre, a metre off
  if (part == ${UP_PART.ring}) { // the ring it leaves on the water, as it leaves
    if (!water || t < -0.12 || t > ${f(U.pool.lasts)}) return;
    float wide = ${f(U.pool.ring)} * (0.7 + 0.6 * own.y) * (great ? 1.5 : 1.0);
    vec3 p = foot + vec3(position.x * wide, 0.02, position.y * wide);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    fill(foot + vec3(0.0, 0.1, 0.0));
    vec3 to = uCamPos - foot;
    vAt = vec4(position.xy, here(foot) * (1.0 - t / ${f(U.pool.lasts)}), -mv.z);
    vMore = vec4(max(t, 0.0), wide, normalize(to.xz + uLightDir.xz * 1.5));
    vRing = 1.0;
    return;
  }
  float later = part == ${UP_PART.second} ? 0.07 + 0.05 * own.x : part == ${UP_PART.third} ? 0.17 + 0.1 * own.y : 0.0;
  if (part > 0) { // what the broken neck leaves: smaller, and after it
    if (fract(own.y * 5.3 + float(part) * 0.37) > 0.62) return;
    t -= later;
    size *= part == ${UP_PART.second} ? 0.55 : 0.4;
    if (t < 0.0) return;
  }
  vec3 p;
  float long_ = 1.0, shown = 1.0, speed = 0.0;
  if (t < 0.0) { // it gathers: quickly at first, then it only swells; its head draws out, it trembles
    float g = s / gathers, last = smoothstep(0.72, 1.0, g);
    size *= water ? smoothstep(0.0, 1.0, g) : pow(max(g, 0.001), 0.4);
    long_ = (water ? 0.8 : 0.86) + 0.75 * last * last + 0.05 * sin(s * 31.0) * last;
    p = foot + up * size * (water ? mix(-0.9, 1.1, g * g) : 0.55 * long_ + 0.5 * last);
    p.xz += size * 0.12 * last * vec2(sin(s * 23.0), cos(s * 19.0));
  } else {
    float stop = own.y < ${f(U.stops)} && part == 0 || great && part == 0 ? 1.0 : 0.0;
    float at = ${range(U.stopAt, 'fract(own.x * 9.0)')}, last = ${range(U.stopFor, 'fract(own.y * 23.0)')};
    float when = sqrt(2.0 * at / ${f(U.pull)});
    last = min(last, every - gathers - when - 2.0); // (it has time left to go on up, and out of sight)
    if (last < 0.8) stop = 0.0;
    float hung = stop * smoothstep(when, when + 0.35, t) * (1.0 - smoothstep(when + last, when + last + 0.35, t));
    vec2 way = flown(t - stop * heldBack(t, when, last));
    if (way.x > high) return;
    speed = way.y * (1.0 - hung);
    long_ = 1.0 + 0.5 * exp(-t * 2.2) * cos(t * 24.0) + hung * 0.09 * sin(uTime * 9.0 + chance * 40.0);
    p = foot + up * (way.x + size * 1.3 - 0.05 * hung * (t - when));
    float drift = way.x * 0.012;
    p.xz += drift * vec2(sin(t * 2.1 + chance * 50.0), cos(t * 1.7 + chance * 31.0)) + hung * size * 0.25 * vec2(sin(uTime * 2.3 + chance * 9.0), cos(uTime * 1.9 + chance * 7.0));
    shown = (1.0 - smoothstep(0.55 * high, high, way.x)) * (1.0 - smoothstep(every - 0.7, every - 0.05, s)); // (and none is there any more when the next begins)
  }
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float metres = -mv.z;
  if (metres < 0.2) return;
  float one = pixel * metres;
  float half_ = size / sqrt(long_), wide = max(half_, 0.62 * one);
  float tall = max(size * long_, 0.62 * one) + 0.5 * ${f(U.shutter)} * speed;
  vec2 along = (viewMatrix * vec4(up, 0.0)).xy; // (the way it goes, as it is seen)
  float flat_ = length(along);
  along = flat_ > 0.02 ? along / flat_ : vec2(0.0, 1.0);
  tall = max(tall * max(flat_, 0.25), wide * 0.8);
  mv.xy += (vec2(along.y, -along.x) * position.x * (wide + 0.5 * one) + along * position.y * (tall + 0.5 * one));
  gl_Position = projectionMatrix * mv;
  fill(p);
  shown *= here(p) * mix(0.55, 1.0, min(1.0, half_ / wide)) * mix(0.5, 1.0, clamp(half_ * 2.0 / wide, 0.0, 1.0));
  vAt = vec4(position.xy * vec2(1.0 + 0.5 * one / wide, 1.0 + 0.5 * one / tall), shown, metres);
  vec3 moon = mat3(viewMatrix) * uLightDir;
  vMore = vec4(one / wide, one / tall, normalize(moon.xy + vec2(0.0, 0.35)));
  if (t < 0.0 && !water) vAt.z *= smoothstep(0.0, 0.12, s / gathers);
}
`;

export const UP_DROP_FRAG = /* glsl */ `
${LAY}
void main() {
  vec2 q = vAt.xy;
  float d = length(q);
  if (d > 1.6 || vAt.z < 0.004) discard;
  if (vRing > 1.5) {
    wetted(q, vMore.x, vMore.y, vMore.zw);
    return;
  }
  if (vRing > 0.5) { // rings that open: the side of each that is turned to the light and the eye is bright, the other dark
    float t = vMore.x, out_ = d * vMore.y, from = out_ - (0.05 + 0.36 * t);
    float band = exp(-from * from / (0.007 + 0.012 * t)) * (1.0 - smoothstep(0.8, 1.0, d));
    float side = cos(from * 44.0) * dot(q / max(d, 1e-3), vMore.zw);
    float well = exp(-out_ * out_ * 90.0) * (1.0 - smoothstep(0.0, 0.22, t));
    paint((max(side, 0.0) * band * 1.15 + well * 0.5) * vAt.z, (max(-side, 0.0) * 0.55 + 0.12) * band * vAt.z);
    return;
  }
  float px = mix(vMore.x, vMore.y, abs(q.y) / max(d, 1e-3));
  float whole = (1.0 - smoothstep(1.0 - 0.5 * px, 1.0 + 0.5 * px, d)) * vAt.z;
  float foot = smoothstep(0.6, -0.8, q.y), rim = smoothstep(0.5, 1.0, d);
  float sky = (0.2 + 0.95 * foot * foot) * (1.0 - 0.6 * rim); // the world upside down in it, and its edge dark
  float moon = 1.0 - smoothstep(0.1, 0.34 + px, length(q - vMore.zw * 0.45));
  float lit = mix(sky + 0.9 * moon, 0.7, smoothstep(0.45, 0.95, vMore.x)); // (one of a pixel's breadth has no sides)
  paint(lit * whole, (0.74 - 0.3 * foot) * whole);
}
`;

/** A thread, along which its points lie closer together at its foot (x, its side; y, 0..1 of its height). */
export const UP_THREAD_VERT = /* glsl */ `
${SHARED}
attribute vec4 aFrom; // where it leaves the stone, and its half width there (under 0: it leaves the ground, and that is wet: the square whose points have a third number)
attribute vec4 aOwn; // how high it is seen, a number of its own, how high it is whole, and its place in the order they come in
attribute vec2 aLean;
varying vec4 vFlow; // metres up, how long ago what is there left the stone, how fast it goes, metres a pixel is there
varying vec2 vOne;
void main() {
  vRing = 0.0;
  if (position.z > 0.5) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    vFlow = vMore = vAt = vec4(0.0);
    vOne = vec2(0.0);
    vCold = vWarm = vec3(0.0);
    if (aFrom.w > 0.0 || aOwn.w > uLeft) return;
    float wide = ${range(U.wet.thread, 'aOwn.y')};
    vec4 mv = viewMatrix * vec4(aFrom.xyz + vec3(position.x * wide, 0.03, position.y * wide), 1.0);
    gl_Position = projectionMatrix * mv;
    fill(aFrom.xyz + vec3(0.0, 0.1, 0.0));
    vAt = vec4(position.xy, here(aFrom.xyz), -mv.z);
    vMore = vec4(mod(uTime + aOwn.y * 9.0, ${f(U.wet.ring * 1.4)}), aOwn.y, normalize((uCamPos - aFrom.xyz).xz + uLightDir.xz * 1.5));
    vRing = 2.0;
    return;
  }
  float h = aOwn.x * pow(position.y, 1.7);
  const float start = ${f(U.thread.start)}, pull = ${f(U.pull)};
  float v = sqrt(start * start + 2.0 * pull * h), ago = (v - start) / pull, chance = aOwn.y;
  vec3 up = normalize(vec3(aLean.x, 1.0, aLean.y));
  float left = uTime - ago; // it keeps the sway it left with
  vec3 p = aFrom.xyz + up * h;
  p.xz += ${f(U.thread.sway)} * h * vec2(sin(left * 1.3 + chance * 50.0) + 0.4 * sin(left * 3.1 + chance * 20.0), cos(left * 1.1 + chance * 31.0) + 0.4 * cos(left * 2.7 + chance * 11.0));
  p.xz += ${f(U.thread.trembles)} * smoothstep(0.0, 0.6, h) * vec2(sin(left * 7.3 + chance * 90.0), cos(left * 6.1 + chance * 70.0));
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float metres = max(-mv.z, 0.05), one = metres * 2.0 / (projectionMatrix[1][1] * max(uRes.y, 1.0));
  vec2 along = (viewMatrix * vec4(up, 0.0)).xy;
  along = dot(along, along) > 1e-4 ? normalize(along) : vec2(0.0, 1.0);
  float half_ = abs(aFrom.w) * max(pow(start / v, 0.5), 0.34), wide = max(half_ * 1.5, 0.62 * one);
  mv.xy += vec2(along.y, -along.x) * position.x * (wide + 0.5 * one);
  gl_Position = projectionMatrix * mv;
  fill(p);
  float shown = here(p) * (1.0 - smoothstep(0.35, 1.0, position.y)) * step(aOwn.w, uLeft);
  vAt = vec4(position.x * (1.0 + 0.5 * one / wide), position.y, shown * mix(0.45, 1.0, min(1.0, half_ / wide * 1.5)), metres);
  vFlow = vec4(h, ago, v, one);
  vMore = vec4(one / wide, half_ / wide, (mat3(viewMatrix) * uLightDir).x < 0.0 ? -1.0 : 1.0, 0.0);
  vOne = aOwn.yz;
}
`;

export const UP_THREAD_FRAG = /* glsl */ `
${LAY}
${NOISE_GLSL}
uniform float uTime;
varying vec4 vFlow;
varying vec2 vOne;
void main() {
  if (vAt.z < 0.004) discard;
  if (vRing > 1.5) {
    wetted(vAt.xy, vMore.x, vMore.y, vMore.zw);
    return;
  }
  float h = vFlow.x, v = vFlow.z, one = vFlow.w, left = uTime - vFlow.y;
  float flows = smoothstep(0.2, 0.6, vnoise(vec2(left / ${f(U.thread.swells)}, vOne.x * 91.0))); // fuller, thinner, and now and then broken off: and that goes up with the water
  float apart = smoothstep(0.55, 1.3, h / (vOne.y * (0.35 + 0.95 * flows)));
  const float every = ${f(U.thread.beads)};
  float turns = left / every + vOne.x * 7.0, gap = v * every;
  float mine = hash12(vec2(floor(turns), vOne.x * 331.0)), long_ = hash12(vec2(floor(turns) + 0.5, vOne.x * 177.0)); // (none as long as the next, nor as far from it, and every third is wanting)
  float half_ = min(0.4 * gap, 0.012 + 0.07 * long_ * long_ + 0.5 * ${f(U.shutter)} * v * (0.35 + long_));
  float off = (fract(turns) - 0.5) * gap + (mine - 0.5) * 1.6 * (0.5 * gap - half_);
  float bead = (1.0 - smoothstep(half_ - 0.5 * one, half_ + 0.6 * one, abs(off))) * step(mine, 0.22 + 0.56 * flows) * (0.6 + 0.4 * long_);
  float round_ = sqrt(max(0.0, 1.0 - off * off / max((half_ + one) * (half_ + one), 1e-6)));
  // Where it is whole it is no rod: it is thick and thin by turns, and that goes up with it.
  float swells = 0.62 + 0.38 * sin(left * 9.0 + 2.6 * sin(left * 2.3 + vOne.x * 20.0) + vOne.x * 60.0);
  float body = mix((0.3 + 0.7 * flows) * mix(1.0, swells, smoothstep(0.0, 0.25, h)) * (1.0 + 0.3 * cos(6.2832 * turns) * smoothstep(0.1, 0.6, apart + 0.1)), bead * mix(1.0, 1.45 * round_, smoothstep(0.9, 0.5, vMore.x)), apart);
  float x = vAt.x / max(vMore.y, 1e-3); // (in its own half widths)
  float edge = vMore.x / max(vMore.y, 1e-3);
  float whole = (1.0 - smoothstep(body - 0.5 * edge, body + 0.5 * edge + 0.02, abs(x))) * vAt.z * step(0.03, body);
  if (whole < 0.004) discard;
  whole *= mix(0.45, 1.0, fract(vOne.x * 37.0)) * mix(0.6 + 0.5 * swells, 1.0, apart);
  float side = x / max(body, 0.1) * vMore.z;
  float fine = smoothstep(0.4, 0.95, edge / max(body, 0.1)); // (too thin to have two sides)
  float lit = mix(0.3 + 0.35 * smoothstep(0.3, -0.9, side) + 0.9 * exp(-(side - 0.45) * (side - 0.45) * 14.0), 0.82, fine);
  paint(1.15 * lit * whole, 0.5 * whole);
}
`;

/** The sheet that runs up the faces of a stone: they are laid over them, a finger's breadth off. */
export const UP_FILM_VERT = /* glsl */ `
${SHARED}
varying vec3 vP;
varying vec3 vN;
void main() {
  vRing = 0.0;
  vP = position;
  vN = normal;
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  fill(position);
  float d = length(position - uCamPos);
  vAt = vec4(0.0, 0.0, smoothstep(0.5, 1.5, d) * (1.0 - smoothstep(${f(U.film.near * 0.6)}, ${f(U.film.near)}, d)) * smoothstep(0.15, 1.0, uLeft), -mv.z);
  vMore = vec4(-mv.z * 2.0 / (projectionMatrix[1][1] * max(uRes.y, 1.0)), 0.0, 0.0, 0.0);
}
`;

export const UP_FILM_FRAG = /* glsl */ `
#include <packing>
${PAINT}
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
uniform float uTime;
uniform vec3 uCamPos;
uniform vec3 uAmbient;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uMoonRound;
uniform vec3 uFogColor;
varying vec3 vP;
varying vec3 vN;
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) {
  vec3 i = floor(p), u = fract(p);
  u = u * u * (3.0 - 2.0 * u);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), u.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), u.x), u.y), mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), u.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), u.x), u.y), u.z);
}
float rill(vec3 p, vec2 wander) { float r = 1.0 - abs(2.0 * n3(vec3((p.xz + wander) * ${f(U.film.fine)}, p.y * 0.22 + uTime * 0.05)) - 1.0); return r * r * r; }
void main() {
  float shown = vAt.z * (1.0 - smoothstep(0.5, 0.84, abs(normalize(vN).y)));
  if (shown < 0.01) discard;
  vec3 N = normalize(vN), T = normalize(cross(N, vec3(0.0, 1.0, 0.0)) + vec3(1e-5, 0.0, 0.0));
  float pulls = uTime * ${f(U.film.speed)};
  vec2 wander = vec2(n3(vec3(vP.y * 0.8, 4.0, uTime * 0.13)), n3(vec3(9.0, vP.y * 0.8, uTime * 0.11))) * 0.13;
  const float fine = ${f(U.film.fine)};
  float coarse = smoothstep(0.3, 0.8, vMore.x * fine); // (rivulets finer than a pixel are one sheen)
  float r = rill(vP, wander), to = rill(vP + T * 0.03, wander);
  float goes = smoothstep(0.38, 0.8, n3(vec3(vP.xz * 1.4, (vP.y - pulls) * 1.5))); // it comes up in thicker runs
  r = mix(r, 0.3, coarse);
  vec3 n = normalize(N - T * (to - r) * (1.0 - coarse) * 2.2);
  vec3 eye = normalize(uCamPos - vP);
  float glance = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 4.0);
  float glint = pow(max(dot(n, normalize(eye + uLightDir)), 0.0), 20.0) * smoothstep(-0.1, 0.25, dot(N, uLightDir));
  float much = 0.2 + 0.8 * r * (0.35 + 0.65 * goes);
  vec3 cold = uLightColor * uMoonRound * glint * 0.9 * much + (uAmbient + uFogColor) * (0.1 + 0.5 * glance + 0.55 * r * goes) * much;
  vec3 warm = vWarm * much * (0.14 + 0.5 * goes * r + 0.3 * glance);
  gl_FragColor = vec4(keepWhole(cold * shown, warm * shown, 0.0), (0.14 + 0.2 * r) * shown);
}
`;
