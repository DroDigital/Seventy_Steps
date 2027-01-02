/**
 * A body that is only half there (2026-12-31; render/wonders/ghosts.ts): thin as breath on glass. Its edge is bright and one sees through its middle; a film of two colours goes over it as it
 * turns, as on a great iridescent cone; the moon lights the side it is on; and under all that there is something left of the colours it had. It comes as breath comes on a pane, in patches, the
 * edges first, and goes the same way. It may be blown to pieces besides (`fray`): triangle by triangle it comes loose where a noise says, turns over, shines and goes off down the wind; or comes
 * in on the wind and is put together.
 *
 * It is drawn three times (`GHOST_STAGE`): its depth, so that only the nearest of it is seen and not its arms through its breast; its light and what it hides, by One and One Minus Its Alpha, the
 * picture's alpha left alone (render/blend.ts); and into the depth again, as far before what stands behind it as it is thick, for the mist is laid by that in the post pass.
 */

import { SOFT_GLSL } from '../softParticles';
import { LAMP_SLOTS } from './common';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './fxMatter';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

export const GHOST_STAGE = { depth: 0, light: 1, mist: 2 } as const;
/** Texels of state before a ghost's bones: its place and a chance of its own; how much of it there is, how far it has frayed, its height, and which way it goes to pieces (1: off down the wind, -1: in
 * on it); the weights of its first four morphs; the wind, and how bright it is. */
export const GHOST_HEADER = 4;

/** What its vertex tells its pixels. */
const VARYINGS = /* glsl */ `
varying vec3 vN;
varying vec3 vTo; // from it to the eye
varying vec3 vAt; // where it is
varying vec3 vRest; // and where that is on the body at rest, of its height
varying vec2 vUv;
varying vec4 vHow; // how much of it there is, how far this flake has come loose, metres from the lens, a chance of its own
varying vec4 vNearby; // what the lantern and the lamps give there; and how bright it is
varying float vFog;
`;

/** `ghostAt(wp, n)`: what every kind of ghost's vertex does last. */
const VERT_END = /* glsl */ `
void ghostAt(vec3 wp, vec3 n) {
  vec4 mv = viewMatrix * vec4(displace(wp), 1.0);
  vN = n;
  vAt = wp;
  vTo = uCamPos - wp;
  vec3 near = uLanternColor * matterFalloff(length(uLanternPos - wp), uLanternRange);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) if (uLamps[i].w > 0.0) near += uLampColors[i] * matterFalloff(length(uLamps[i].xyz - wp), uLamps[i].w);
  vNearby.rgb = near / (1.0 + 0.55 * max(max(near.r, near.g), near.b));
  vFog = matterFog(mv);
  vHow.z = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const GHOST_BODY_VERT = /* glsl */ `
