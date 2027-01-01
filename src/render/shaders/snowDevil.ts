/**
 * A snow devil (2026-12-31; render/wonders/snowDevils.ts): a rope of turning snow. It is made of sheets, each a strip of snow bent round the axis, that come out of the foot, climb as they go
 * round and are gone before the top; of the skirt that is thrown out where it stands; of threads of drift that run in over the ice to its foot; and of grains. All of it is laid out here
 * from the clock alone: nothing of it is kept. The moon lights the side it is on, and shines through what stands before it; from over it the curtains of the sky give a little of their own.
 *
 * Snow hides and does not shine: it is laid on by One and One Minus Its Alpha, and the picture's alpha is left alone (render/blend.ts). The mist is laid by depth in the post pass, so it is drawn
 * again into the depth alone (`DEVIL_DEPTH`), as far before what stands behind it as it is thick.
 */

import { SNOW_DEVILS } from '../../data/wondersFar';
import { SOFT_GLSL } from '../softParticles';
import { LAMP_SLOTS } from './common';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './fxMatter';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

/** Which part of it a vertex is of (`aSheet.w`). */
export const DEVIL_PART = { column: 0, skirt: 1, drift: 2, grain: 3 } as const;

const D = SNOW_DEVILS;
const v3 = (c: readonly number[]): string => `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`;

