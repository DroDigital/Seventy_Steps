/**
 * A medusa in the air (2026-12-31; docs/SKIES.md): the title's thing (render/deep/thing.ts, whose bells, beat and light these are, cut down to what a body some thirty pixels wide can
 * show). A clear bell of which only the edge is seen, a ribbed cup in it, a heart in four lobes, a scalloped hem with a light at every notch, four arms of lace and three dozen threads. A
 * beat draws its hem in and lets it go; its light runs from the heart to the hem and down the threads. What hangs from it comes after it: `aTrail` is how far behind it that is.
 *
 * It gives light, and hides a little of what is behind it: the colour is laid on by One and One Minus Its Alpha, and the picture's own alpha is left alone (render/blend.ts).
 */

import { HDR } from '../../data/fxTuning';
import { SOFT_GLSL } from '../softParticles';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

/** Which of its parts a vertex is of (`aPart.x`). */
export const MEDUSA_PART = { clear: 0, cup: 1, heart: 2, arm: 3, thread: 4, light: 5 } as const;

const SHARED = /* glsl */ `
const float TAU = 6.28318530718;
float drawn(float x) { return smoothstep(0.0, 0.13, x) * (1.0 - smoothstep(0.17, 0.72, x)) - 0.16 * smoothstep(0.78, 0.95, x) * (1.0 - smoothstep(0.95, 1.0, x)); }
float burst(float a) { return mix(0.0293, 1.0, smoothstep(0.0, 0.012, a)) * (exp(-a * 9.0) + 0.36 * exp(-a * 2.0)); }
`;

