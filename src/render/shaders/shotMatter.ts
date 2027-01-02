/**
 * What a thrown thing is made of, as it is seen (2026-12-25, docs/FX_FIDELITY.md "The projectiles"; render/shotKit.ts STUFF): a shot was one
 * flat colour in four tones that no light fell on. Each kind of matter has a surface of its own here, drawn from noise in the thing's own
 * frame (stone's grain and cracks, a bone's pits, wood's rings, scales, writing, a vein), its relief taken by the light; the sky, the moon, the
 * lantern and the lamps light it as they do the world; what is wet or polished takes a streak of them; glass, water, breath and film are seen
 * through by the picture's own dither. A little of its caster's light lies along its edge, so that it is found in the dark.
 */

import { SHOT_FIRE } from '../../data/fxTuning';
import { SHOT_LIGHT } from '../../data/shotTuning';
import { FLAME_MARK } from '../flames';
import { LAMP_SLOTS } from './common';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './fxMatter';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

const f = (n: number): string => n.toFixed(3);
const { dark, lit, heart } = SHOT_FIRE.body;
const L = SHOT_LIGHT;

export const SHOT_VERT = /* glsl */ `
${MATTER_VERT_GLSL}
attribute vec4 aPaint; // its own colour, and how much of its caster's light is in it
attribute vec4 aStuff; // what it is made of, its gloss, its glow, and how open it lies (1: no crease)
attribute vec2 aMove;
attribute float aSeed;
#ifdef BURNS
attribute vec3 aBack; // the way its flames stream, of length 1
varying float vBack; // how far this face is turned to them
varying float vWaver;
#endif
varying vec3 vObj;
varying vec3 vNorm;
varying vec3 vWorld;
varying vec4 vPaint;
varying vec4 vStuff;
varying vec3 vColor;
varying vec3 vNear; // what the lantern and the lamps give there...
varying vec3 vNearTo; // ...and where it comes from
varying float vFog;
varying float vSeed;
void main() {
  vec3 p = position;
  float w = aMove.x;
  if (aMove.y > 0.5 && aMove.y < 1.5) p.x += w * 0.3 * sin(p.z * 3.2 - uTime * 11.0 + aSeed);
  else if (aMove.y > 1.5 && aMove.y < 2.5) p *= 1.0 + w * 0.09 * sin(uTime * 8.0 + aSeed + dot(p, vec3(1.7, 2.3, 1.1)) * 2.1);
  else if (aMove.y > 2.5) p.y += w * 0.2 * sin(uTime * 12.0 + aSeed + p.x * 2.4);
  mat4 m = modelMatrix * instanceMatrix;
  vec4 at = m * vec4(p, 1.0);
  vObj = position;
  vWorld = at.xyz;
  vNorm = mat3(m) * normal;
  vPaint = aPaint;
  vStuff = aStuff;
  vColor = instanceColor;
  vSeed = aSeed;
  vec3 sum = vec3(0.0), to = vec3(0.0);
  vec3 away = uLanternPos - at.xyz;
  vec3 one = uLanternColor * matterFalloff(length(away), uLanternRange);
  sum += one;
  to += normalize(away) * dot(one, vec3(0.33));
  for (int i = 0; i < ${LAMP_SLOTS}; i++) if (uLamps[i].w > 0.0) {
    away = uLamps[i].xyz - at.xyz;
    one = uLampColors[i] * matterFalloff(length(away), uLamps[i].w);
    sum += one;
    to += normalize(away) * dot(one, vec3(0.33));
  }
  vNear = sum / (1.0 + 0.55 * max(max(sum.r, sum.g), sum.b));
  vNearTo = to + vec3(0.0, 1e-4, 0.0);
#ifdef BURNS
  vBack = dot(normalize(vNorm), aBack);
  vWaver = 0.86 + 0.1 * sin(uTime * 19.0 + aSeed) + 0.06 * sin(uTime * 31.0 + aSeed * 3.0);
#endif
  vec4 vp = viewMatrix * at;
  vFog = matterFog(vp);
  gl_Position = projectionMatrix * vp;
}
`;

