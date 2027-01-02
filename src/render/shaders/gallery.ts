/**
 * The stones of the roofed stairs, and how they go (2027-01-02; data/gallery.ts, render/gulf/gallery.ts): each lies in its course till one is near enough, trembles, comes out of the wall the way the wall faces
 * and drifts off turning, and hangs there. All of it is told by where one stands (`uWalk`), so that they come back when one does. Where the lens is outside the wall the stones between it and the stair are not
 * drawn. Lit as whatever is solid among the wonders is (wonderLit.ts), and by the emptiness behind them.
 */

import { VOID } from './gulf';
import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

export const GALLERY_VERT = /* glsl */ `
attribute vec3 aHome;
attribute vec3 aSize;
attribute vec4 aWay; // which way is out (an angle), when it begins to go (metres), over how many more, how far
attribute vec2 aOwn; // a chance of its own, its tone
uniform float uWalk;
uniform vec4 uTube; // the middle of its head: x, the floor's height, z, and how far it falls a metre
uniform vec2 uShell; // how far its walls stand from the middle, and how high over the steps that middle is
varying vec3 vN;
varying vec3 vOn; // where on the stone, metres from its middle
varying vec3 vWayOn;
varying vec3 vHalf;
varying vec3 vOwn; // its chance, its tone, how far it has come out of the wall (0..1)
varying float vHide;
${WONDER_VERT_GLSL}
mat3 about(vec3 a, float t) {
  float c = cos(t), s = sin(t), k = 1.0 - c;
  return mat3(c + a.x * a.x * k, a.x * a.y * k + a.z * s, a.x * a.z * k - a.y * s,
              a.y * a.x * k - a.z * s, c + a.y * a.y * k, a.y * a.z * k + a.x * s,
              a.z * a.x * k + a.y * s, a.z * a.y * k - a.x * s, c + a.z * a.z * k);
}
void main() {
  float s = aOwn.x;
  vec4 r = fract(s * vec4(17.3, 31.7, 53.9, 71.1));
  float L = clamp((uWalk - aWay.y) / aWay.z, 0.0, 1.0);
  float go = L * L * (3.0 - 2.0 * L);
  float free = smoothstep(0.12, 0.7, L);
  float t = uTime * (0.03 + 0.06 * r.w);
  mat3 turned = about(normalize(r.xyz - 0.5 + vec3(0.0, 0.013, 0.0)), go * (0.7 + 3.4 * r.x) + t * 2.2 * free);
  vec3 own = position * aSize; // no two of them are cut alike, and out of the wall one sees how each was broken
  vec3 corner = sign(position) * vec3(1.0, 3.0, 7.0);
  vec3 chip = fract(sin(vec3(dot(corner, vec3(12.99, 78.23, 37.72)), dot(corner, vec3(39.35, 11.14, 83.16)), dot(corner, vec3(73.16, 52.24, 9.15))) + s * 91.7) * 43758.5) - 0.62;
  own -= sign(position) * max(chip, 0.0) * aSize * vec3(0.5, 0.75, 0.9) * smoothstep(0.04, 0.3, L);
  vec3 p = turned * own, n = turned * normal;
  vec2 o = vec2(cos(aWay.x), sin(aWay.x));
  p = vec3(o.x * p.x - o.y * p.y, o.y * p.x + o.x * p.y, p.z);
  n = vec3(o.x * n.x - o.y * n.y, o.y * n.x + o.x * n.y, n.z);
  vec3 out_ = vec3(o.x, o.y * 0.85 + (r.y - 0.45) * 0.8, (r.z - 0.5) * 0.9);
  float stir = smoothstep(0.0, 0.05, L) * (1.0 - smoothstep(0.08, 0.3, L)); // it trembles in its bed first
  vec3 at = aHome + out_ * (go * aWay.w + 0.06 * smoothstep(0.0, 0.1, L))
    + 0.011 * stir * vec3(sin(uTime * 41.0 + s * 90.0), sin(uTime * 37.0 + s * 70.0), 0.0)
    + free * vec3(0.8 * sin(t * 3.1 + s * 40.0), 0.7 * sin(t * 2.3 + s * 70.0), 0.8 * cos(t * 2.7 + s * 90.0)) + p;
  // the lens outside the wall: what of it is between it and the stair is not there
  float mid = uTube.y + uTube.w * (aHome.z - uTube.z) + uShell.y;
  vec2 eye = vec2(uCamPos.x - uTube.x, uCamPos.y - mid);
  float off = length(eye * vec2(1.0, 0.92));
  vHide = smoothstep(uShell.x - 0.35, uShell.x + 0.25, off) * smoothstep(0.1, 0.4, dot(o, eye / max(off, 0.01))) * (1.0 - smoothstep(7.0, 10.0, abs(aHome.z - uCamPos.z))) * (1.0 - free);
  vHide = max(vHide, free * smoothstep(2.6, 1.2, distance(at, uCamPos)));
  vN = n;
  vOn = own;
  vWayOn = normal;
  vHalf = aSize * 0.5;
  vOwn = vec3(aOwn, go);
  wonderLight(at);
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99998);
}
`;

export const GALLERY_FRAG = /* glsl */ `
uniform sampler2D uStone;
uniform vec3 uTone;
uniform vec3 uBehind; // where the fire is that the passage comes from, its light a metre off in uGlare
uniform vec3 uGlare;
uniform float uFade;
varying vec3 vN;
varying vec3 vOn;
varying vec3 vWayOn;
varying vec3 vHalf;
varying vec3 vOwn;
varying float vHide;
${WONDER_FRAG_GLSL}${VOID}
void main() {
  if (vHide > bayer4(gl_FragCoord.xy)) discard;
  vec3 w = abs(vWayOn);
  vec2 uv = w.x > w.y && w.x > w.z ? vOn.zy : (w.y > w.z ? vOn.xz : vOn.xy);
  vec3 skin = texture2D(uStone, uv * 0.52 + fract(vOwn.x * vec2(91.7, 37.3))).rgb;
  vec3 off = vHalf - abs(vOn); // how near to its edges: the nearest of the two that bound this face
  vec3 far3 = off + w * 9.0;
  float edge = min(far3.x, min(far3.y, far3.z));
  float worn = smoothstep(0.09, 0.02, edge) * smoothstep(0.2, 0.5, min(vHalf.x, vHalf.y));
  skin *= uTone * vOwn.y * (1.0 + 0.3 * worn * vOwn.z);
  skin *= mix(0.5 + 0.5 * smoothstep(0.0, 0.07, edge), 1.0, vOwn.z); // the joints, while they are joints
  vec3 to = vWorld - cameraPosition;
  float d = length(to);
  vec3 dir = to / d, N = normalize(cross(dFdx(vWorld), dFdy(vWorld))), there = voidAt(dir);
  N = dot(N, vN) < 0.0 ? -N : N; // (its faces as they are since it was broken)
  vec3 back = uBehind - vWorld;
  float b2 = dot(back, back);
  vec3 own = skin * uGlare * (0.25 + 0.75 * max(dot(N, back / sqrt(b2)), 0.0)) / (1.0 + b2 * 0.02);
  own += skin * (voidAt(N) * 1.3 + starlight(N)) * (0.25 + 0.75 * vOwn.z); // and what the emptiness gives, the more when it lies open to it
  own += there * 0.9 * pow(1.0 - abs(dot(N, dir)), 3.0) * vOwn.z;
  vec3 c = wonderShade(skin, N, 0.0, own).rgb;
  gl_FragColor = vec4(mix(there, c, exp(-max(d - 14.0, 0.0) / uFade)), 1.0);
}
`;
