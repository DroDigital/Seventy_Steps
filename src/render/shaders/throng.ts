/**
 * One of the throng (2027-01-01; render/wonders/throngBodies.ts; the form made in code is throngForm.ts's): a cloak and a cowl with nobody seen in it, and a lantern. It does not walk. What carries it goes up it in a
 * slow wave from the hem to the hood, as through a thing that crawls ("things have learnt to walk that ought to crawl": The Festival), and the cloth hangs, trails and swings out of a turn
 * after it. The lantern swings by itself, and lights the cloak of whoever bears it. At the foot there is only mist. When somebody comes near it goes into the mist altogether, in wisps, by
 * the picture's own dither. Render only.
 */

import { WONDER_FRAG_GLSL, WONDER_VERT_GLSL } from './wonderLit';

/** Which of its parts a vertex is of (`aPart.x`). */
export const THRONG_PART = { cloak: 0, sleeve: 1, iron: 2, pane: 3 } as const;

/** What both bodies of it go by, the one sculpted and the one made in code: the same gait, the same mist. */
const GAIT_GLSL = /* glsl */ `
attribute vec4 aAt; // where it stands, and how tall it is, metres
attribute vec4 aWay; // which way it goes (the sine, the cosine), how it is turning (radians a second), the wave that carries it, radians
attribute vec4 aLook; // how far it has gone into the mist, how its lantern burns, a chance of its own, how far it stoops
attribute vec2 aSwing; // how its lantern swings: fore and aft, and aside
attribute vec3 aCloth;
uniform float uWind;
varying vec3 vN;
varying vec4 vOwn; // how far it is gone, how its lantern burns, a chance, metres over the ground
varying vec3 vLamp; // where its lantern is from here, metres
varying vec3 vCloth;
varying vec3 vObj;
${WONDER_VERT_GLSL}
// how the whole of it is bent at a height h (0 its hem, 1 the peak of its hood): aside, up, and on
vec3 bent(float h) {
  float wave = aWay.w - h * 3.1, low = 1.0 - h;
  float through = smoothstep(0.02, 0.3, h) * (1.0 - 0.45 * smoothstep(0.65, 1.0, h));
  vec3 b;
  b.x = 0.022 * sin(wave * 0.5 + 1.7) * through - aWay.z * 0.13 * low * low + 0.012 * sin(uTime * 0.5 + aLook.z * 30.0) * h;
  b.z = 0.032 * sin(wave) * through - 0.05 * low * low + aLook.w * max(h - 0.45, 0.0) * max(h - 0.45, 0.0) * 1.5;
  b.y = 0.01 * sin(wave + 1.1) * h - aLook.w * max(h - 0.45, 0.0) * 0.34;
  return b;
}
mat2 turned(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
vec3 swung(vec3 v) { v.yz = turned(aSwing.x) * v.yz; v.xy = turned(aSwing.y) * v.xy; return v; }
// puts it where it stands: p and n in its own frame, for one a metre tall, and where its flame is there
void stands(vec3 p, vec3 n, vec3 flame) {
  float gone = aLook.x;
  p.xz *= 1.0 + gone * (0.16 + 0.22 * sin(position.y * 9.0 + aLook.z * 50.0 + uTime * 0.7));
  p.y += gone * 0.06 * sin(position.x * 20.0 + aLook.z * 30.0);
  mat3 turn = mat3(aWay.y, 0.0, -aWay.x, 0.0, 1.0, 0.0, aWay.x, 0.0, aWay.y);
  vN = turn * n;
  vOwn = vec4(gone, aLook.y, aLook.z, p.y * aAt.w);
  vCloth = aCloth;
  vObj = vec3(atan(position.x, position.z), position.y, aLook.z * 30.0);
  vLamp = turn * (flame - p) * aAt.w;
  wonderLight(aAt.xyz + turn * p * aAt.w);
}
`;