export const MEDUSA_VERT = /* glsl */ `
attribute vec4 aPart; // which part of it, how far down that (0..1), how far round or across it, a chance of its own
attribute vec4 aAt; // where the middle of its hem is, and how far that is from the hem, metres
attribute vec4 aUp; // the way its crown points, and how far it is into a beat
attribute vec4 aTrail; // how far behind it what hangs from it is, metres; and how much of it shows
attribute vec4 aLook; // how bright it is, how it has flared up, a chance of its own, how long its threads are
attribute vec3 aBody;
attribute vec3 aHeart;
uniform float uTime;
uniform vec2 uRes;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vN;
varying vec3 vV;
varying vec4 vPart;
varying vec4 vLit; // how bright the beat is there, how much of it shows, how it has flared, metres from the lens
varying vec3 vBody;
varying vec3 vHeart;
${SHARED}
float pull(float late) { return drawn(fract(aUp.w - late)); }
float flashAt(float down) { return burst(fract(aUp.w - (down < 1.0 ? down * 0.1 : 0.1 + (down - 1.0) * 0.32))) + aLook.y * (0.75 + 0.25 * sin(uTime * 9.0 - down * 5.0)); }
vec3 bellAt(float s, float phi, float kind) {
  float w = uTime * 0.21 + aLook.z * 40.0;
  if (kind > 1.5) {
    float c = pull(0.0), a = s * 2.5;
    float r = 0.24 * pow(max(sin(a), 0.0), 0.8) * (1.0 + 0.3 * cos(phi * 4.0) * smoothstep(0.1, 0.9, s)) * (1.0 - 0.16 * c);
    return vec3(cos(phi) * r, 0.28 + 0.17 * cos(a) * (1.0 + 0.25 * c), sin(phi) * r);
  }
  float c = pull(s * 0.045), d = pull(0.055 + s * 0.05), hem = smoothstep(0.84, 1.0, s), flap = pow(max(0.0, 0.5 + 0.5 * cos(phi * 16.0)), 0.6);
  float psi = s * 1.78, r = pow(sin(psi), 0.9) * 0.835, y = (cos(psi) + 0.2078) / 1.2078 * 0.56;
  float inner = kind * (1.0 - smoothstep(0.45, 1.0, s));
  r *= 1.0 - 0.14 * inner;
  y *= 1.0 - 0.2 * inner;
  r *= (1.0 - 0.27 * c * smoothstep(0.0, 0.9, s)) * (1.0 + 0.02 * sin(phi * 3.0 + w * 5.0) * s);
  y *= 1.0 + 0.17 * c;
  r += ((c - d) * 0.15 + 0.016 * flap) * hem;
  y += 0.02 * sin(phi * 2.0 - w * 4.0 + 1.0) * s * s - (0.06 * flap - 0.02) * hem;
  return vec3(cos(phi) * r, y, sin(phi) * r) / 0.835;
}
mat3 way() {
  vec3 up = normalize(aUp.xyz);
  float a = aLook.z * TAU;
  vec3 x = normalize(cross(vec3(cos(a), 0.0, sin(a)), up));
  return mat3(x, up, cross(x, up));
}
/** What a place that hangs \`u\` of its length below the hem is moved by: it comes after the bell, and slow waves go down it. */
vec3 behind(float u, float of_) {
  float w = uTime * 0.9 + aLook.z * 30.0;
  float k = u * u * aAt.w;
  return aTrail.xyz * pow(u, 1.25) + k * vec3(0.3 * sin(u * 4.2 + of_ * 1.3 - w) + 0.12 * sin(u * 9.0 + of_ * 5.1 - w * 1.7), 0.0, 0.3 * sin(u * 3.7 + of_ * 2.1 - w * 0.83) + 0.12 * cos(u * 8.1 + of_ * 3.7 - w * 1.5));
}
vec3 threadAt(mat3 m, float u, float round_, float chance) {
  float phi = round_ * TAU, len = (1.1 + 2.1 * chance * chance) * aLook.w;
  vec3 p = bellAt(0.985, phi, 0.0);
  p.xz *= (1.0 - 0.25 * fract(chance * 7.3)) * (1.0 - 0.3 * u);
  vec3 at = m * p * aAt.w - vec3(0.0, 1.0, 0.0) * u * len * aAt.w * mix(1.0, 0.6, min(1.0, length(aTrail.xyz) / (len * aAt.w)));
  float curl = u * (13.0 + 12.0 * chance) - uTime * (0.9 + chance) + chance * 40.0;
  return at + behind(u, round_ * 5.0 + chance) + 0.055 * aAt.w * smoothstep(0.35, 1.0, u) * vec3(cos(curl), 0.5 * sin(curl * 1.3), sin(curl));
}
vec3 armAt(mat3 m, float u, float id, float v) {
  float phi = (id + 0.5) / 4.0 * TAU, w = uTime * 0.6 + aLook.z * 20.0;
  float r = 0.10 + 0.2 * smoothstep(0.0, 0.3, u) - 0.1 * u, wide = mix(0.05, 0.2, smoothstep(0.0, 0.2, u)) * (1.0 - 0.55 * u);
  float tw = 0.9 * sin(u * 4.0 - w + id * 1.7) + id, f = v * 5.0 + id * 1.9 + 1.6 * sin(u * 4.5 - w * 1.4 + id);
  vec3 p = vec3(cos(phi) * r, 0.2 - 0.2 * u, sin(phi) * r);
  p += vec3(cos(tw), 0.0, sin(tw)) * v * wide + vec3(-sin(tw), 0.0, cos(tw)) * 0.075 * sin(f) * smoothstep(0.0, 0.2, u);
  p.y += 0.03 * sin(u * 60.0 + v * 2.0 - w * 3.0) * abs(v) * smoothstep(0.1, 0.3, u);
  return m * p * aAt.w - vec3(0.0, 1.0, 0.0) * u * 1.5 * aLook.w * aAt.w + 0.8 * behind(u, id);
}
void main() {
  mat3 m = way();
  float kind = aPart.x, s = aPart.y;
  vec3 p;
  vec3 n = vec3(0.0, 1.0, 0.0);
  vPart = aPart;
  float down = s;
  if (kind < 2.5) {
    float phi = aPart.z * TAU;
    vec3 a = bellAt(s, phi, kind), d1 = bellAt(s + 0.02, phi, kind) - a, d2 = bellAt(s + 0.02, phi + 0.05, kind) - a;
    p = m * a * aAt.w;
    n = m * cross(d2, d1);
    if (kind > 1.5) down = 0.0;
  } else if (kind < 3.5) {
    float id = floor(aPart.z), v = fract(aPart.z) * 4.0 - 1.0;
    p = armAt(m, s, id, v);
    n = cross(armAt(m, s + 0.02, id, v) - p, armAt(m, s, id, v + 0.05) - p);
    vPart.z = v;
    down = 0.6 + s;
  } else if (kind < 4.5) {
    p = threadAt(m, s, floor(aPart.z) / 64.0, aPart.w);
    down = 1.0 + s;
  } else p = m * bellAt(0.975, aPart.w * TAU, 0.0) * aAt.w;
  vec4 mv = viewMatrix * vec4(aAt.xyz + p, 1.0);
  float metres = max(-mv.z, 0.01), pixel = 2.0 * metres / (projectionMatrix[1][1] * max(uRes.y, 1.0));
  float share = 1.0;
  if (kind > 3.5 && kind < 4.5) { // a thread: a ribbon turned to the eye, never thinner than a pixel, and dimmer for it
    vec3 q = (viewMatrix * vec4(aAt.xyz + threadAt(m, s + 0.03, floor(aPart.z) / 64.0, aPart.w), 1.0)).xyz;
    vec2 t = q.xy / -q.z - mv.xy / metres;
    t = dot(t, t) < 1e-12 ? vec2(0.0, -1.0) : normalize(t);
    float own = 0.008 * aAt.w * mix(1.2, 0.5, s), wide = max(own, 0.55 * pixel), side = fract(aPart.z) > 0.25 ? 1.0 : -1.0;
    share = min(1.0, own / wide + 0.25);
    mv.xy += vec2(-t.y, t.x) * side * wide;
    vPart.z = side;
  } else if (kind > 4.5) { // a light at a notch of the hem
    float own = 0.05 * aAt.w, wide = max(own, 0.9 * pixel);
    share = min(1.0, own / wide + 0.15);
    vec2 c = vec2(s > 0.5 ? 1.0 : -1.0, aPart.z > 0.5 ? 1.0 : -1.0);
    mv.xy += c * wide;
    vN = vec3(c, 0.0);
    down = 1.0;
  }
  gl_Position = projectionMatrix * mv;
  if (kind < 3.5) vN = mat3(viewMatrix) * n;
  vV = mv.xyz;
  float fog = clamp((metres - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  vLit = vec4(flashAt(down), aTrail.w * aLook.x * share * (1.0 - 0.8 * fog) * smoothstep(0.35, 1.3, metres), aLook.y, metres);
  vBody = aBody;
  vHeart = aHeart;
}
`;

