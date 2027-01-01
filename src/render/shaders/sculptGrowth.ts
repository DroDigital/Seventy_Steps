/**
 * A sculpted cluster of fungi that shines (2027-01-01; render/wonders/glowGrowths.ts; tools/wonders/bake.py). No two clusters are alike, though one was sculpted: each fungus is known from the
 * next, so in one cluster it stands taller, in another smaller, leaning, or is not there. Its light is strongest in its gills and under its cap's hem, comes through the cap, and lies on
 * the stem from above and on the root; its skin is the sculpt's own picture. `ON_WOOD`: they are shelves on a trunk, and are laid round its bark. Render only.
 */

import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const FEET = 12; // the most fungi of one cluster

export const SCULPT_GROWTH_VERT = /* glsl */ `
attribute float aAo;
attribute vec4 aOwn; // how much of the cluster's light is given there
attribute float aPart; // which of its fungi it is of (0: the root)
attribute vec4 aAt; // where it stands, and its size
attribute vec4 aWay; // which way it is turned (the sine and the cosine), how bright it is now, a chance of its own
#ifdef ON_WOOD
/** What they grow on. A trunk: its radius at their foot, and for each metre up how much that changes and how far it leans. A fallen one, or a bough: less than nothing, its radius; how high over
 * their foot its middle lies; and how it slopes along. */
attribute vec4 aWood;
#endif
uniform vec4 uFeet[${FEET}]; // where each fungus has its foot, and how high it stands
uniform float uWind;
varying vec3 vN;
varying vec2 vAt;
varying vec4 vLit; // its own light there, how bright it all is, how open the sky is, and a chance of that fungus's
varying vec3 vObj;
${WONDER_VERT_GLSL}
void main() {
  int k = int(aPart + 0.5);
  vec3 p = position, n = normal;
  float chance = fract(aWay.w * 53.7 + aPart * 0.618034);
  if (k > 0) {
    vec4 foot = uFeet[k];
    float other = fract(chance * 17.31 + 0.37), grown = k > 2 && chance < 0.24 ? 0.0 : mix(0.62, 1.16, other);
    vec3 q = (p - foot.xyz) * grown;
#ifndef ON_WOOD
    float u = clamp(q.y / max(foot.w * grown, 1e-4), 0.0, 1.0), a = chance * 40.0;
    float stir = uTime * (0.7 + 0.5 * chance) + a;
    vec2 lean = vec2(cos(a), sin(a)) * 0.2 * (fract(chance * 7.7) - 0.3) + vec2(sin(stir), cos(stir * 0.83)) * (0.016 + 0.03 * uWind);
    q.xz += lean * u * u * foot.w * grown;
    n.xz -= lean * 1.4 * u * n.y;
#else
    float rise = 0.1 + 0.34 * chance; // (its hem stands up, more or less, as an oyster's does, and shows its gills to who comes by)
    q = vec3(q.x, cos(rise) * q.y + sin(rise) * q.z, cos(rise) * q.z - sin(rise) * q.y);
    n = vec3(n.x, cos(rise) * n.y + sin(rise) * n.z, cos(rise) * n.z - sin(rise) * n.y);
#endif
    p = foot.xyz + q;
  }
  p *= aAt.w * (1.0 + 0.012 * sin(uTime * 0.8 + aWay.w * 25.0) * aOwn.x);
#ifdef ON_WOOD
  float foot_ = uFeet[k].y * aAt.w; // (each shelf sits where its own foot is)
  if (aWood.x < 0.0) {
    float up = clamp(foot_ - aWood.y, 0.93 * aWood.x, -0.93 * aWood.x);
    p.z += 0.95 * sqrt(aWood.x * aWood.x - up * up);
    p.y += aWood.z * p.x;
  } else {
    float thick = max(aWood.x + aWood.y * foot_, 0.05), bend = clamp(p.x / thick, -1.9, 1.9), deep = thick * 0.94 + p.z;
    p = vec3(sin(bend) * deep, p.y, cos(bend) * deep);
    n.xz = vec2(cos(bend) * n.x + sin(bend) * n.z, cos(bend) * n.z - sin(bend) * n.x);
  }
#endif
  mat3 turn = mat3(aWay.y, 0.0, -aWay.x, 0.0, 1.0, 0.0, aWay.x, 0.0, aWay.y);
  vN = turn * n;
  vAt = uv;
  vLit = vec4(aOwn.x, aWay.z, aAo, chance);
  vObj = position;
  vec3 to = aAt.xyz + turn * p;
#ifdef ON_WOOD
  if (aWood.x > 0.0) to.xz += aWood.zw * p.y;
#endif
  wonderLight(to);
}
`;

export const SCULPT_GROWTH_FRAG = /* glsl */ `
uniform sampler2D uPicture;
uniform vec3 uTone;
uniform vec2 uShines; // how strongly its gills do, and its caps
varying vec3 vN;
varying vec2 vAt;
varying vec4 vLit;
varying vec3 vObj;
${WONDER_FRAG_GLSL}
void main() {
  vec3 eye = normalize(uCamPos - vWorld), N = normalize(vN), skin = texture2D(uPicture, vAt).rgb;
  float tone = dot(skin, vec3(0.299, 0.587, 0.114)), f = max(dot(N, eye), 0.0), dark = mix(0.42, 1.0, vLit.z);
  float gill = smoothstep(0.5, 0.95, vLit.x), cap = smoothstep(0.03, 0.5, vLit.x);
  float lit = vLit.y * (0.86 + 0.28 * vLit.w);
  float grain = 0.45 + 0.9 * tone; // (the ribs and the folds of its skin lie dark upon the light that comes through)
  float rim = (1.0 - f) * (1.0 - f), crown = smoothstep(0.35, 0.95, N.y); // (thick at its crown, and thin toward its hem)
  vec3 own = uTone * lit * grain * (gill * uShines.x + cap * (1.0 - gill) * uShines.y * (0.5 + 1.1 * rim) * (1.0 - 0.62 * crown) + 0.05 * (1.0 - cap) * dark);
#ifdef ON_WOOD
  own = mix(own, vec3(max(own.r, max(own.g, own.b))), 0.5 * gill); // (all but white in its gills)
#else
  own += (vec3(1.0) - uTone) * 0.35 * own * own; // (whiter where it is brightest)
#endif
  gl_FragColor = wonderShade(skin * dark, N, 0.5 * cap, own);
}
`;