export const THRONG_VERT = /* glsl */ `
attribute vec4 aPart; // which part of it, how far along that (0..1), how deep in a fold or a hollow (1: in the open), a chance
attribute vec4 aHand; // where its hand is, in its own frame, for one a metre tall; and whether it holds a lantern
varying vec4 vPart;
${GAIT_GLSL}
void main() {
  vec3 p = position, n = normal;
  float kind = aPart.x;
  vec3 hand = aHand.xyz + bent(aHand.y) + vec3(0.0, 0.008 * sin(aWay.w - 1.4), 0.0);
  if (kind < 0.5) {
    float h = clamp(p.y, 0.0, 1.0), low = 1.0 - h, a = atan(p.x, p.z);
    float swell = 0.055 * sin(aWay.w - h * 3.1 + 1.3) * smoothstep(0.06, 0.3, h) * (1.0 - smoothstep(0.55, 0.78, h));
    float cloth = low * low * (0.05 * sin(a * 3.0 + uTime * 1.3 + aLook.z * 40.0 - h * 5.0) + 0.028 * uWind * sin(a * 5.0 - uTime * 2.1 + aLook.z * 17.0 - h * 9.0));
    p.xz *= 1.0 + swell + cloth;
    n.xz += vec2(p.z, -p.x) * low * low * 0.9 * cos(a * 3.0 + uTime * 1.3 + aLook.z * 40.0 - h * 5.0);
    p += bent(h);
  } else if (kind < 1.5) { // its sleeve: from the shoulder down and out to its hand, hanging a little between
    float t = aPart.y;
    vec3 from = vec3(0.115 * sign(aHand.x), 0.665, 0.03) + bent(0.68);
    p = mix(from, hand, t) + vec3(0.0, -0.05 * sin(t * 3.1416), 0.0) + p * vec3(sign(aHand.x), 1.0, 1.0);
    p.x += 0.006 * sin(uTime * 1.9 + aLook.z * 20.0) * t;
    p *= step(0.5, aHand.w); // (who bears none keeps their hands in their cloak)
  } else {
    p = swung(p);
    n = swung(n);
    p = (p + hand) * step(0.5, aHand.w);
  }
  vPart = aPart;
  stands(p, n, hand + swung(vec3(0.0, -0.135, 0.0)));
}
`;

const MIST_GLSL = /* glsl */ `
uniform vec3 uLampTint;
uniform float uTime;
uniform vec2 uLampOwn; // how strongly a lantern lights who bears it, and how bright its horn is
varying vec3 vN;
varying vec4 vOwn;
varying vec3 vLamp;
varying vec3 vCloth;
varying vec3 vObj;
${WONDER_FRAG_GLSL}
// how much of it is there at its foot, where the mist begins; what has gone into the mist is not drawn
float there(bool worn) {
  float wisp = vnoise(vec2(vObj.x * 2.2 + vObj.z, vObj.y * 6.0 - uTime * 0.35)) * 0.7 + 0.3 * vnoise(vec2(vObj.x * 5.0 - vObj.z, vObj.y * 15.0 - uTime * 0.6));
  float foot = smoothstep(0.02, 0.34, vOwn.w + 0.3 * (wisp - 0.5)); // (it has none: there is mist)
  float show = (worn ? foot : 1.0) * (1.0 - smoothstep(wisp * 0.62, wisp * 0.62 + 0.38, vOwn.x));
  if (show < 0.999 && bayer4(gl_FragCoord.xy) >= show) discard;
  return worn ? foot : 1.0;
}
// its skin there by the night's light and by its own lantern's, and what shines there of itself
vec4 seen(vec3 skin, vec3 N, vec3 own, float foot, bool worn) {
  float d = length(vLamp);
  float falls = vOwn.y * uLampOwn.x * (0.18 + 0.82 * max(dot(N, vLamp / max(d, 1e-3)), 0.0)) / (1.0 + 7.0 * d * d);
  own += mix(skin, vec3(dot(skin, vec3(0.33))), 0.6) * mix(uLampTint, vec3(1.0), 0.16) * falls; // (by its light all cloth is much of a colour)
  vec4 c = wonderShade(skin, N, worn ? 0.12 : 0.0, own);
  c.rgb = mix(c.rgb, uFogColor * 0.9, worn ? 0.55 * (1.0 - foot) + 0.5 * vOwn.x * foot : 0.0);
  return vec4(c.rgb, 0.75);
}
`;

export const THRONG_FRAG = /* glsl */ `
varying vec4 vPart;
${MIST_GLSL}
void main() {
  float kind = vPart.x;
  bool worn = kind < 1.5;
  float foot = there(worn);
  vec3 eye = normalize(uCamPos - vWorld), N = normalize(vN);
  if (dot(N, eye) < 0.0) N = -N;
  float open = vPart.z;
  vec3 skin = kind < 1.5 ? vCloth * (0.72 + 0.42 * vnoise(vec2(vObj.x * 9.0 + vObj.z, vObj.y * 5.0))) * open * open : vec3(0.1, 0.09, 0.085);
  vec3 own = kind > 2.5 ? uLampTint * (0.35 + 0.65 * vPart.y) * vOwn.y * uLampOwn.y + vec3(0.03, 0.022, 0.014) : vec3(0.0);
  gl_FragColor = seen(kind > 2.5 ? vec3(0.0) : skin, N, own, foot, worn);
}
`;

