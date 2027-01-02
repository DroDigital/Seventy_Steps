/**
 * Bodies of four dimensions, and bubbles of four, as they are seen in three (2027-01-01; render/wonders/shapes4.ts; the bodies: render/wonders/polytopes.ts). A body's points are turned here in four
 * dimensions and looked at from a place along the fourth way: what is nearer along that is larger and brighter, so that a cell swells out through the others as it comes round and dwindles into them as
 * it goes. Its films bulge as those of a froth do, each toward the ball of four dimensions it lies in.
 *
 * It is the film that is seen, and it is a soap bubble's: dark and all but clear where one looks straight through it, bright where it is seen along, with slow bands of three lights going over it, a
 * little of what is behind it taken away, and the stars there moved. Where our own space cuts the body a soft light lies across the films, and wanders over them as it turns. Two films meet in a
 * seam: that shines in places, where our space cuts it most, and is not to be seen in others. They are laid over the mist (render/overMist.ts), dimmed by what mist there is before them; each is drawn
 * again upside down in the wet sand, as the sand lies. The vast ones far out are drawn with the sky, before the far silhouettes, and the mist lies on them as on those.
 */

import { SHAPES } from '../../data/wondersDeep';
import { NOISE_GLSL } from './noise';
import { BEHIND_GLSL, CLEAR_FAR_GLSL } from './overMist';

const f = (x: number): string => x.toFixed(5);
const F = SHAPES.film;
const vec = (c: readonly number[]): string => `vec3(${c.map(f).join(', ')})`;

const VERT = /* glsl */ `
precision highp float;
uniform vec3 uCamPos;
uniform vec2 uRes;
uniform vec3 uAt; // its middle
uniform vec2 uShore; // 1: this is its image in the sand; the height the sand lies at
varying vec3 vTo; // from the lens to the place, metres
varying vec4 vLit; // how much of it is seen, metres from the lens along the view, and how far along the fourth way
${CLEAR_FAR_GLSL}
vec3 stands(vec3 p) {
  p += uAt;
  if (uShore.x > 0.5) p.y = 2.0 * uShore.y - p.y;
  return p;
}
// Past the far plane it is drawn all the same: what stands before it is asked of the picture's own depth.
vec4 lens(vec4 view) {
  vec4 c = projectionMatrix * view;
  c.z = min(c.z, c.w * 0.9999);
  return c;
}
float seenAt(vec3 p) {
  float d = length(p - uCamPos);
#ifdef FAR_OUT
  return smoothstep(-0.01, 0.3, (p.y - uCamPos.y) / d); // (it rises out of the mist)
#else
  vec3 is = p;
  if (uShore.x > 0.5) is.y = 2.0 * uShore.y - p.y;
  return clearFar(is, d) * smoothstep(0.8, 3.0, d);
#endif
}
`;