export const SHOT_FRAG = /* glsl */ `
${MATTER_FRAG_GLSL}
uniform float uTime;
uniform vec3 uCamPos;
uniform vec3 uAmbient;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
varying vec3 vObj;
varying vec3 vNorm;
varying vec3 vWorld;
varying vec4 vPaint;
varying vec4 vStuff;
varying vec3 vColor;
varying vec3 vNear;
varying vec3 vNearTo;
varying float vFog;
varying float vSeed;
#ifdef BURNS
varying float vBack;
varying float vWaver;
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
#endif

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float n3(vec3 p) {
  vec3 i = floor(p), u = fract(p);
  u = u * u * (3.0 - 2.0 * u);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), u.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), u.x), u.y),
             mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), u.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), u.x), u.y), u.z);
}
float fbm(vec3 p) { return 0.55 * n3(p) + 0.3 * n3(p * 2.17 + 7.1) + 0.15 * n3(p * 4.6 + 3.3); }
/** Nought along the threads where the noise crosses its middle. */
float thread(float n, float w) { return smoothstep(0.0, w, abs(n - 0.5)); }

void main() {
  vec3 N = normalize(vNorm);
  vec3 eye = normalize(uCamPos - vWorld);
  if (dot(N, eye) < 0.0) N = -N;
  float id = floor(vStuff.x + 0.5);
  float gloss = vStuff.y, glow = vStuff.z, open = vStuff.w;
  vec3 q = vObj + vSeed * 3.7;
  vec3 c = mix(vPaint.rgb, vColor, vPaint.w * 0.85);
  float h = 0.0, relief = 0.0, there = 1.0, face = max(dot(N, eye), 0.0), edge = 1.0 - face;
  float self = ${f(L.self)};

  if (id == 13.0) { // light: a white heart, its caster's hue about it
#ifdef BURNS
    float deep = pow(abs(dot(N, eye)), 1.6); // (hottest where it is seen deepest: a round one's edge is orange)
    gl_FragColor = vec4(mix(vColor * vec3(1.0, 0.62, 0.42), mix(vColor, vec3(1.0, 0.94, 0.76), 0.5) * ${f(heart)}, deep), ${f(FLAME_MARK)});
    return;
#endif
    float beat = 0.9 + 0.1 * sin(uTime * 17.0 + vSeed * 5.0 + vObj.z * 3.0);
    vec3 heartOf = mix(vColor, vec3(1.0), ${f(L.white)});
    vec3 shine = mix(c * ${f(L.halo)}, heartOf * ${f(L.heart)}, smoothstep(0.25, 0.95, face) * (0.55 + 0.45 * n3(q * 4.0 - vec3(0.0, 0.0, uTime * 6.0)))) * beat * glow;
    gl_FragColor = vec4(mix(shine, uFogColor, vFog * uFogAmount * 0.35), 1.0);
    return;
  }
  if (id == 0.0) { // stone
    float n = fbm(q * 3.1);
    float grain = n3(q * 17.0);
    float crack = thread(n3(q * 2.3 + 4.0), 0.035);
    c *= (0.62 + 0.62 * n) * (0.84 + 0.32 * grain) * mix(0.45, 1.0, crack);
    c = mix(c, c * vec3(0.86, 0.95, 0.82), smoothstep(0.55, 0.75, n3(q * 1.4 + 9.0)) * 0.6);
    h = 0.6 * n + 0.25 * grain + 0.35 * crack;
    relief = 0.05;
  } else if (id == 1.0) { // earth: crumbs, and roots' threads in it
    float n = fbm(q * 5.0);
    float crumb = n3(q * 14.0);
    c *= (0.5 + 0.75 * n) * (0.65 + 0.7 * crumb);
    c = mix(c, vec3(0.52, 0.44, 0.32), (1.0 - thread(n3(q * vec3(6.0, 6.0, 1.5)), 0.03)) * 0.5);
    h = n + 0.7 * crumb;
    relief = 0.06;
  } else if (id == 2.0) { // bone: pits, hairlines, old dirt in its hollows
    float n = fbm(q * vec3(3.4, 3.4, 1.8));
    float pit = smoothstep(0.62, 0.8, n3(q * 15.0));
    float line = thread(n3(q * vec3(5.0, 5.0, 1.2) + 2.0), 0.03);
    c *= (0.78 + 0.36 * n) * mix(1.0, 0.62, pit) * mix(0.6, 1.0, line);
    c = mix(c * vec3(0.5, 0.36, 0.22), c, smoothstep(0.35, 0.95, open));
    h = n * 0.4 - pit * 0.6 + line * 0.3;
    relief = 0.028;
  } else if (id == 3.0) { // wood: its rings, drawn along
    float n = n3(q * vec3(8.0, 8.0, 0.9)) * 0.7 + 0.3 * n3(q * vec3(19.0, 19.0, 1.6));
    c *= 0.55 + 0.8 * n;
    h = n;
    relief = 0.03;
  } else if (id == 4.0) { // iron, and its rust
    float n = fbm(q * 4.0);
    float rust = smoothstep(0.5, 0.68, n);
    c = mix(c * (0.55 + 0.5 * n3(q * 12.0)), vec3(0.42, 0.24, 0.13) * (0.6 + 0.7 * n3(q * 16.0)), rust * 0.8);
    gloss *= 1.0 - 0.75 * rust;
    h = n3(q * 11.0) + rust * 0.4;
    relief = 0.02;
  } else if (id == 5.0) { // gold and brass: dark where nobody's thumb has been
    float n = fbm(q * 6.0);
    c *= mix(0.4, 1.12, smoothstep(0.3, 0.95, open)) * (0.8 + 0.35 * n);
    h = n;
    relief = 0.014;
  } else if (id == 6.0) { // clay
    float n = fbm(q * vec3(4.0, 9.0, 4.0));
    c *= (0.74 + 0.45 * n) * mix(0.6, 1.0, thread(n3(q * 2.6 + 6.0), 0.022));
    h = n + 0.4 * n3(q * 20.0);
    relief = 0.016;
  } else if (id == 7.0) { // glass: its edges, and what stands behind it
    there = 0.2 + 0.8 * pow(edge, 1.7);
    c = mix(c, vec3(0.92, 0.97, 0.95), pow(edge, 3.0) * 0.5);
  } else if (id == 8.0) { // paper: torn at its edge, written on
    float torn = max(abs(vObj.x) / 0.85, abs(vObj.y) / 1.05) + 0.14 * n3(vObj * 5.0 + vSeed) + 0.05 * n3(vObj * 17.0);
    if (torn > 1.04) discard;
    float row = abs(fract(vObj.y * 5.2) - 0.5);
    float word = step(0.36, n3(vec3(vObj.x * 9.0, floor(vObj.y * 5.2) * 7.3, 1.0))) * step(abs(vObj.x), 0.62) * step(abs(vObj.y + 0.1), 0.78);
    float ink = word * smoothstep(0.24, 0.12, abs(row - 0.16 * n3(vec3(vObj.x * 30.0, vObj.y * 30.0, 2.0)))) ;
    c *= 0.72 + 0.4 * fbm(q * 2.4);
    c = mix(c * vec3(0.45, 0.3, 0.18), c, smoothstep(1.03, 0.84, torn));
    c = mix(c, vec3(0.1, 0.07, 0.06), ink * 0.85);
    self *= 1.5;
  } else if (id == 9.0) { // flesh: mottled, veined
    float n = fbm(q * 3.6);
    float vein = 1.0 - thread(n3(q * vec3(4.4, 4.4, 2.6) + 5.0), 0.05);
    c *= 0.72 + 0.55 * n;
    c = mix(c, c * vec3(0.72, 0.34, 0.4), vein * 0.65);
    h = n * 0.5 + vein * 0.5;
    relief = 0.022;
  } else if (id == 10.0) { // slime: dark in its depth, light through its edge, folds that creep back along it
    float n = fbm(q * vec3(2.6, 2.6, 1.7) + vec3(0.0, 0.0, uTime * 1.6));
    c = mix(c * (0.45 + 0.6 * n), c * 1.7 + vColor * 0.16, pow(edge, 2.0) * 0.85);
    h = n;
    relief = 0.12;
  } else if (id == 11.0) { // water: deep where it is looked through, white where it breaks
    float n = fbm(q * vec3(3.0, 3.0, 1.6) + vec3(0.0, 0.0, uTime * 3.2));
    float fine = n3(q * vec3(9.0, 9.0, 4.0) + vec3(0.0, 0.0, uTime * 6.0));
    float white = max(smoothstep(0.52, 0.66, n) * 0.8, smoothstep(0.45, 0.9, edge + 0.45 * (fine - 0.5)));
    there = 0.55 + 0.45 * white;
    c = mix(c, vec3(0.8, 0.88, 0.91), white * 0.85);
    h = n + 0.4 * fine;
    relief = 0.1;
  } else if (id == 12.0) { // ice and crystal: clouded, cracked white within, its edges lit
    float n = fbm(q * 2.7);
    float flaw = 1.0 - thread(n3(q * 3.3 + 8.0), 0.045);
    c = c * (0.55 + 0.7 * n) + vec3(0.8, 0.9, 1.0) * flaw * 0.3 + c * pow(edge, 2.2) * 0.8;
    h = n;
    relief = 0.02;
  } else if (id == 14.0) { // breath, wind: strands that stream back, seen through
    float n = 0.6 * n3(q * vec3(5.0, 5.0, 1.5) + vec3(0.0, 0.0, uTime * 7.0)) + 0.4 * n3(q * vec3(11.0, 11.0, 3.0) + vec3(0.0, 0.0, uTime * 12.0));
    there = smoothstep(0.3, 0.66, n + 0.22 * edge) * 0.85;
    c *= 0.75 + 0.5 * n;
  } else if (id == 15.0) { // fungus: warted, its hollows dark
    float n = n3(q * 7.0);
    float wart = smoothstep(0.5, 0.75, n3(q * 12.0));
    c *= (0.62 + 0.5 * n) * (0.85 + 0.45 * wart);
    c = mix(c * vec3(0.55, 0.4, 0.45), c, smoothstep(0.3, 0.95, open));
    h = n + wart * 0.7;
    relief = 0.05;
  } else if (id == 16.0) { // scales, and a diamond down the back
    float a = atan(vObj.x, vObj.y);
    vec2 g = vec2(a * 2.9, vObj.z * 8.5);
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 s = fract(g) - 0.5;
    float d = length(s * vec2(1.0, 0.9));
    float diamond = smoothstep(0.42, 0.36, abs(a) * 0.42 + abs(fract(vObj.z * 1.35) - 0.5) * 0.9);
    c = mix(c, c * vec3(0.3, 0.26, 0.24), diamond * 0.85) * (1.1 - 0.75 * smoothstep(0.32, 0.55, d));
    h = 1.0 - d;
    relief = 0.05;
  } else if (id == 17.0) { // petals, feathers, weed: ribbed, the light through them
    float n = n3(vec3(atan(vObj.x, vObj.y) * 9.0, length(vObj.xy) * 1.6, 1.0));
    c *= 0.62 + 0.62 * n;
    c += c * max(-dot(normalize(vNorm), eye), 0.0) * 0.4;
    h = n;
    relief = 0.02;
  } else if (id == 18.0) { // a film: seen through, its colours turning with the look
    float t = edge * 1.6 + 0.35 * fbm(q * 1.5 + uTime * 0.35);
    vec3 turn = 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67)));
    there = 0.22 + 0.78 * pow(edge, 1.3);
    c = mix(c, c * (0.55 + 0.9 * turn), 0.65);
    gloss = 1.0;
  }

  if (relief > 0.0) { // its relief, as the light finds it
    vec3 dx = dFdx(vWorld), dy = dFdy(vWorld);
    vec3 r1 = cross(dy, N), r2 = cross(N, dx);
    float det = dot(dx, r1);
    N = normalize(abs(det) * N - relief * sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
  }
#ifdef BURNS
  if (there < 0.5) discard;
#else
  if (there < 0.02 || (there < 0.999 && !gl_FrontFacing)) discard; // (laid over what is behind it by as much as it is there, and its far side not seen through its near one: render/laidSoft.ts)
#endif

#ifdef BURNS
  float air = vFog * uFogAmount * 0.45;
  vec3 cold = mix(c * ${f(dark)} * (0.5 + 0.5 * max(dot(N, uLightDir), 0.0)), uFogColor, air);
  gl_FragColor = vec4(keepWhole(cold, c * 1.6 * vColor * (${f(lit)} * smoothstep(-0.7, 0.85, vBack) * vWaver * (1.0 - air)), 0.0), 1.0);
#else
  vec3 toLamp = normalize(vNearTo);
  float moon = max(dot(N, uLightDir), 0.0);
  float lamp = max(dot(N, toLamp), 0.0);
  vec3 light = uAmbient * ${f(L.sky)} * open * (0.8 + 0.2 * N.y) + uLightColor * ${f(L.moon)} * moon * (0.45 + 0.55 * open) + vNear * ${f(L.lamp)} * (0.25 + 0.75 * lamp) * (0.5 + 0.5 * open);
  vec3 col = c * (light + (self + glow) * (0.45 + 0.55 * open));
  if (gloss > 0.0) { // its shine
    float tight = mix(9.0, 58.0, gloss);
    vec3 s = uLightColor * pow(max(dot(N, normalize(uLightDir + eye)), 0.0), tight) + vNear * pow(max(dot(N, normalize(toLamp + eye)), 0.0), tight);
    vec3 of = id == 5.0 || id == 4.0 ? mix(vec3(1.0), c * 2.0, 0.6) : vec3(1.0);
    col += s * of * gloss * ${f(L.shine)} + (uAmbient * of) * pow(edge, 3.0) * gloss * 0.6;
  }
  col += vColor * pow(edge, 2.6) * ${f(L.rim)} * (0.4 + 0.6 * open); // its caster's light along its edge: found in the dark
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount * 0.45), there);
#endif
}
`;
