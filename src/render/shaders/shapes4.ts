/**
 * Bodies of four dimensions, and bubbles of four, as they are seen in three (2027-01-01; render/wonders/shapes4.ts; the bodies: render/wonders/polytopes.ts). A body's points are turned here in four
 * dimensions and looked at from a place along the fourth way: what is nearer along that is larger, brighter and of a warmer light, so that a cell swells out through the others as it comes round and
 * dwindles into them as it goes. Its edges are threads of light, never thinner than a pixel; its faces a film as thin as a soap bubble's, seen where it is seen along.
 * All of it is laid over the mist (render/overMist.ts), dimmed by what mist there is before it. Each is drawn a second time upside down, in the wet sand alone, as the sand lies: broken, and dim.
 */

import { SHAPES } from '../../data/wondersDeep';
import { NOISE_GLSL } from './noise';
import { BEHIND_GLSL, CLEAR_FAR_GLSL } from './overMist';

const f = (x: number): string => x.toFixed(5);
const L = SHAPES.light;
const vec = (c: readonly number[]): string => `vec3(${c.map(f).join(', ')})`;

const VERT = /* glsl */ `
precision highp float;
uniform vec3 uCamPos;
uniform vec2 uRes;
uniform vec3 uAt; // its middle
uniform vec2 uShore; // 1: this is its image in the sand; the height the sand lies at
varying vec3 vTo; // from the lens to the place, metres
varying vec4 vLit; // how much of it is seen, metres from the lens along the view, and two of its own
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
  vec3 is = p;
  if (uShore.x > 0.5) is.y = 2.0 * uShore.y - p.y;
  float d = length(p - uCamPos);
  return clearFar(is, d) * smoothstep(1.0, 4.0, d);
}
`;

const BODY = /* glsl */ `
uniform mat4 uTurn;
uniform vec3 uBody; // its size, how far along the fourth way it is looked at from, half a thread's breadth
// Where a point of it is in our space, and how near it is along the fourth way (-1..1).
vec4 body(vec4 p) {
  vec4 q = uTurn * p;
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
uniform sampler2D tMark; // the world's picture: its alpha says how wet the ground is
${BEHIND_GLSL}
${NOISE_GLSL}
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
// What a film that thick gives back: three lights, one into the other.
vec3 soap(float thick) {
  vec3 w = 0.5 + 0.5 * cos(6.28318 * (thick - vec3(0.0, 0.3333, 0.6667)));
  w *= w;
  return (${vec(SHAPES.film[0])} * w.x + ${vec(SHAPES.film[1])} * w.y + ${vec(SHAPES.film[2])} * w.z) / (w.x + w.y + w.z);
}
void lay(vec3 colour, float lit, float hides) {
  if (lit < 0.004) discard;
  gl_FragColor = vec4(colour * lit, clamp(lit * hides, 0.0, 0.9));
}
`;

/** An edge: a ribbon turned to the eye (x, its side; y, 0..1 along it). */
export const THREAD4_VERT = /* glsl */ `
${VERT}
${BODY}
attribute vec4 aA;
attribute vec4 aB;
attribute float aOwn;
varying vec3 vAcross; // across it, a pixel's share of its breadth, how far along
varying float vOwn;
void main() {
  vec4 a = body(aA), b = body(aB);
  vec3 pa = stands(a.xyz), pb = stands(b.xyz);
  vec3 va = (viewMatrix * vec4(pa, 1.0)).xyz, vb = (viewMatrix * vec4(pb, 1.0)).xyz;
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  vTo = vec3(0.0);
  vLit = vec4(0.0);
  vAcross = vec3(0.0);
  vOwn = aOwn;
  if (va.z > -0.3 && vb.z > -0.3) return;
  float ta = 0.0, tb = 1.0; // (what of it is behind the lens is cut off)
  if (va.z > -0.3) ta = (va.z + 0.3) / (va.z - vb.z);
  if (vb.z > -0.3) tb = (va.z + 0.3) / (va.z - vb.z);
  float t = mix(ta, tb, position.y);
  vec3 v = mix(va, vb, t), first = mix(va, vb, ta), last = mix(va, vb, tb), p = mix(pa, pb, t);
  float near = mix(a.w, b.w, t), one = -v.z * 2.0 / (projectionMatrix[1][1] * max(uRes.y, 1.0));
  vec2 along = last.xy / -last.z - first.xy / -first.z;
  along = dot(along, along) > 1e-12 ? normalize(along) : vec2(0.0, 1.0);
  float own = uBody.z * pow(uBody.y / (uBody.y - near), 1.5) * (uShore.x > 0.5 ? 2.4 : 1.0), wide = max(own, 0.6 * one);
  float all = wide + one;
  v.xy += vec2(-along.y, along.x) * position.x * all + along * (position.y * 2.0 - 1.0) * (position.y < 0.001 || position.y > 0.999 ? 0.3 * own : 0.0);
  gl_Position = lens(vec4(v, 1.0));
  vTo = p - uCamPos;
  vLit = vec4(seenAt(p) * mix(0.3, 1.0, clamp(own / wide, 0.0, 1.0)) * (uShore.x > 0.5 ? 0.6 : 1.0), -v.z, smoothstep(-0.95, 0.9, near), 0.0);
  vAcross = vec3(position.x * all / wide, one / wide, t);
}
`;