const BODY = /* glsl */ `
uniform mat4 uTurn;
uniform vec4 uBody; // its size, how far along the fourth way it is looked at from, half a seam's breadth, how its films bulge
// Where a point of it is in our space, and how near it is along the fourth way (-1..1).
vec4 body(vec4 p) {
  vec4 q = uTurn * (p * mix(1.0, 1.0 / max(length(p), 0.001), uBody.w));
  return vec4(q.xyz * (uBody.x * uBody.y / (uBody.y - q.w)), q.w);
}
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec3 vTo;
varying vec4 vLit;
uniform vec3 uCamPos;
uniform vec2 uShore;
uniform float uTime;
uniform float uStrong;
uniform float uTone;
${NOISE_GLSL}
// What a film that thick gives back: three lights, one into the other.
vec3 soap(float thick) {
  vec3 w = 0.5 + 0.5 * cos(6.28318 * (thick - vec3(0.0, 0.3333, 0.6667)));
  w *= w * w;
  return (${vec(SHAPES.tints[0])} * w.x + ${vec(SHAPES.tints[1])} * w.y + ${vec(SHAPES.tints[2])} * w.z) / (w.x + w.y + w.z);
}
void lay(vec3 light, float hides) {
  if (max(max(light.r, max(light.g, light.b)), hides) < 0.004) discard;
  gl_FragColor = vec4(light, clamp(hides, 0.0, 0.9));
}
#ifdef FAR_OUT
float shownHere() { return uStrong; }
vec3 bent(vec2 way) { return vec3(0.0); }
#else
${BEHIND_GLSL}
uniform sampler2D tMark; // the world's picture: its alpha says how wet the ground is
// How much of it is seen in this pixel: all of it but where the world stands before it; of its image, what the sand there gives back.
float shownHere() {
  float world = worldMetres();
  if (uShore.x < 0.5) return world < vLit.y ? 0.0 : uStrong;
  if (world > 400.0 || world > vLit.y) return 0.0;
  ivec2 c = ivec2(gl_FragCoord.xy);
  float mark = texelFetch(tMark, c, 0).a;
  if (mark < 0.9 || mark > 1.02) return 0.0; // (somebody, or a flame, or a leaf)
  vec3 to = vTo * (world / vLit.y), at = uCamPos + to;
  vec3 over = cross(dFdx(at), dFdy(at));
  float flat_ = smoothstep(0.8, 0.96, abs(over.y) / max(length(over), 1e-6)) * (1.0 - smoothstep(${f(SHAPES.shore.tight)}, ${f(SHAPES.shore.tight * 2.2)}, abs(at.y - uShore.y)));
  float wet = max(clamp((1.0 - mark) / 0.08, 0.0, 1.0), ${f(SHAPES.shore.least)});
  float steep = clamp(-to.y / max(length(to), 0.01), 0.0, 1.0), glance = 1.0 - steep;
  vec2 way = normalize(to.xz), on = vec2(dot(at.xz, way), dot(at.xz, vec2(-way.y, way.x))); // (it is broken in streaks across the view, as on any water)
  float ripples = vnoise(on * vec2(4.3, 0.9) + vec2(uTime * 0.13, 0.0)) * 0.55 + vnoise(on * vec2(1.3, 0.45) - uTime * 0.05) * 0.45;
  return uStrong * ${f(SHAPES.shore.strong)} * flat_ * wet * (0.12 + 0.88 * glance * glance * glance) * mix(${f(SHAPES.shore.rough)}, 1.0, smoothstep(0.25, 0.75, ripples));
}
// The stars behind it, seen through the film a little to one side of where they are.
vec3 bent(vec2 way) {
  if (uShore.x > 0.5) return vec3(0.0);
  ivec2 c = ivec2(gl_FragCoord.xy), to = clamp(c + ivec2(round(way * ${f(F.bends)})), ivec2(0), textureSize(tDepth, 0) - 1);
  if (texelFetch(tDepth, c, 0).r < 0.99999 || texelFetch(tDepth, to, 0).r < 0.99999) return vec3(0.0);
  return max(texelFetch(tMark, to, 0).rgb - texelFetch(tMark, c, 0).rgb, 0.0);
}
#endif
// A film's light where it is seen \`face\` of straight on, with the slow cloud \`swim\` in it and \`thick\` as it is there: that of a soap bubble.
vec3 film(float face, float swim, float thick) {
  float x = 1.0 - face, rim = x * x * (0.3 + 0.7 * x) * smoothstep(0.0, 0.2, face);
  float bands = 0.62 + 0.38 * cos(6.28318 * (thick * 2.0 + 0.15));
  return soap(thick) * (${f(F.flat)} * (0.4 + 1.2 * swim) + ${f(F.rim)} * rim) * bands;
}
float takes(float face) { float x = 1.0 - face; return mix(${f(F.dims[0])}, ${f(F.dims[1])}, x * x * x) * smoothstep(0.0, 0.1, face); }
`;

/** A seam, where two films meet: a ribbon turned to the eye (x, its side; y, 0..1 along it). */
export const SEAM4_VERT = /* glsl */ `
${VERT}
${BODY}
attribute vec4 aA;
attribute vec4 aB;
attribute float aOwn;
varying vec3 vAcross; // across it, a pixel's share of its breadth, how far along
varying float vOwn;
void main() {
  float t = position.y;
  vec4 a = body(mix(aA, aB, t)), b = body(mix(aA, aB, t + 0.04));
  vec3 p = stands(a.xyz), v = (viewMatrix * vec4(p, 1.0)).xyz, w = (viewMatrix * vec4(stands(b.xyz), 1.0)).xyz;
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  vTo = p - uCamPos;
  vLit = vec4(0.0);
  vAcross = vec3(0.0);
  vOwn = aOwn;
  if (v.z > -0.3) return;
  vec2 along = w.xy / max(-w.z, 0.1) - v.xy / -v.z;
  along = dot(along, along) > 1e-14 ? normalize(along) : vec2(0.0, 1.0);
  float one = -v.z * 2.0 / (projectionMatrix[1][1] * max(uRes.y, 1.0));
  float own = uBody.z * pow(uBody.y / (uBody.y - a.w), 1.5) * (uShore.x > 0.5 ? 2.0 : 1.0), wide = max(own, 0.6 * one), all = wide + one;
  v.xy += vec2(-along.y, along.x) * position.x * all;
  gl_Position = lens(vec4(v, 1.0));
  vLit = vec4(seenAt(p) * mix(0.18, 1.0, clamp(own / wide, 0.0, 1.0)), -v.z, a.w, 0.0); // (finer than a pixel it is fainter)
  vAcross = vec3(position.x * all / wide, one / wide, t);
}
`;