/** The sculpted one (public/wonders/celebrant.s7m): its own folds, moved by the same gait; what hangs free of it (`aOwn.x`, told by its baker) stirs, and trails after a turn. */
export const CELEBRANT_VERT = /* glsl */ `
attribute float aAo;
attribute vec4 aOwn;
attribute float aPart; // 0 itself, 1 its lantern, 2 the flame in that
attribute vec4 aHand; // which hand its lantern is in (1 or -1), how stout it is, a chance, whether it holds one
uniform vec3 uRing; // where the lantern hangs from
uniform vec3 uFlame; // and where its flame is
uniform float uLarge; // how much larger the lantern is than it was sculpted
varying vec2 vAt;
varying vec2 vKind; // what it is of, how open the sky is there
${GAIT_GLSL}
void main() {
  vec3 p = position, n = normal;
  vec3 ring = uRing + bent(uRing.y) * vec3(aHand.x, 1.0, 1.0), flame = ring + swung((uFlame - uRing) * uLarge);
  if (aPart < 0.5) {
    float h = clamp(p.y, 0.0, 1.0), low = 1.0 - h, a = atan(p.x, p.z), hangs = aOwn.x * aOwn.x;
    float swell = 0.045 * sin(aWay.w - h * 3.1 + 1.3) * smoothstep(0.06, 0.3, h) * (1.0 - smoothstep(0.55, 0.78, h));
    float run = a * 3.0 + uTime * 1.3 + aLook.z * 40.0 - h * 5.0;
    p.xz *= (1.0 + swell) * mix(1.0, aHand.y, smoothstep(0.9, 0.5, h));
    p += n * hangs * (0.02 * sin(run) + 0.011 * uWind * sin(a * 5.0 - uTime * 2.1 + aLook.z * 17.0 - h * 9.0));
    n.xz += vec2(n.z, -n.x) * hangs * 0.35 * cos(run);
    p.x -= aWay.z * aHand.x * 0.4 * max(-p.z, 0.0) * hangs; // (its train swings out of a turn last of all)
    p += bent(h) * vec3(aHand.x, 1.0, 1.0);
  } else {
    p = mix(ring, ring + swung((p - uRing) * uLarge), step(0.5, aHand.w));
    n = swung(n);
  }
  p.x *= aHand.x;
  n.x *= aHand.x;
  flame.x *= aHand.x;
  vAt = uv;
  vKind = vec2(aPart, aAo);
  stands(p, n, flame);
}
`;

export const CELEBRANT_FRAG = /* glsl */ `
uniform sampler2D uPicture;
uniform float uBright; // its picture is of cloth by day, and dark
varying vec2 vAt;
varying vec2 vKind;
${MIST_GLSL}
void main() {
  bool worn = vKind.x < 0.5;
  float foot = there(worn);
  vec3 skin = vec3(0.0), own = vec3(0.0);
  if (vKind.x > 1.5) own = uLampTint * vOwn.y * uLampOwn.y + vec3(0.03, 0.022, 0.014);
  else skin = texture2D(uPicture, vAt).rgb * (worn ? vCloth * uBright : vec3(0.8)) * mix(0.35, 1.0, vKind.y) * vKind.y;
  gl_FragColor = seen(skin, normalize(vN), own, foot, worn);
}
`;

/** The church's door while they go in: it stands open on the dark, and what light there is in there is theirs, going away down the aisle. Its leaf swings in from the one side. */
export const PORCH_VERT = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
export const PORCH_FRAG = /* glsl */ `
uniform float uOpen; // 0 shut, 1 open
uniform float uLit; // how lately a lantern has gone in
uniform vec3 uLampTint;
uniform float uTime;
varying vec2 vAt;
void main() {
  if (vAt.x > uOpen * uOpen * (3.0 - 2.0 * uOpen)) discard;
  float deep = exp(-pow(length((vAt - vec2(0.52, 0.42)) * vec2(1.5, 2.4)), 2.0) * 5.0);
  float flick = 0.85 + 0.15 * sin(uTime * 5.3) * sin(uTime * 2.1);
  gl_FragColor = vec4(vec3(0.012, 0.011, 0.014) + uLampTint * 0.3 * deep * uLit * flick, 0.75);
}
`;