export const THREAD4_FRAG = /* glsl */ `
${FRAG}
uniform vec3 uNearer; // its colour where it is near along the fourth way...
uniform vec3 uFarther; // ...and where it is far
varying vec3 vAcross;
varying float vOwn;
void main() {
  float x = abs(vAcross.x), line = 1.0 - smoothstep(max(1.0 - vAcross.y, 0.0), 1.0 + 0.6 * vAcross.y, x);
  if (line * vLit.x < 0.004) discard;
  float shown = shownHere();
  if (shown <= 0.0) discard;
  float near = vLit.z;
  float goes = fract(vAcross.z * 0.5 + vOwn - uTime * 0.021) - 0.5; // a light that goes along it
  float pulse = exp(-goes * goes * 190.0) * (0.35 + 0.65 * near);
  float lit = mix(${f(L.least)}, ${f(L.thread)}, near * near) * (1.0 - ${f(L.pulse)} + ${f(L.pulse)} * (0.5 + 0.5 * sin(uTime * 0.37 + vOwn * 40.0))) + ${f(L.pulse)} * pulse;
  vec3 c = mix(uFarther, uNearer, near);
  c = mix(c, vec3(1.0), (0.45 * (1.0 - smoothstep(0.0, 0.6, x)) + 0.3 * pulse) * near);
  lay(c, lit * line * vLit.x * shown, 0.75);
}
`;

/** Its faces: each point knows the two ways its face goes from it. */
export const FILM4_VERT = /* glsl */ `
${VERT}
${BODY}
attribute vec4 aP;
attribute vec4 aU;
attribute vec4 aV;
attribute vec4 aSide; // how far it is from each of its face's sides, of the face's breadth
varying vec3 vN;
varying vec3 vOn; // where on the body it is
varying vec4 vSide;
void main() {
  vec4 p = body(aP);
  vec3 u = body(aP + 0.02 * aU).xyz - p.xyz, v = body(aP + 0.02 * aV).xyz - p.xyz;
  vec3 at = stands(p.xyz);
  vN = cross(u, v);
  vSide = aSide;
  if (uShore.x > 0.5) vN.y = -vN.y;
  vOn = aP.xyz + aP.w * vec3(0.7, -0.4, 0.5);
  vec4 view = viewMatrix * vec4(at, 1.0);
  gl_Position = lens(view);
  vTo = at - uCamPos;
  vLit = vec4(seenAt(at), -view.z, smoothstep(-0.95, 0.9, p.w), 0.0);
}
`;

export const FILM4_FRAG = /* glsl */ `
${FRAG}
varying vec3 vN;
varying vec3 vOn;
varying vec4 vSide;
void main() {
  if (vLit.x < 0.004) discard;
  float shown = shownHere();
  if (shown <= 0.0) discard;
  float face = abs(dot(normalize(vN), normalize(vTo))), x = 1.0 - face;
  float swim = vnoise(vOn.xy * 2.1 + vec2(uTime * 0.05, vOn.z * 1.7)) + 0.6 * vnoise(vOn.zy * 4.3 - uTime * 0.04);
  float side = min(min(vSide.x, vSide.y), min(vSide.z, vSide.w)), by = exp(-side * 11.0); // (it is thickest, and lit, by the threads it hangs from)
  vec3 c = soap(0.45 * swim + 1.7 * x * x + 0.5 * by + uTime * 0.006);
  float lit = (${f(L.film)} + ${f(L.edge)} * x * x * x + ${f(L.by)} * by * vLit.z) * (0.2 + 0.8 * vLit.z) * (0.45 + 0.7 * swim);
  lay(c, lit * vLit.x * shown, 0.55);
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
  float shown = shownHere();
  if (shown <= 0.0) discard;
  vec3 n = normalize(vN), to = normalize(vTo);
  if (dot(n, to) > 0.0) discard; // (its far side is seen in its near one, upside down)
  float face = -dot(n, to), x = 1.0 - face;
  float swim = vnoise(vOn.xy * 1.6 + vec2(uTime * 0.13, vOn.z * 2.0)) + 0.5 * vnoise(vOn.zy * 3.7 - uTime * 0.17);
  vec3 c = soap(0.6 * swim + 1.7 * x - 0.45 * n.y + vLit.z + uTime * 0.02);
  float rim = x * x * (0.35 + 0.65 * x) * smoothstep(0.0, 0.22, face);
  // The sky's light in it: a bowed bright place high on one side, and its image low on the other.
  vec3 v = mat3(viewMatrix) * n;
  float a = length((v.xy - vec2(-0.46, 0.55)) * mat2(0.78, 0.62, -0.62, 0.78) * vec2(1.0, 2.1)), b = length((v.xy - vec2(0.42, -0.5)) * mat2(0.78, 0.62, -0.62, 0.78) * vec2(1.0, 2.1));
  float spark = (1.0 - smoothstep(0.1, 0.34, a)) + 0.3 * (1.0 - smoothstep(0.1, 0.4, b));
  float lit = ${f(SHAPES.pair.body)} * (0.5 + swim) + ${f(SHAPES.pair.rim)} * rim * (0.5 + 0.55 * swim) * (0.7 + 0.5 * n.y) + 0.5 * spark;
  lay(mix(c, vec3(1.0), 0.55 * min(spark, 1.0)), lit * vLit.x * shown, 0.6);
}
`;
