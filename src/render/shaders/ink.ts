/**
 * The inky things (2027-01-01; render/wonders/inkThings.ts): kin of the medusae by their bell (shaders/medusa.ts) and nothing like them: slack and lopsided, the hem hanging in uneven lobes, a dark
 * bag within, a few thick ropes, and no light at all. A film of ink: it takes some of the light of what is behind it, more where it is seen along, and has a faint cold edge by the night's own
 * light. They quiver flabbily, and all at once. What of one is in a wall or a tree is gone into it, as into water: the edge is soft. Laid over the mist (render/overMist.ts).
 */

import { INK } from '../../data/wondersDeep';
import { NOISE_GLSL } from './noise';
import { BEHIND_GLSL, CLEAR_FAR_GLSL } from './overMist';

const f = (x: number): string => x.toFixed(5);
/** Which of its parts a vertex is of (`aPart.x`). */
export const INK_PART = { bell: 0, bag: 1, rope: 2 } as const; // (3, in the fragment stage: a rope that is a tatter)

export const INK_VERT = /* glsl */ `
precision highp float;
attribute vec4 aPart; // which part of it, how far down that (0..1), how far round it or which rope and side, a chance of its own
attribute vec4 aAt; // where the middle of its hem is, and how far that is from the hem, metres
attribute vec4 aUp; // the way its crown points, and how far it is into a beat
attribute vec4 aTrail; // how far behind it what hangs from it is, metres; and how much of it is seen
attribute float aOwn; // a number of its own
uniform vec3 uCamPos;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uQuiver; // how hard they quiver now, and how far that has gone
varying vec3 vN;
varying vec3 vV;
varying vec4 vPart;
varying vec3 vSeen; // how much of it is seen, metres from the lens, the breadth of a pixel there as a share of it
${CLEAR_FAR_GLSL}
const float TAU = 6.28318530718;
float pull(float late) { float x = fract(aUp.w - late); return smoothstep(0.0, 0.2, x) * (1.0 - smoothstep(0.24, 0.9, x)); }
vec3 bellAt(float s, float phi, float bag) {
  float own = aOwn * 40.0, w = uTime * 0.37 + own, c = pull(s * 0.12);
  float psi = s * 2.15, r = pow(max(sin(psi), 0.0), 0.8) * 0.9, y = (cos(psi) + 0.5) / 1.5 * (0.58 + 0.2 * sin(own * 1.7));
  float lobe = sin(phi * 3.0 + own) * 0.6 + sin(phi * 5.0 - own * 2.3 + 0.3 * sin(w)) * 0.4;
  float slack = smoothstep(0.35, 1.0, s);
  r *= 1.0 + 0.17 * sin(phi + own * 3.1 + 0.3 * sin(w * 0.7)) + 0.07 * sin(phi * 2.0 - w * 0.9) * s; // lopsided, and that goes slowly about
  r *= 1.0 + 0.11 * sin(phi * 2.0 + s * 5.0 + w * 1.3) * smoothstep(0.1, 0.6, s) + 0.06 * sin(phi * 4.0 - s * 7.0 - w * 1.9 + own); // (lumps, that go about in it)
  r *= 1.0 - 0.24 * c * s;
  y += 0.12 * c * (1.0 - 0.4 * s) + 0.09 * sin(phi - own * 2.0) * (1.0 - s);
  y -= slack * slack * (0.13 + 0.15 * lobe) * (1.0 - 0.5 * c); // the hem hangs, here more and there less
  // It quivers as a jelly does: waves that stand in it, each place a little after the one above it.
  float late = uQuiver.y - s * 1.9;
  float shake = uQuiver.x * (sin(late + phi * 2.0 + own) + 0.7 * sin(late * 1.37 + phi * 3.0 - own)) * ${f(INK.quiver.deep)};
  float lazy = 0.03 * sin(w * 2.1 - s * 4.0 + phi * 2.0) + 0.02 * sin(w * 3.3 + phi * 4.0 - s * 2.0);
  r += (shake + lazy) * (0.25 + s);
  y += 0.7 * shake * (0.3 + s);
  if (bag > 0.5) {
    r = (0.3 + 0.05 * sin(phi * 2.0 + w)) * pow(max(sin(s * 2.75 + 0.1), 0.0), 0.7) * (1.0 + 0.1 * lobe) + 0.6 * shake;
    y = 0.16 + 0.24 * cos(s * 2.9) - 0.12 * s + 0.1 * c + 0.05 * sin(phi + w);
  }
  return vec3(cos(phi) * r, y, sin(phi) * r);
}
mat3 way() {
  vec3 up = normalize(aUp.xyz);
  float a = aOwn * TAU;
  vec3 x = normalize(cross(vec3(cos(a), 0.0, sin(a)), up));
  return mat3(x, up, cross(x, up));
}
// What hangs from it: thick ropes, and (the first three) wide tatters, as ink hangs in water.
vec3 ropeAt(mat3 m, float u, float id, float chance) {
  float phi = (id * 2.4 + 0.6 * chance + aOwn * 5.0), w = uTime * 0.33 + aOwn * 30.0, len = 0.6 + 0.9 * chance;
  vec3 p = bellAt(0.82, phi, 0.0) * vec3(0.72, 1.0, 0.72);
  p.xz *= 1.0 - 0.25 * u;
  float shake = uQuiver.x * sin(uQuiver.y - 2.0 - u * 5.0 + id) * ${f(INK.quiver.deep)} * 1.4 * u;
  vec3 sway = vec3(sin(u * 3.1 + id * 1.9 - w) + 0.4 * sin(u * 6.3 - w * 1.7 + id), 0.0, cos(u * 2.7 + id * 2.3 - w * 0.9) + 0.4 * cos(u * 5.7 - w * 1.5 - id)) * 0.21 * u;
  return m * p * aAt.w + (sway + shake) * aAt.w + aTrail.xyz * pow(u, 1.2) - vec3(0.0, u * len * aAt.w, 0.0);
}
void main() {
  mat3 m = way();
  float kind = aPart.x, s = aPart.y;
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  vN = vec3(0.0, 1.0, 0.0);
  vV = vec3(0.0, 0.0, -1.0);
  vPart = aPart;
  vSeen = vec3(0.0);
  if (aTrail.w <= 0.003) return;
  vec3 p;
  if (kind < 1.5) {
    float phi = aPart.z * TAU;
    vec3 a = bellAt(s, phi, kind);
    p = m * a * aAt.w;
    vN = mat3(viewMatrix) * (m * cross(bellAt(s + 0.03, phi + 0.07, kind) - a, bellAt(s + 0.03, phi, kind) - a));
  } else p = ropeAt(m, s, floor(aPart.z), aPart.w);
  vec3 at = aAt.xyz + p;
  vec4 mv = viewMatrix * vec4(at, 1.0);
  float metres = max(-mv.z, 0.01), pixel = 2.0 * metres / (projectionMatrix[1][1] * max(uRes.y, 1.0)), share = 1.0;
  if (kind > 1.5) { // a rope: a ribbon turned to the eye, thick at its root and lumpy
    vec3 q = (viewMatrix * vec4(aAt.xyz + ropeAt(m, s + 0.05, floor(aPart.z), aPart.w), 1.0)).xyz;
    vec2 t = q.xy / -q.z - mv.xy / metres;
    t = dot(t, t) < 1e-12 ? vec2(0.0, -1.0) : normalize(t);
    bool tatter = aPart.z < 3.0;
    float own = aAt.w * (tatter ? 0.3 * (0.55 + 0.45 * sin(s * 2.6 + 0.4)) + 0.05 * sin(s * 9.0 - uTime * 0.5 + aPart.w * 30.0) : 0.085 * (1.0 - 0.7 * s) + 0.016 * sin(s * 17.0 + aPart.w * 40.0 - uTime * 0.6) * (1.0 - s)), wide = max(own, 0.7 * pixel), side = fract(aPart.z) > 0.25 ? 1.0 : -1.0;
    share = min(1.0, own / wide + 0.2);
    mv.xy += vec2(-t.y, t.x) * side * wide;
    vPart.z = side;
    if (tatter) vPart.x = 3.0;
  }
  gl_Position = projectionMatrix * mv;
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999);
  vV = mv.xyz;
  float d = length(at - uCamPos);
  vSeen = vec3(aTrail.w * share * smoothstep(0.9, 3.0, d) * clearFar(at, d), metres, pixel / aAt.w);
}
`;