export const DEVIL_VERT = /* glsl */ `
attribute vec4 aSheet; // how far along it (0..1), how far across (-1..1), a chance of its own (and the number of its strip), and which part
attribute vec4 aFoot; // where it stands, and how wide it is, metres
attribute vec4 aHead; // where its head is from over its foot, how high it is, and how far it has gone round
attribute vec4 aHow; // how much there is of it, how far up it has climbed, how far its column has parted, and how far up that is
attribute vec4 aOwn; // how the ground slopes there, a chance of its own, and how much snow it lifts (its sign: the way it goes round)
${MATTER_VERT_GLSL}
varying vec2 vQ; // along and across it
varying vec4 vSnow; // how thick it is there, its part, a chance of its own, metres from the lens
varying vec3 vOut; // the way it faces
varying vec3 vTo; // from it to the eye
varying vec3 vNearby; // what the lantern and the lamps give there
varying vec2 vRun; // the snow as it goes: how far round, and how far up, metres
varying float vFog;
const float TAU = 6.28318530718;
float chance(float n) { return fract(sin(n * 127.1 + aOwn.z * 311.7) * 43758.5453); }
/** The middle of the column so far up it (0..1): it leans after its head, and bends that run up it bow it to and fro. */
vec3 axis(float h) {
  float high = aHead.z, t = uTime, s = aOwn.z * 40.0;
  vec2 bow = vec2(sin(h * 5.1 - t * 1.25 + s) + 0.45 * sin(h * 11.0 - t * 2.3 + s * 1.7), cos(h * 4.3 - t * 1.05 + s * 2.1) + 0.45 * cos(h * 9.7 - t * 2.0 + s));
  vec2 off = aHead.xy * pow(h, 1.55) + bow * high * 0.028 * smoothstep(0.02, 0.5, h);
  return vec3(off.x, h * high, off.y);
}
/** How wide it is there: narrow at its foot, wide where it goes to pieces, and bulges run up it. */
float wide(float h) {
  return aFoot.w * (0.27 + 0.16 * h + 0.66 * h * h) * (1.0 + 0.2 * sin(h * 17.0 - uTime * 3.6 + aOwn.z * 30.0));
}
void main() {
  float u = aSheet.x, v = aSheet.y, kind = aSheet.w, id = aSheet.z;
  float way = sign(aOwn.w), lift = abs(aOwn.w), turn = aHead.w, high = aHead.z;
  float c1 = chance(id), c2 = chance(id + 17.3), c3 = chance(id + 41.9);
  float thick = aHow.x;
  vec3 at, out_;
  vQ = vec2(u, v);
  if (kind < 0.5) { // a sheet of the column: it comes out of the foot, climbs, goes round and is gone
    float span = 0.26 + 0.3 * c1, t = uTime / (5.2 + 4.2 * c2) + c3, life = fract(t);
    float c4 = chance(id + floor(t) * 7.7);
    float from = mix(-0.1 - 0.5 * span, 1.02, life), h = clamp(from + u * span, 0.0, 1.0);
    float half_ = 0.55 + 0.75 * c4;
    float a = c4 * TAU + turn * (1.0 - 0.35 * c1) + way * (h * high * 0.34 / (0.4 + aFoot.w) + v * half_);
    float r = wide(h) * (0.72 + 0.5 * c1);
    out_ = vec3(cos(a), 0.0, sin(a));
    at = axis(h) + out_ * r;
    at.y += 0.25 * v * way * r; // (it climbs as it goes round)
    thick *= smoothstep(0.0, 0.16, life) * (1.0 - smoothstep(0.72, 1.0, life)) * smoothstep(0.0, 0.05, h) * (1.0 - smoothstep(0.62, 1.0, h)) * (1.0 - 0.45 * h);
    thick *= 1.0 - smoothstep(aHow.y - 0.12, aHow.y + 0.02, h); // (as far as it has climbed)
    thick *= 1.0 - aHow.z * smoothstep(aHow.w - 0.03, aHow.w + 0.09, h);
    vRun = vec2(v * half_ * r - way * uTime * 0.5, h * high);
  } else if (kind < 1.5) { // the skirt: a puff thrown out from the foot all round, that turns over and sinks
    float t = uTime / (1.5 + 1.3 * c2) + c3, life = fract(t), c4 = chance(id + floor(t) * 5.1);
    float a = c4 * TAU + turn * 0.5 + way * (v * (0.5 + 0.35 * c1) + life * 1.6);
    float big = (0.55 + 0.45 * aFoot.w) * (0.7 + 0.6 * c1), r = 0.25 + big * (1.7 * life * (0.45 + 0.55 * u) + 0.5 * u);
    out_ = normalize(vec3(cos(a), 0.35, sin(a)));
    at = vec3(cos(a) * r, big * (0.1 + 1.25 * u * (1.0 - 0.45 * life)) * (0.5 + 0.9 * sin(3.1416 * min(1.0, life * 1.1 + 0.15))) - 0.1, sin(a) * r);
    at.y += dot(at.xz, aOwn.xy);
    thick = lift * smoothstep(0.0, 0.18, life) * (1.0 - life) * (1.0 - life) * 2.1;
    vRun = vec2(v * r - way * uTime * 0.4, at.y * 2.0);
  } else if (kind < 2.5) { // a thread of drift that runs in over the ice
    float t = uTime / (1.7 + 1.5 * c2) + c3, life = fract(t), c4 = chance(id + floor(t) * 3.3);
    float s = life * 1.25 - u * 0.25, r = mix(3.2 + 3.4 * c1, 0.3, clamp(s, 0.0, 1.0));
    float a = c4 * TAU + way * 2.6 * s + 0.02 * turn;
    out_ = vec3(0.0, 1.0, 0.0);
    at = vec3(cos(a), 0.0, sin(a)) * (r + v * (0.1 + 0.2 * c2));
    at.y = 0.09 + dot(at.xz, aOwn.xy);
    thick = lift * 0.55 * smoothstep(0.0, 0.2, life) * (1.0 - smoothstep(0.8, 1.0, life));
    vRun = vec2(u * 6.0, v);
  } else { // a grain: round and up, or thrown out from the foot
    float flung = step(0.55, c1), t = uTime / mix(4.0 + 4.0 * c2, 1.3 + 0.9 * c2, flung) + c3, life = fract(t), c4 = chance(id + floor(t) * 9.1);
    float h = life * (0.35 + 0.65 * c4), a = c4 * TAU * 7.0 + turn * mix(0.9 - 0.4 * c2, 0.35, flung) + way * h * 6.0;
    if (flung > 0.5) {
      float r = 0.3 + (1.2 + 2.6 * c2) * life * (0.6 + 0.4 * aFoot.w);
      at = vec3(cos(a) * r, 0.1 + (1.1 + 2.0 * c4) * life * (1.0 - life) * 2.2, sin(a) * r);
      at.y += dot(at.xz, aOwn.xy);
      thick = lift * (1.0 - life * life);
    } else {
      at = axis(h) + vec3(cos(a), 0.0, sin(a)) * wide(h) * (0.9 + 0.7 * c2);
      thick *= smoothstep(0.0, 0.1, life) * (1.0 - smoothstep(0.7, 1.0, life)) * (1.0 - smoothstep(aHow.y - 0.1, aHow.y, h)) * (1.0 - aHow.z * smoothstep(aHow.w - 0.02, aHow.w + 0.06, h));
    }
    out_ = vec3(cos(a), 0.0, sin(a));
    vRun = vec2(0.0);
  }
  vec3 wp = aFoot.xyz + at;
  vec4 mv = viewMatrix * vec4(displace(wp), 1.0);
  float metres = max(-mv.z, 0.01), pixel = 2.0 * metres / (projectionMatrix[1][1] * max(uRes.y, 1.0));
  if (kind > 2.5) { // (a grain is never smaller than the picture can show, and fainter for it)
    float own = 0.02 + 0.022 * c2, big = max(own, 0.62 * pixel);
    vec2 q = vec2(u * 2.0 - 1.0, v);
    mv.xy += q * big;
    thick *= min(1.0, own * own / (big * big) + 0.12) * (0.5 + 1.3 * step(0.86, fract(c3 * 7.0 + uTime * (1.5 + c1))));
    vQ = q;
  } else if (kind < 0.5) { // nor is the rope
    float r = wide(vRun.y / max(high, 0.1)), least = 0.75 * pixel;
    if (r < least) mv.xyz += mat3(viewMatrix) * out_ * (least - r);
  }
  vOut = out_;
  vTo = uCamPos - wp;
  vec3 near = uLanternColor * matterFalloff(length(uLanternPos - wp), uLanternRange);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) if (uLamps[i].w > 0.0) near += uLampColors[i] * matterFalloff(length(uLamps[i].xyz - wp), uLamps[i].w);
  vNearby = near / (1.0 + 0.55 * max(max(near.r, near.g), near.b));
  vFog = matterFog(mv);
  vSnow = vec4(thick * smoothstep(0.5, 2.6, metres), kind, id + aOwn.z * 9.0, metres);
  gl_Position = projectionMatrix * mv;
}
`;