export const SEAM4_FRAG = /* glsl */ `
${FRAG}
varying vec3 vAcross;
varying float vOwn;
void main() {
  float x = abs(vAcross.x), line = 1.0 - smoothstep(max(1.0 - vAcross.y, 0.0), 1.0 + 0.6 * vAcross.y, x);
  if (line * vLit.x < 0.004) discard;
  float shown = shownHere();
  if (shown <= 0.0) discard;
  float near = smoothstep(-0.9, 0.9, vLit.z), cut = exp(-vLit.z * vLit.z * 26.0);
  float runs = smoothstep(0.42, 0.85, vnoise(vec2(vAcross.z * 2.6 + vOwn * 61.0, uTime * 0.045 + vOwn * 17.0))); // bright here, gone there, and that goes slowly along it
  float lit = ${f(SHAPES.seam.least)} * near + ${f(SHAPES.seam.strong)} * runs * (0.25 + 0.75 * cut) * (0.3 + 0.7 * near);
  lay(soap(uTone + 0.5 * vAcross.z + vOwn + uTime * 0.01) * lit * line * vLit.x * shown, 0.5 * lit * line * vLit.x * shown);
}
`;

/** Its films: each point knows the two ways its own goes from it. */
export const FILM4_VERT = /* glsl */ `
${VERT}
${BODY}
attribute vec4 aP;
attribute vec4 aU;
attribute vec4 aV;
attribute vec4 aSide; // how far it is from each side of its film, of the film's breadth
attribute float aOwn;
varying vec3 vN;
varying vec3 vOn; // where on the body it is
varying vec4 vSide;
varying float vOwn;
void main() {
  vec4 p = body(aP);
  vec3 u = body(aP + 0.02 * aU).xyz - p.xyz, v = body(aP + 0.02 * aV).xyz - p.xyz;
  vec3 at = stands(p.xyz);
  vN = cross(u, v) / (uBody.x * uBody.x);
  if (uShore.x > 0.5) vN.y = -vN.y;
  vSide = aSide;
  vOwn = aOwn;
  vOn = aP.xyz + aP.w * vec3(0.7, -0.4, 0.5);
  vec4 view = viewMatrix * vec4(at, 1.0);
  gl_Position = lens(view);
  vTo = at - uCamPos;
  vLit = vec4(seenAt(at), -view.z, p.w, 0.0);
}
`;

export const FILM4_FRAG = /* glsl */ `
${FRAG}
varying vec3 vN;
varying vec3 vOn;
varying vec4 vSide;
varying float vOwn;
void main() {
  if (vLit.x < 0.004) discard;
  float shown = shownHere() * vLit.x;
  if (shown <= 0.0) discard;
  vec3 n = vN / max(length(vN), 1e-9);
  float face = abs(dot(n, normalize(vTo))), near = smoothstep(-0.95, 0.9, vLit.z);
  float swim = (vnoise(vOn.xy * 2.3 + vec2(uTime * 0.05, vOn.z * 1.7)) + 0.6 * vnoise(vOn.zy * 5.1 - uTime * 0.04)) / 1.6;
  float side = min(min(vSide.x, vSide.y), min(vSide.z, vSide.w)), by = exp(-side * 13.0); // (it is thickest by its seams)
  float thick = uTone + 0.4 * vOwn + 0.55 * swim + 0.45 * (1.0 - face) + 0.16 * by + uTime * 0.012;
  vec3 light = film(face, swim, thick) * (0.3 + 0.7 * near);
  float cut = vLit.z / ${f(F.wide)};
  light += soap(thick + 0.2) * (${f(F.cut)} * exp(-cut * cut) * (0.25 + 0.75 * swim) + ${f(F.by)} * by * near * swim);
  vec2 way = (viewMatrix * vec4(n, 0.0)).xy;
  lay((light + bent(way * (1.0 - face)) * 0.5) * shown, takes(face) * shown);
}
`;