export const INK_FRAG = /* glsl */ `
precision highp float;
varying vec3 vN;
varying vec3 vV;
varying vec4 vPart;
varying vec3 vSeen;
uniform vec3 uAmbient;
uniform vec3 uFogColor;
uniform vec3 uLightColor;
uniform float uMoonRound;
uniform float uTime;
${BEHIND_GLSL}
${NOISE_GLSL}
void main() {
  if (vSeen.x < 0.004) discard;
  float into = vSeen.y - worldMetres(); // (metres it is behind the face of what stands there)
  float shown = vSeen.x * exp(-max(into, 0.0) * 1.9);
  if (shown < 0.006 || into > 3.0) discard;
  float kind = vPart.x, s = vPart.y, takes, edge;
  float clouds = (vnoise(vec2(vPart.z * 9.0 + vPart.w * 7.0, s * 3.0 - uTime * 0.09)) + 0.5 * vnoise(vec2(vPart.z * 23.0, s * 7.0 + uTime * 0.13))) / 1.5;
  if (kind < 1.5) { // it has no outline: it is thick where one looks along it, and thins away at its very edge, as what is half fluid does
    float face = min(1.0, abs(dot(vN, vV)) / max(sqrt(dot(vN, vN) * dot(vV, vV)), 1e-9)), x = 1.0 - face;
    float soft_ = smoothstep(0.0, 0.42, face), thin = min(1.0 / max(face, 0.25), 3.0);
    takes = (${f(INK.film.flat)} * thin * (0.35 + 1.1 * clouds) + ${f(INK.film.edge)} * x * x) * soft_;
    edge = x * x * x * smoothstep(0.02, 0.3, face) * (0.25 + 1.1 * clouds);
    if (kind > 0.5) {
      takes *= 1.5;
      edge *= 0.15;
    }
  } else if (kind < 2.5) {
    float round_ = 1.0 - vPart.z * vPart.z;
    takes = 0.3 * round_ * (1.0 - smoothstep(0.5, 1.0, s)) * (0.5 + 0.8 * clouds);
    edge = 0.2 * round_ * smoothstep(0.3, 0.8, abs(vPart.z)) * (1.0 - s) * (1.0 - s);
  } else {
    float round_ = 1.0 - vPart.z * vPart.z, torn = vnoise(vec2(vPart.z * 2.6 + vPart.w * 31.0, s * 6.0 - uTime * 0.16)) * 0.6 + vnoise(vec2(vPart.z * 6.1 - uTime * 0.05, s * 13.0 - uTime * 0.3)) * 0.4;
    takes = 0.3 * round_ * smoothstep(0.25 + 0.3 * s, 0.75 + 0.2 * s, torn) * (1.0 - smoothstep(0.35, 1.0, s));
    edge = 0.0;
  }
  vec3 night = ${`vec3(${INK.cold.map(f).join(', ')})`} * (dot(uAmbient + uFogColor, vec3(0.3, 0.5, 0.2)) + 0.25 * uMoonRound * dot(uLightColor, vec3(0.3, 0.5, 0.2)));
  float a = min(takes, ${f(INK.film.most)}) * shown;
  gl_FragColor = vec4(min(night, 0.55) * edge * ${f(INK.film.rim)} * shown, a);
}
`;