export const MEDUSA_FRAG = /* glsl */ `
#include <packing>
varying vec3 vN;
varying vec3 vV;
varying vec4 vPart;
varying vec4 vLit;
varying vec3 vBody;
varying vec3 vHeart;
uniform vec2 uProj; // the lens's own two numbers for depth
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
float line(float d, float w) { return 1.0 - smoothstep(w - 0.65, w + 0.65, d); }
void main() {
  float kind = vPart.x, s = vPart.y, flash = vLit.x;
  float a = vPart.z * 16.0;
  float px = max(fwidth(a), 0.0001), rim = fwidth(s); // (asked for before anything is left out, as they must be)
  float shown = vLit.y * softShare(vLit.w);
  if (kind > 3.5 && kind < 4.5) shown *= smoothstep(0.7, 2.4, vLit.w); // (a thread right before the eye would be a ribbon)
  if (shown <= 0.003) discard;
  float f = min(1.0, abs(dot(vN, vV)) / max(sqrt(dot(vN, vN) * dot(vV, vV)), 1e-9));
  float thin = min(1.0 / max(f, 0.12), 6.0), x = 1.0 - f, edge = x * x * x * smoothstep(0.0, 0.12, f);
  float light = 0.0, warm = 0.0, hides = 0.0;
  if (kind < 0.5) { // the clear bell: its edge, and what light there is from over it on its crown
    float grooves = line(abs(fract(a * 4.0) - 0.5) / (px * 4.0), 0.5) * smoothstep(0.55, 0.95, s) * smoothstep(0.5, 0.2, px * 4.0);
    light = (0.085 * thin + 0.66 * edge + 0.08 * grooves) * (0.66 + 0.91 * flash) + 0.2 * max(0.0, normalize(vN + 1e-6).y) * x;
    hides = 0.1 * thin;
  } else if (kind < 1.5) { // the cup: its ribs, that fork toward the hem, and the canal round that
    float r = abs(fract(a + 0.5) - 0.5);
    r = abs(r - 0.25 * smoothstep(0.4, 0.64, s));
    float many = mix(1.0, 2.0, smoothstep(0.4, 0.64, s));
    float rib = mix(line(r / px, 0.7), min(1.0, 1.4 * px * many), smoothstep(0.2, 0.5, px * many));
    float off = (s - 0.93) / (rim * 0.8 + 0.012), canal = exp(-off * off);
    light = 0.035 * thin * (0.6 + 1.9 * flash) + rib * smoothstep(0.06, 0.2, s) * (0.34 + 0.76 * flash) * (0.55 + 0.45 * edge) + canal * (0.24 + 0.5 * flash);
    warm = 0.35 * (1.0 - s) + 0.3 * flash;
    hides = 0.03 * thin;
  } else if (kind < 2.5) { // the heart
    float ff = f * f, core = ff * ff * f, foot = 1.0 - smoothstep(0.55, 1.0, s);
    light = (0.05 * thin + 0.35 * edge + 0.75 * core * (0.55 + flash)) * (0.85 + 0.98 * flash) * foot;
    warm = 1.0;
    hides = 0.12 * foot;
  } else if (kind < 3.5) { // an arm of lace
    float hem = smoothstep(0.55, 1.0, abs(vPart.z));
    light = (0.045 * thin * (0.7 + 0.5 * sin(s * 38.0 + vPart.z * 7.0) * cos(vPart.z * 9.0 - s * 21.0)) + 0.24 * hem) * (0.55 + 0.9 * flash) * (1.0 - smoothstep(0.45, 1.0, s)) * smoothstep(0.02, 0.14, s);
    warm = 0.55 * (1.0 - s);
    hides = 0.03 * (1.0 - s);
  } else if (kind < 4.5) { // a thread
    float bead = 0.5 + 0.5 * sin(s * 46.0 + vPart.w * 60.0);
    light = (0.3 * (1.0 - 0.5 * s) + 0.95 * flash * (1.0 - 0.4 * s)) * (0.65 + 0.8 * bead * bead * bead) * smoothstep(0.0, 0.05, s) * (1.0 - smoothstep(0.7, 1.0, s));
    warm = 0.25 * flash;
  } else { // a light of the hem
    float d = dot(vN.xy, vN.xy);
    if (d > 1.0) discard;
    light = (1.0 - d) * (0.75 + 1.7 * flash);
    warm = 0.6;
  }
  vec3 tint = mix(vBody, vHeart, clamp(warm, 0.0, 1.0));
  vec3 c = mix(tint, vec3(1.0), 0.5 * smoothstep(0.5, 1.8, light)) * light * shown * ${HDR.emit.halo.toFixed(2)};
  gl_FragColor = vec4(keepWhole(vec3(0.0), c, 0.0), min(hides * shown, 0.6));
  // The mist is laid on by the depth of what is there (shaders/post.ts): where it shines it stands before the mist behind it, and where one sees through it that is as it was.
  float at = gl_FragCoord.z;
  if (uSoft > 0.0) {
    float m = mix(min(sceneMetres(), 990.0), vLit.w, clamp(light * shown * 2.2 + hides, 0.0, 1.0));
    at = min(0.5 * (uProj.y - uProj.x * m) / m + 0.5, 0.999999);
  }
  gl_FragDepth = at;
}
`;