export const DEVIL_FRAG = /* glsl */ `
#include <packing>
${MATTER_FRAG_GLSL}
uniform float uTime;
uniform vec2 uProj; // the lens's own two numbers for depth
uniform vec3 uAmbient;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
varying vec2 vQ;
varying vec4 vSnow;
varying vec3 vOut;
varying vec3 vTo;
varying vec3 vNearby;
varying vec2 vRun;
varying float vFog;
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
/** How much of what is behind it the snow hides here. */
float cover() {
  float kind = vSnow.y, s = vSnow.z * 13.7, a;
  float u = vQ.x, v = vQ.y, soft = 1.0 - v * v;
  if (kind > 2.5) {
    float d = dot(vQ, vQ);
    if (d > 1.0) return 0.0;
    a = (1.0 - d) * 1.7;
  } else if (kind > 1.5) {
    a = soft * sin(3.1416 * u) * (0.3 + 0.9 * vnoise(vec2(vRun.x * 1.4 - uTime * 2.0, v * 2.0 + s)));
  } else {
    vec2 p = vec2(vRun.x * 0.9 + s, vRun.y * 1.7); // it is drawn out along the way it goes
    float grain = 0.6 * vnoise(p * vec2(0.9, 1.5)) + 0.4 * vnoise(p * vec2(2.6, 4.6) + 7.0);
    float ends = kind < 0.5 ? smoothstep(0.0, 0.3, u) * (1.0 - smoothstep(0.62, 1.0, u)) : smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.35, 1.0, u));
    float torn = 0.24 + 0.34 * (1.0 - soft); // (its edges are torn, not cut)
    a = ends * soft * smoothstep(torn, torn + 0.42, grain) * (kind < 0.5 ? 1.0 : 1.15);
    float f = abs(dot(normalize(vOut + 1e-5), normalize(vTo)));
    a *= min(1.0 / max(f, 0.3), 2.6) * 0.62; // (a sheet seen along itself is thicker)
  }
  return clamp(a * vSnow.x * ${D.thick.toFixed(3)}, 0.0, 0.92) * (1.0 - 0.45 * vFog);
}
void main() {
  float a = cover() * softShare(vSnow.w);
  if (a < 0.006) discard;
#ifdef DEVIL_DEPTH
  if (uSoft <= 0.0) discard; // (a mirror's picture has none of its own)
  float m = min(sceneMetres(), 990.0), behind = 0.5 * (uProj.y - uProj.x * m) / m + 0.5;
  gl_FragDepth = mix(min(behind, 0.999999), gl_FragCoord.z, min(1.0, a * 1.5));
  gl_FragColor = vec4(0.0);
#else
  vec3 L = normalize(uLightDir), E = normalize(vTo), N = normalize(vOut + 1e-5);
  float kind = vSnow.y;
  float moon = 0.16 + 0.84 * smoothstep(-0.55, 0.9, dot(N, L)); // the side the moon is on
  float through = pow(max(dot(-E, L), 0.0), 6.0); // and what stands before it is lit through
  float up = smoothstep(-1.0, 14.0, vRun.y) * step(kind, 0.5);
  float lap = uTime * ${(6.28318 / D.aurora.lap).toFixed(4)} + vSnow.z;
  vec3 sky = mix(${v3(D.aurora.low)}, ${v3(D.aurora.high)}, 0.5 + 0.5 * sin(lap * 0.7 + 2.0)) * (0.45 + 0.55 * sin(lap)) * ${D.aurora.strong.toFixed(3)} * (0.35 + 0.65 * up);
  vec3 snow = ${v3(D.snow)};
  vec3 cold = snow * (uAmbient * (0.72 + 0.3 * moon) + uLightColor * (moon * ${D.moon.toFixed(3)} * 0.62 + 0.9 * through) + max(sky, 0.0));
  if (kind > 2.5) cold *= 1.35;
  vec3 c = keepWhole(cold, snow * vNearby * 0.75, 0.0);
  c = mix(c, uFogColor, vFog * uFogAmount * 0.6);
  a = clamp(floor(a * 7.0 + bayer4(gl_FragCoord.xy)) / 7.0 * 0.5 + a * 0.5, 0.0, 1.0); // (half of it by the picture's own dither: snow is grains)
  gl_FragColor = vec4(c * a, a);
#endif
}
`;