/** A bubble: a ball made by three columns into what of it lies in our space. */
export const BUBBLE4_VERT = /* glsl */ `
${VERT}
attribute vec3 aX;
attribute vec3 aY;
attribute vec3 aZ;
attribute vec4 aMid; // its middle from theirs, and a number of its own
attribute float aShare; // 0 where it has just come into our space or is about to leave it
varying vec3 vN;
varying vec3 vOn;
void main() {
  vec3 n = normal;
  vec3 p = stands(aMid.xyz + aX * n.x + aY * n.y + aZ * n.z);
  vN = cross(aY, aZ) * n.x + cross(aZ, aX) * n.y + cross(aX, aY) * n.z;
  vN *= sign(dot(cross(aX, aY), aZ)) / max(length(vN), 1e-9);
  if (uShore.x > 0.5) vN.y = -vN.y;
  vOn = n + aMid.w * 31.0;
  vec4 view = viewMatrix * vec4(p, 1.0);
  gl_Position = lens(view);
  vTo = p - uCamPos;
  vLit = vec4(seenAt(p) * smoothstep(0.03, 0.3, aShare), -view.z, aMid.w, 0.0);
}
`;

export const BUBBLE4_FRAG = /* glsl */ `
${FRAG}
varying vec3 vN;
varying vec3 vOn;
void main() {
  if (vLit.x < 0.004) discard;
  vec3 n = normalize(vN), to = normalize(vTo);
  if (dot(n, to) > 0.0) discard; // (its far side is seen in its near one, upside down)
  float shown = shownHere() * vLit.x;
  if (shown <= 0.0) discard;
  float face = -dot(n, to);
  float swim = (vnoise(vOn.xy * 1.6 + vec2(uTime * 0.13, vOn.z * 2.0)) + 0.5 * vnoise(vOn.zy * 3.7 - uTime * 0.17)) / 1.5;
  float thick = uTone + vLit.z + 0.6 * swim + 0.75 * (1.0 - face) - 0.35 * n.y + uTime * 0.02;
  // The sky's light in it: a bowed bright place high on one side, and its image low on the other.
  vec3 v = mat3(viewMatrix) * n;
  const mat2 leans = mat2(0.78, 0.62, -0.62, 0.78);
  float a = length(leans * (v.xy - vec2(-0.46, 0.55)) * vec2(1.0, 2.1)), b = length(leans * (v.xy - vec2(0.42, -0.5)) * vec2(1.0, 2.1));
  float spark = (1.0 - smoothstep(0.08, 0.32, a)) + 0.3 * (1.0 - smoothstep(0.1, 0.4, b));
  vec3 light = film(face, swim, thick) * (1.1 + 0.3 * n.y) + mix(soap(thick), vec3(1.0), 0.5) * 0.42 * spark;
  lay((light + bent(v.xy * (1.0 - face)) * 0.5) * shown, takes(face) * shown);
}
`;

/** The light of one that is near, in the low mist under it: a flat bank of it, turned to the eye. */
export const UNDER4_VERT = /* glsl */ `
precision highp float;
uniform vec3 uCamPos;
attribute vec4 aAt; // the place in the mist under it, and how wide the light lies there
attribute vec3 aTint;
varying vec2 vOff;
varying vec3 vTint;
varying float vMetres;
void main() {
  vec4 view = viewMatrix * vec4(aAt.xyz, 1.0);
  view.xy += position.xy * vec2(aAt.w, aAt.w * 0.42);
  vOff = position.xy;
  vTint = aTint;
  vMetres = -view.z;
  gl_Position = projectionMatrix * view;
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999);
}
`;

export const UNDER4_FRAG = /* glsl */ `
precision highp float;
varying vec2 vOff;
varying vec3 vTint;
varying float vMetres;
${BEHIND_GLSL}
void main() {
  float r = dot(vOff, vOff);
  if (r >= 1.0) discard;
  float a = (1.0 - r) * (1.0 - r) * (1.0 - r) * clamp((worldMetres() - vMetres) * 0.5 + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(vTint * a, 0.0);
}
`;