uniform highp sampler2D uBones;
uniform int uStep; // texels a bone
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
attribute vec4 aFlake; // the middle of its triangle, at rest, and a chance of that
attribute vec3 aMorph0;
attribute vec3 aMorph1;
attribute vec3 aMorph2;
attribute vec3 aMorph3;
attribute float aRow;
invariant gl_Position;
${MATTER_VERT_GLSL}
${VARYINGS}
${VERT_END}
vec3 turned(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void carry(float bone, float w, int row, vec3 p, vec3 c, inout vec3 at, inout vec3 mid, inout vec3 n) {
  if (w <= 0.0) return;
  int x = ${GHOST_HEADER} + int(bone + 0.5) * uStep;
  vec4 q = texelFetch(uBones, ivec2(x, row), 0), t = texelFetch(uBones, ivec2(x + 1, row), 0);
  vec3 m = normal;
  if (uStep > 2) { // (a bone that swells)
    vec3 s = texelFetch(uBones, ivec2(x + 2, row), 0).xyz, o = texelFetch(uBones, ivec2(x + 3, row), 0).xyz;
    p = s * p + o;
    c = s * c + o;
    m /= max(abs(s), vec3(1e-3));
  }
  at += w * (t.w * turned(q, p) + t.xyz);
  mid += w * (t.w * turned(q, c) + t.xyz);
  n += w * turned(q, m);
}
void main() {
  int row = int(aRow + 0.5);
  vec4 place = texelFetch(uBones, ivec2(0, row), 0), how = texelFetch(uBones, ivec2(1, row), 0), morph = texelFetch(uBones, ivec2(2, row), 0), wind = texelFetch(uBones, ivec2(3, row), 0);
  vec3 p = position + morph.x * aMorph0 + morph.y * aMorph1 + morph.z * aMorph2 + morph.w * aMorph3;
  vec3 at = vec3(0.0), mid = vec3(0.0), n = vec3(0.0);
  carry(aSkinIndex.x, aSkinWeight.x, row, p, aFlake.xyz, at, mid, n);
  carry(aSkinIndex.y, aSkinWeight.y, row, p, aFlake.xyz, at, mid, n);
  carry(aSkinIndex.z, aSkinWeight.z, row, p, aFlake.xyz, at, mid, n);
  carry(aSkinIndex.w, aSkinWeight.w, row, p, aFlake.xyz, at, mid, n);
  float loose = 0.0;
  if (how.y > 0.0) {
    vec3 r = aFlake.xyz / how.z;
    float order = 0.5 * vnoise(r.xy * 9.0 + r.z * 5.0 + place.w * 31.0) + 0.16 * aFlake.w + 0.34 * clamp(r.y, 0.0, 1.0); // (from the ground up, in patches; the face is the last of it)
    loose = clamp((how.y * 1.42 - order) / 0.42, 0.0, 1.0);
    if (loose > 0.0) {
      float g = loose, k = aFlake.w * 6.283, spin = g * (4.0 + 9.0 * aFlake.w);
      vec3 off = at - mid, ax = normalize(vec3(cos(k), 0.6 * sin(k * 3.0), sin(k)));
      off = off * cos(spin) + cross(ax, off) * sin(spin) + ax * dot(ax, off) * (1.0 - cos(spin));
      float metres = max(0.01, -(viewMatrix * vec4(place.xyz + mid, 1.0)).z), pixel = 2.0 * metres / (projectionMatrix[1][1] * max(uRes.y, 1.0));
      float big = max(1.0 - 0.5 * g, min(3.0, 0.85 * pixel / max(length(off), 0.004)) * smoothstep(0.0, 0.25, g));
      vec3 go = vec3(wind.x, 0.0, wind.y) * how.w * (0.35 * g + (1.5 + 1.7 * aFlake.w) * g * g);
      go.y += 0.3 * g + (0.9 * aFlake.w - 0.25) * g * g;
      go += 0.3 * g * vec3(sin(uTime * 0.9 + k * 2.0 + mid.y * 2.0), 0.6 * sin(uTime * 1.3 + k * 3.0), cos(uTime * 0.8 + k + mid.y * 1.7));
      at = mid + go + off * big;
    }
  }
  vRest = position / how.z;
  vUv = uv;
  vHow = vec4(how.x, loose, 0.0, place.w);
  vNearby.w = wind.z;
  ghostAt(place.xyz + at, n);
}
`;

/** Of the gardens: what stands with them, out of a few shapes (render/wonders/ghostGarden.ts). */
export const GHOST_PLANT_VERT = /* glsl */ `
attribute vec4 aLeaf; // the colour it had, and how freely it sways
attribute vec4 aStand; // where it stands, and its size
attribute vec4 aTurn; // which way it is turned (the sine and the cosine), how much of it there is, a chance of its own
invariant gl_Position;
uniform float uWind;
uniform vec2 uWindDir;
varying vec3 vLeaf;
${MATTER_VERT_GLSL}
${VARYINGS}
${VERT_END}
void main() {
  mat3 turn = mat3(aTurn.y, 0.0, -aTurn.x, 0.0, 1.0, 0.0, aTurn.x, 0.0, aTurn.y);
  float s = aTurn.w * 40.0;
  vec3 p = turn * position * aStand.w, n = turn * normal;
  float sway = aLeaf.w * (0.5 + 0.5 * uWind);
  p.xz += uWindDir * sway * (0.14 + 0.1 * sin(uTime * 0.9 + s + p.y * 0.4)) + sway * 0.06 * vec2(sin(uTime * 1.7 + p.x * 2.0 + s), cos(uTime * 1.4 + p.z * 2.0 + s));
  p.y += sway * 0.09 * sin(uTime * 1.2 + length(position.xz) * 2.0 + s);
  vRest = position * 0.2;
  vLeaf = aLeaf.rgb;
  vUv = vec2(0.0);
  vHow = vec4(aTurn.z, 0.0, 0.0, aTurn.w);
  vNearby.w = 1.0;
  ghostAt(aStand.xyz + p, n);
}
`;

/** `GHOST_PLANT`: its colour comes with the vertex and not from a page. */
export const GHOST_FRAG = /* glsl */ `
#include <packing>
${MATTER_FRAG_GLSL}
uniform float uTime;
uniform vec2 uProj; // the lens's own two numbers for depth
uniform vec2 uWindDir;
uniform vec3 uAmbient;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uCool;
uniform vec3 uWarm;
uniform vec4 uFilm; // how much of the night's light it takes, how bright its edge is, how much of its own colours it has, how much it hides
uniform vec2 uBlown; // how deep what blows through it cuts, and how far it goes out in patches
#ifdef GHOST_PLANT
varying vec3 vLeaf;
#else
uniform sampler2D uPage;
#endif
${VARYINGS}
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
void main() {
  vec3 E = normalize(vTo), N = normalize(vN);
#ifdef GHOST_PLANT
  if (dot(N, E) < 0.0) N = -N;
#endif
  float f = clamp(dot(N, E), 0.0, 1.0), x = 1.0 - f, loose = vHow.y;
  // how much of it is there: in patches, its edges the first to come and the last to go
  float cloud = 0.6 * vnoise(vRest.xy * 7.0 + vRest.z * 4.0 + vHow.w * 19.0) + 0.4 * vnoise(vRest.zy * 15.0 + vRest.x * 9.0);
  float there = clamp((vHow.x * 1.9 - (0.55 * cloud + 0.35 * f)) , 0.0, 1.0) * smoothstep(0.0, 0.1, vHow.x);
  // what blows through it: long streaks along the wind, each a place where nothing is to be seen
  if (uBlown.x > 0.0) {
    float along = dot(vAt.xz, uWindDir), across = dot(vAt.xz, vec2(-uWindDir.y, uWindDir.x));
    float s = vnoise(vec2(along * 0.55 - uTime * 2.6, vAt.y * 5.0 + across * 2.0 + 0.6 * sin(along * 0.8 - uTime))) * 0.65 + mix(0.5, vnoise(vec2(along * 1.7 - uTime * 5.2, vAt.y * 13.0 - across * 4.0)), 1.0 - smoothstep(9.0, 24.0, vHow.z)) * 0.35; // (its fine grain only near by: from afar that is thinner than a point of the picture)
    there *= 1.0 - uBlown.x * smoothstep(0.52, 0.72, s) * (0.55 + 0.45 * f);
  }
  if (uBlown.y > 0.0) { // it is half there: patches of it go out, and come again, slowly, from the ground up
    float gone = vnoise(vRest.xy * 3.2 + vec2(vHow.w * 23.0, -uTime * 0.22)) * 0.65 + vnoise(vRest.zy * 6.5 + vec2(uTime * 0.13, -uTime * 0.31)) * 0.35;
    there *= 1.0 - uBlown.y * smoothstep(0.42, 0.66, gone + 0.16 * (1.0 - 2.0 * vRest.y)) * (1.0 - loose);
  }
  there *= 1.0 - smoothstep(0.55, 1.0, loose);
  there *= smoothstep(1.2, 3.0, vHow.z) * (1.0 - 0.75 * vFog);
  if (there < 0.02) discard;
#if GHOST_STAGE == 0
  gl_FragColor = vec4(0.0);
#else
  float blur = clamp(1.6 * fwidth(x), 0.0, 1.0); // (how much of its roundness one point of the picture holds: where that is all of it, it has no edge, and would be one bright point beside a dark one)
  float rim = mix(x * x * (0.35 + 0.65 * x), 0.24, blur);
  float hides = clamp(uFilm.w * (0.35 + 0.75 * rim) + 0.4 * loose, 0.0, 0.85) * there;
  vec3 L = normalize(uLightDir);
  float moon = max(dot(N, L), 0.0), thin = 0.35 * max(-dot(N, L), 0.0); // (the light comes through it a little)
#ifdef GHOST_PLANT
  thin *= 2.2;
#endif
  float lap = f * 1.1 + vRest.y * 0.8 + 0.35 * cloud + uTime * 0.05 + vHow.w;
  vec3 film = mix(uCool, uWarm, 0.5 + 0.5 * sin(6.28318 * lap));
#ifdef GHOST_PLANT
  vec3 had = vLeaf;
#else
  vec3 had = texture2D(uPage, vUv).rgb;
#endif
  had = had / max(0.35, max(max(had.r, had.g), had.b) * 0.6 + 0.3); // (what there was in the dark of it is seen as well as what was pale)
  float form = 0.72 + 0.5 * dot(had, vec3(0.3333));
  vec3 skin = mix(film * form, had, uFilm.z * (1.0 - 0.6 * loose));
  vec3 night = uAmbient * (0.85 + 0.3 * N.y) + uLightColor * (0.16 + 1.05 * moon + thin);
  vec3 cold = skin * night * uFilm.x * (0.5 + 0.9 * rim + 0.5 * moon);
  vec3 own = film * uFilm.y * (rim * (0.55 + 0.6 * moon) + 0.34 * form * (0.35 + 0.65 * f)) + skin * vNearby.rgb * 0.45 + uCool * loose * (1.0 - loose) * 1.5;
  float by = there * vNearby.w * (uSoft > 0.0 ? clamp((sceneMetres() - vHow.z) / 0.14 + 0.3, 0.0, 1.0) : 1.0); // (soft where it stands on the ground)
  by *= 0.78 + 0.44 * bayer4(gl_FragCoord.xy); // (the picture's own dither: it is never quite whole)
  vec3 c = keepWhole(cold, own, 0.0) * by;
#if GHOST_STAGE == 2
  if (uSoft <= 0.0) discard; // (a mirror's picture has none of its own)
  float m = min(sceneMetres(), 990.0);
  if (m < vHow.z) discard;
  float mine = clamp(2.6 * max(c.r, max(c.g, c.b)) + 0.3 * hides, 0.0, 0.92); // by how much of what is seen there is its own: where it gives no light the mist behind it is left whole, or it would stand there as a dark shape
  gl_FragDepth = mix(min(0.5 * (uProj.y - uProj.x * m) / m + 0.5, 0.999999), gl_FragCoord.z, mine);
  gl_FragColor = vec4(0.0);
#else
  gl_FragColor = vec4(c, min(hides * vNearby.w * by / max(there * vNearby.w, 1e-3), 0.85));
#endif
#endif
}
`;
